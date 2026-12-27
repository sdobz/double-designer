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

## Demos: `src/app/demo.ts` and `src/demos/`

The shell and the viewport know a demo only through these types. Only `main.tsx` imports from `src/demos/`.

```ts
// src/app/demo.ts: types only
export type Move = (dxMm: number, dyMm: number) => void;
export interface Shape {
  readonly fields: ReadonlySignal<{ readonly a: Field; readonly b: Field }>; // a new value whenever the design changes
  grab(xMm: number, yMm: number): Move | null; // what a drag from this point moves; null means the drag pans
}
export interface Demo { readonly name: string; createShape(): Shape }

// src/demos/registry.ts
export const demos: readonly Demo[]; // [{ name: "Circles", createShape: createCircles }]

// src/demos/circles.ts
export type DiscId = "a" | "b";
interface Disc { readonly xMm: number; readonly yMm: number; readonly radiusMm: number }
export type Design = Readonly<Record<DiscId, Disc>>;
type DesignAction = { kind: "moveDisc"; id: DiscId; dxMm: number; dyMm: number };
export const initialDesign: Design;  // a: (-6, 0) radius 10; b: (6, 0) radius 10
export function reduceDesign(design: Design, action: DesignAction): Design;
export function compileDiscs(backend: Backend): Readonly<Record<DiscId, Program>>;
export function designParams(design: Design): Params;
export function pickDisc(a: Field, b: Field, xMm: number, yMm: number): DiscId | null;  // b wins where both are hit
export function createCircles(): Shape;
```

- Parameters are named `a.xMm`, `a.yMm`, `a.radiusMm`, and the same for `b`. Each disc is
  `translate(circle(param("a.radiusMm")), param("a.xMm"), param("a.yMm"))`.
- `createCircles` compiles once, holds the design in a `signal`, and makes `fields` a `computed` that only calls `bind`.
  `grab` uses `pickDisc`, and returns a function that dispatches `moveDisc` for that disc.

## Needs: `src/app/needs.ts` and `src/app/context.tsx`

How [ui.md](ui.md) § Needs are typed is written. Panels and workspaces are both `Mountable`.

```ts
// needs.ts: pure, type imports only
interface Values { // every context key, and the type of its value
  readonly demos: readonly Demo[];
  readonly openDemo: (demo: Demo) => void;
  readonly demo: Demo;
  readonly shape: Shape;
}
export type Key = keyof Values;
export type Available = Partial<Values>;
type Given<N extends Key, W extends Key> = Pick<Values, N> & Partial<Pick<Values, W>>;
export interface Mountable<N extends Key, W extends Key = never> {
  readonly name: string;
  readonly needs: readonly N[];
  readonly wants?: readonly W[];
  readonly component: (given: Given<N, W>) => ComponentChildren;
}
export function mountable<N extends Key, W extends Key = never>(item: Mountable<N, W>): Mountable<N, W>; // returns item; infers N and W
export function mount<N extends Key, W extends Key = never>(item: Mountable<N, W>, available: Available): ComponentChildren;

// context.tsx: the only file that reads the preact context
export function Provide(props: { values: Available; children: ComponentChildren }): JSX.Element; // merges values over the inherited ones
export function Mount<N extends Key, W extends Key = never>(props: { item: Mountable<N, W> }): ComponentChildren;
```

- `mount` throws `Error("<name> is missing needs: <key>, <key>")`, listing every required key whose value is `undefined`, in
  declared order. Otherwise it builds an object with only the declared keys that are present, and returns `item.component(given)`.
  One commented cast to `Given<N, W>` is allowed inside `mount`, and nowhere else.
- `Mount` returns `mount(item, useContext(...))`. The component's hooks therefore belong to that `Mount`, so an `item` must not change
  in place.

## App: `src/app/`

