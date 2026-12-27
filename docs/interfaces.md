# Interfaces

Names, signatures and data shapes. For why the layers exist see [architecture.md](architecture.md); for how to change them see
[design.md](design.md). Relative imports include the extension (`./scalar.ts`), so Node can run `src/sdf` directly.
Use `import type` for types. No enums, namespaces or constructor parameter properties. Export only what another file imports.

## Scalar graph: `src/sdf/scalar.ts`

A graph is a flat list. Each op refers to earlier ops by index, so the list order is a valid evaluation order.

```ts
export type Ref = number; // index into ScalarGraph.ops

interface OpFields {
  x: {};
  y: {};
  constant: { value: number };
  param: { name: string };
  add: { a: Ref; b: Ref };
  sub: { a: Ref; b: Ref };
  mul: { a: Ref; b: Ref };
  sqrt: { a: Ref };
}
export type OpKind = keyof OpFields;
export type OpOf<K extends OpKind> = { [P in K]: { kind: P } & OpFields[P] }[K];
export type ScalarOp = OpOf<OpKind>;

export interface ScalarGraph { readonly ops: readonly ScalarOp[]; readonly output: Ref }

export interface GraphBuilder {
  x(): Ref;
  y(): Ref;
  constant(value: number): Ref; // throws RangeError("constant must be finite: <value>")
  param(name: string): Ref;
  add(a: Ref, b: Ref): Ref;
  sub(a: Ref, b: Ref): Ref;
  mul(a: Ref, b: Ref): Ref;
  sqrt(a: Ref): Ref;
  build(output: Ref): ScalarGraph;
}
export function createGraphBuilder(): GraphBuilder;
```

Adding an op identical to an earlier one returns the earlier `Ref` (use a `Map` keyed by `JSON.stringify(op)`).
There is no other simplification. More ops are added when a shape needs them.

## Geometry AST: `src/sdf/geometry.ts`

```ts
export type Value = number | { readonly param: string }; // a literal, or a named parameter

interface NodeFields {
  circle: { readonly radiusMm: Value };                                     // centred on the origin
  translate: { readonly child: Node; readonly xMm: Value; readonly yMm: Value };
}
type NodeKind = keyof NodeFields;
type NodeOf<K extends NodeKind> = { [P in K]: { readonly kind: P } & NodeFields[P] }[K];
export type Node = NodeOf<NodeKind>;

export function param(name: string): Value;
export function circle(radiusMm: Value): Node;
export function translate(child: Node, xMm: Value, yMm: Value): Node;
export function lower(node: Node): ScalarGraph;
```

One typed table holds what is known about each kind, and one generic function dispatches into it without a cast:

```ts
interface Point { x: Ref; y: Ref }
interface NodeDef<K extends NodeKind> { lower(node: NodeOf<K>, p: Point, g: GraphBuilder): Ref }
const nodes: { [K in NodeKind]: NodeDef<K> } = { /* circle, translate */ };

function lowerNode<K extends NodeKind>(node: NodeOf<K>, p: Point, g: GraphBuilder): Ref {
  return nodes[node.kind].lower(node, p, g);
}
```

If the compiler rejects that call, one commented cast inside `lowerNode` is allowed, and nowhere else.

- `circle` lowers to `sqrt(x*x + y*y) - radius`.
- `translate` lowers its child at the point `(x - xMm, y - yMm)`.

Whether a node's distance is exact is not recorded yet. Both kinds are exact, and nothing reads it before measurement exists.

## Backend: `src/sdf/backend.ts` and `src/sdf/typescript.ts`

```ts
// backend.ts: types only
export type Params = Readonly<Record<string, number>>;
export type Field = (xMm: number, yMm: number) => number;     // negative inside
export interface Program { bind(params: Params): Field }       // cheap; called whenever a parameter changes
export interface Backend { compile(graph: ScalarGraph): Program }  // slow; called once per shape

// typescript.ts
export const typescriptBackend: Backend;
```

The renderer calls a `Field` millions of times a frame, so `compile` generates JavaScript with `new Function` instead of walking
the graph. For a circle of radius `r` the generated body looks like this:

```js
const v4 = p["r"];
return function (x, y) {
  const v0 = x; const v1 = v0 * v0; const v2 = y; /* ... */ return v6;
};
```

- Op `i` becomes `const v<i> = <expression>;`. `constant` and `param` go in the outer scope, everything else in the inner one.
- A table `{ [K in OpKind]: { scope: "bind" | "point"; js(op: OpOf<K>): string } }` holds the expression for each op.
  Dispatch as in `lowerNode`. Quote parameter names with `JSON.stringify`.
- `bind` throws `Error("missing parameter: <name>")` if the graph uses a parameter that `params` lacks.

## Rendering: `src/render/`

Pure: writes to a buffer, never touches a canvas. World y points up; pixel y points down.

```ts
// view.ts
export interface View { readonly centerXMm: number; readonly centerYMm: number; readonly pxPerMm: number }
export interface Size { readonly widthPx: number; readonly heightPx: number }
export function toWorld(view: View, size: Size, xPx: number, yPx: number): { xMm: number; yMm: number };
// xMm = centerXMm + (xPx - widthPx / 2) / pxPerMm
// yMm = centerYMm - (yPx - heightPx / 2) / pxPerMm

// paint.ts
export interface Pixels { readonly data: Uint8ClampedArray; readonly width: number; readonly height: number } // fits ImageData
export const colors: { background; a; b; overlap };  // each `readonly [number, number, number]`
export function paint(target: Pixels, view: View, a: Field, b: Field): void;
```