```ts
// layout.ts: pure. Which columns exist, and which one is collapsed. At most one is, so both never can be.
type ColumnId = "demos" | "demo";
interface Layout { readonly demo: Demo | null; readonly collapsed: ColumnId | null }
type LayoutAction = { kind: "openDemo"; demo: Demo } | { kind: "toggle"; column: ColumnId };
export const initialLayout: Layout;  // { demo: null, collapsed: null }
export function canToggle(layout: Layout, column: ColumnId): boolean;
export function reduceLayout(layout: Layout, action: LayoutAction): Layout;

// state.ts: pure
export type ViewAction =
  | { kind: "pan"; dxPx: number; dyPx: number }   // the picture follows the pointer
  | { kind: "zoom"; size: Size; xPx: number; yPx: number; factor: number };  // the point under the pointer stays put
export const initialView: View;      // centre (0, 0), 10 px/mm
export function reduceView(view: View, action: ViewAction): View;  // pxPerMm is clamped to 0.1 ... 100000

// viewport.ts: the canvas
export function mountViewport(canvas: HTMLCanvasElement, shape: Shape): () => void;  // returns a function that undoes everything

// viewport-panel.tsx, demo-list.tsx, shell.tsx
export const viewportPanel;  // mountable: name "Viewport", needs ["shape"]
export const demoListPanel;  // mountable: name "DemoList", needs ["demos", "openDemo"]
export function Shell(props: { demos: readonly Demo[] }): JSX.Element;
```

- `canToggle` is true for the collapsed column, and for an expanded one only if a demo is open and nothing is collapsed.
- `toggle` returns the same layout when `canToggle` is false. Otherwise it expands the column if it is collapsed, and collapses it if not.
- `openDemo` with no demo open sets the demo and collapses `"demos"`. With one open it sets the demo and keeps `collapsed`, except
  that a collapsed `"demo"` expands.
- `mountViewport` holds three separate signals: view, size, and drag (`null`, or a `Move | null` from `shape.grab` with the last
  pointer position). It knows nothing about discs.
- An `effect` reads `shape.fields`, view and size, and requests one animation frame if none is pending. The frame paints into an
  `ImageData` (kept until the size changes) and calls `putImageData`.
- The primary button drags what `shape.grab` returns for the point under the pointer, or pans if that is `null`. Capture the pointer. `pointerup` and `pointercancel`
  end the drag. The wheel zooms by `Math.exp(-deltaY * 0.001)`; its listener is `{ passive: false }` and calls `preventDefault`.
- The canvas fills its panel, with one canvas pixel per CSS pixel. A `ResizeObserver` keeps the size current. It is 0 while collapsed.
- `viewportPanel` renders `<canvas />`, and calls `mountViewport` from an effect hook that depends on `shape`.
- `demoListPanel` renders one `<button type="button">` per demo, showing its name. Clicking it calls `openDemo(demo)`.
- `main.tsx` renders `<Shell demos={demos} />` into `#app`.

### Shell markup

`Shell` keeps the layout with `useReducer`. Every column is the same `Column` component, private to `shell.tsx`:

```tsx
<section class={expanded ? "workspace" : "workspace collapsed"} aria-label={title}>
  <button type="button" class="rail" aria-expanded={expanded} disabled={!canToggle} onClick={onToggle}>{title}</button>
  <div class="content" hidden={!expanded}>{children}</div>
</section>
```

- The rail is always there, at the left edge of its column, so a control never moves or loses focus when used. There is no header above
  the content.
- Collapsed content stays mounted and is only hidden, so no work is lost.
- When a column collapses while the focus is inside its content, a `useLayoutEffect` on `expanded` focuses its rail.
- `Shell` renders `<main>` with `<Provide values={{ demos, openDemo }}>` around both columns. The first is titled `Design Selection`
  and mounts `demoListPanel`. The second exists only while `layout.demo` is not null. It is titled with the demo's name, provides
  `demo` (that `Provide` carries `key={layout.demo.name}`), and mounts `demoWorkspace`.
- `demoWorkspaceMount`, private to `shell.tsx`, is a mountable: name `Demo`, needs `["demo"]`; its component makes the shape once with
  `useMemo(() => demo.createShape(), [demo])`, provides `shape`, and mounts `viewportPanel`.

The styles are in `index.html`: `main` is a flex row. `.workspace` is a flex row with `flex: 1 1 0; min-width: 0`, and `.collapsed` has
`flex: 0 0 48px`. `.rail` has `flex: 0 0 48px`, `box-sizing: border-box` and `writing-mode: vertical-rl`. `.content` has
`flex: 1 1 0; min-width: 0; overflow: auto`, and must not set `display`, which would defeat `hidden`. Focused buttons keep a visible outline.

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
    { name: "demos-only-from-main", severity: "error", from: { path: "^src/", pathNot: "^src/(demos/|app/main\\.tsx$)" }, to: { path: "^src/demos/" } },
  ],
  options: {
    doNotFollow: { path: "node_modules" },
    tsPreCompilationDeps: true,
    tsConfig: { fileName: "tsconfig.json" },
  },
};
```