`paint` samples each pixel at its centre, `(column + 0.5, row + 0.5)`, and writes opaque RGBA. A point is inside a shape when its
field is `< 0`. Don't allocate per pixel: compute `xMm` and `yMm` in the loops instead of calling `toWorld` for each.

| Color | RGB | Where |
|---|---|---|
| `background` | 255, 255, 255 | inside neither |
| `a` | 158, 202, 225 | inside `a` only |
| `b` | 199, 233, 192 | inside `b` only |
| `overlap` | 214, 40, 40 | inside both |

## App: `src/app/`

```ts
// state.ts: pure
export type DiscId = "a" | "b";
export interface Disc { readonly xMm: number; readonly yMm: number; readonly radiusMm: number }
export type Design = Readonly<Record<DiscId, Disc>>;
export type DesignAction = { kind: "moveDisc"; id: DiscId; dxMm: number; dyMm: number };
export type ViewAction =
  | { kind: "pan"; dxPx: number; dyPx: number }   // the picture follows the pointer
  | { kind: "zoom"; size: Size; xPx: number; yPx: number; factor: number };  // the point under the pointer stays put
export const initialDesign: Design;  // a: (-6, 0) radius 10; b: (6, 0) radius 10
export const initialView: View;      // centre (0, 0), 10 px/mm
export function reduceDesign(design: Design, action: DesignAction): Design;
export function reduceView(view: View, action: ViewAction): View;  // pxPerMm is clamped to 0.1 ... 100000

// scene.ts: pure
export function compileDiscs(backend: Backend): Readonly<Record<DiscId, Program>>;
export function designParams(design: Design): Params;
export function pickDisc(a: Field, b: Field, xMm: number, yMm: number): DiscId | null;  // b wins where both are hit

// viewport.ts: the shell
export function mountViewport(canvas: HTMLCanvasElement): () => void;  // returns a function that undoes everything
```

- Parameters are named `a.xMm`, `a.yMm`, `a.radiusMm`, and the same for `b`. Each disc is
  `translate(circle(param("a.radiusMm")), param("a.xMm"), param("a.yMm"))`.
- `mountViewport` holds four separate signals: design, view, size, and drag (`null`, or a target of a `DiscId` or `"view"` with the last
  pointer position). It compiles once. Changing the design only calls `bind`.
- An `effect` reads design, view and size, and requests one animation frame if none is pending. The frame paints into an `ImageData`
  and calls `putImageData`.
- The primary button drags the disc under the pointer, or pans if there is none. Capture the pointer. `pointerup` and `pointercancel`
  end the drag. The wheel zooms by `Math.exp(-deltaY * 0.001)`; its listener is `{ passive: false }` and calls `preventDefault`.
- The canvas fills the window, with one canvas pixel per CSS pixel. A `ResizeObserver` keeps the size current.
- `main.tsx` renders `<main><canvas /></main>` into `#app`, and calls `mountViewport` from an effect hook.

Design and view are not saved yet, so a reload resets both.

## Tooling

Everything runs in the nix dev shell, which sets `CHROMIUM_PATH`: `nix develop -c npm run dev`.

| Script | Command |
|---|---|
| `dev` | `vite` |
| `typecheck` | `tsc -p .` |
| `test` | `vitest run src/` |
| `accept` | `vitest run accept/` |
| `deps` | `depcruise src --config .dependency-cruiser.cjs` |
| `unused` | `knip --include files,exports,types` |

Unit tests sit beside the code as `src/**/*.test.ts`. Acceptance tests are `accept/<milestone>.test.ts`, and drive the real app in
Chromium.

`tools/check` enters the dev shell by itself. It runs `typecheck`, `test`, `deps`, `unused` and `accept` in that order, logging each to
`build/check/<step>.log`. It prints `ok <step>` for each, then `CHECK PASS`. At the first failure it prints the last 30 lines of the log,
then `CHECK FAIL <step>`, and exits 1.

`.dependency-cruiser.cjs` is an allow-list, so npm packages and Node built-ins are also refused in every layer except `app`:

```js
const layers = {
  sdf: ["sdf"],
  mechanism: ["mechanism", "sdf"],
  measure: ["measure", "mechanism", "sdf"],
  principles: ["principles", "measure", "mechanism", "sdf"],
  render: ["render", "sdf"],
};

module.exports = {
  forbidden: [
    ...Object.entries(layers).map(([layer, allowed]) => ({
      name: `${layer}-imports`,
      severity: "error",
      from: { path: `^src/${layer}/` },
      to: { pathNot: `^(src/(${allowed.join("|")})/|node_modules/vitest/)` },
    })),
    { name: "no-circular", severity: "error", from: {}, to: { circular: true } },
  ],
  options: {
    doNotFollow: { path: "node_modules" },
    tsPreCompilationDeps: true,
    tsConfig: { fileName: "tsconfig.json" },
  },
};
```
