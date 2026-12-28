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
  div: { a: Ref; b: Ref };
  min: { a: Ref; b: Ref };
  max: { a: Ref; b: Ref };
  atan2: { a: Ref; b: Ref }; // a is y, b is x; result in -π ... π
  sqrt: { a: Ref };
  floor: { a: Ref };
  sin: { a: Ref };
  cos: { a: Ref };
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
  div(a: Ref, b: Ref): Ref;
  min(a: Ref, b: Ref): Ref;
  max(a: Ref, b: Ref): Ref;
  atan2(y: Ref, x: Ref): Ref;
  sqrt(a: Ref): Ref;
  floor(a: Ref): Ref;
  sin(a: Ref): Ref;
  cos(a: Ref): Ref;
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
  union: { readonly a: Node; readonly b: Node };
  intersection: { readonly a: Node; readonly b: Node };
  subtract: { readonly a: Node; readonly b: Node };                         // a without b
  polarRepeat: { readonly child: Node; readonly count: Value };             // copies about the origin; the child sits on +x
  involuteTooth: { readonly baseRadiusMm: Value; readonly baseHalfAngleRad: Value }; // centred on +x, no tip or root
  rotate: { readonly child: Node; readonly angleRad: Value };               // counterclockwise about the origin
  ellipse: { readonly semiMajorMm: Value; readonly semiMinorMm: Value };    // centred on the origin, major axis on x
  alongEllipse: { readonly child: Node; readonly path: EllipsePath; readonly count: Value; readonly phase: Value };
}
export interface EllipsePath { // an ellipse, with the series that turn arc length into angle: see mechanism.md
  readonly semiMajorMm: Value;
  readonly semiMinorMm: Value;
  readonly toArc: Value;
  readonly toAngle: readonly [Value, Value, Value];
}
type NodeKind = keyof NodeFields;
type NodeOf<K extends NodeKind> = { [P in K]: { readonly kind: P } & NodeFields[P] }[K];
export type Node = NodeOf<NodeKind>;

export function param(name: string): Value;
export function circle(radiusMm: Value): Node;
export function translate(child: Node, xMm: Value, yMm: Value): Node;
export function union(a: Node, b: Node): Node;
export function intersection(a: Node, b: Node): Node;
export function subtract(a: Node, b: Node): Node;
export function polarRepeat(child: Node, count: Value): Node;
export function involuteTooth(baseRadiusMm: Value, baseHalfAngleRad: Value): Node;
export function rotate(child: Node, angleRad: Value): Node;
export function ellipse(semiMajorMm: Value, semiMinorMm: Value): Node;
export function alongEllipse(child: Node, path: EllipsePath, count: Value, phase: Value): Node;
export function lower(node: Node): ScalarGraph;
```

One typed table holds what is known about each kind, and one generic function dispatches into it without a cast:

```ts
interface Point { x: Ref; y: Ref }
interface NodeDef<K extends NodeKind> { lower(node: NodeOf<K>, p: Point, g: GraphBuilder): Ref }
const nodes: { [K in NodeKind]: NodeDef<K> } = { /* one entry per kind */ };

function lowerNode<K extends NodeKind>(node: NodeOf<K>, p: Point, g: GraphBuilder): Ref {
  return nodes[node.kind].lower(node, p, g);
}
```

If the compiler rejects that call, one commented cast inside `lowerNode` is allowed, and nowhere else.

- `circle` lowers to `sqrt(x*x + y*y) - radius`.
- `translate` lowers its child at the point `(x - xMm, y - yMm)`.
- `union` is `min(a, b)`, `intersection` is `max(a, b)`, and `subtract` is `max(a, 0 - b)`.
- `polarRepeat` turns the point into the sector around +x, then lowers its child there:
  `r = sqrt(x*x + y*y)`, `angle = atan2(y, x)`, `sector = 2π / count`,
  `folded = angle - sector * floor(angle / sector + 0.5)`, child at `(r * cos(folded), r * sin(folded))`.
  The child must fit inside its own sector.
- `involuteTooth` is the region between two mirrored involutes of the base circle. `baseHalfAngleRad` is half the tooth's angle where
  they meet the base circle. With `rb` the base radius:
  `t = sqrt(max(x*x + y*y - rb*rb, 0))`, `angle = atan2(y, x)`, `absAngle = max(angle, 0 - angle)`,
  distance `= rb * (absAngle - baseHalfAngleRad) + t - rb * atan2(t, rb)`.
  Involutes of one circle are parallel curves, so outside the base circle this is the true distance to the nearer flank's curve.
  Inside the base circle the sides are radial lines.
- `rotate` lowers its child at `(x * cos(angle) + y * sin(angle), y * cos(angle) - x * sin(angle))`.
- `ellipse` is `(sqrt((x / a) * (x / a) + (y / b) * (y / b)) - 1) * b`, with `a` and `b` the semi-axes.
- `alongEllipse` puts `count` copies of a child at equal arc lengths along the ellipse. The child's origin sits on the curve and its +x
  points outward along the normal. Copy `k` is `k - phase` pitches of arc from the major axis on +x, counterclockwise. With `a` and `b` the semi-axes:

      guess = atan2(y * a, x * b)
      pitch = 2π / count
      index = floor((guess + toArc * sin(2 * guess)) / pitch + phase + 0.5)
      arc   = (index - phase) * pitch
      t     = arc + toAngle[0] * sin(2 * arc) + toAngle[1] * sin(4 * arc) + toAngle[2] * sin(6 * arc)
      len   = sqrt((b * cos(t)) * (b * cos(t)) + (a * sin(t)) * (a * sin(t)))
      nx, ny = b * cos(t) / len, a * sin(t) / len
      dx, dy = x - a * cos(t), y - b * sin(t)
      child at (dx * nx + dy * ny, dy * nx - dx * ny)

  `guess` is only exact on the curve. Each copy must stay clear of the middle between two copies by about 0.1 mm.

Whether a node's distance is exact is not recorded yet, because nothing reads it before measurement exists. `union`, `intersection`,
`subtract`, `polarRepeat`, `ellipse` and `alongEllipse` keep the boundary right but not always the distance.

## Design files: `designs/` and `src/mechanism/design.ts`

`designs/baseline.json` is the design the app shows. The values are from [baseline.md](baseline.md) and `designs/attempt.raw.json`.

```json
{
  "version": 1,
  "flexspline": {
    "teeth": 72, "moduleMm": 1, "pressureAngleDeg": 20, "tipDiameterMm": 74, "rootDiameterMm": 69.5,
    "pitchToInnerWallMm": 2.675
  },
  "circularSpline": {
    "teeth": 74, "moduleMm": 1, "pressureAngleDeg": 20, "tipDiameterMm": 72.8, "rootDiameterMm": 76.5,
    "outsideDiameterMm": 80
  }
}
```

```ts
// design.ts: pure
interface Gear {
  readonly teeth: number;
  readonly moduleMm: number;
  readonly pressureAngleDeg: number;
  readonly tipDiameterMm: number;
  readonly rootDiameterMm: number;
}
export interface Design {
  readonly flexspline: Gear & { readonly pitchToInnerWallMm: number };
  readonly circularSpline: Gear & { readonly outsideDiameterMm: number };
}
export function parseDesign(json: unknown): Design; // drops version; throws Error on the first problem
```

Checks run in this order, for the file and then for `flexspline` before `circularSpline`. `<gear>` is the gear's key:

| Problem | Message |
|---|---|
| the file isn't an object | `design must be an object` |
| `version` isn't 1 | `unsupported design version: <version>` |
| a gear isn't an object | `<gear> must be an object` |
| a field isn't a finite number above 0 | `<gear>.<field> must be a positive number` |
| `teeth` isn't whole, or is below 3 | `<gear>.teeth must be a whole number of at least 3` |
| flexspline tip <= root | `flexspline.tipDiameterMm must be larger than rootDiameterMm` |
| circular spline root <= tip | `circularSpline.rootDiameterMm must be larger than tipDiameterMm` |
| circular spline outside <= root | `circularSpline.outsideDiameterMm must be larger than rootDiameterMm` |
| the smaller of tip and root < `teeth * moduleMm * cos(pressure angle)` | `<gear>: teeth must start outside the base circle` |
| `pitchToInnerWallMm` <= (flexspline pitch diameter - root) / 2 | `flexspline.pitchToInnerWallMm must be larger than the depth of the teeth` |
| circular spline pitch diameter <= flexspline's, or >= 1.5 times it | `circularSpline pitch diameter must be between 1 and 1.5 times the flexspline's` |

The last two run once, after both gears' base circle checks. A pitch diameter is `teeth * moduleMm`. The version is still 1, because the
app has never saved a design.
Use a type guard `isRecord(value: unknown): value is Record<string, unknown>`, not casts or `any`.

`designs/attempt.outlines.json` holds points on the outlines FreeCAD generated, in mm, for checking only. The app never loads it:
`{ "flexspline": [[x, y], ...], "circularSpline": [[x, y], ...] }`. See [baseline.md](baseline.md) § Tooth outlines.

## Gears: `src/mechanism/gears.ts`

```ts
export function flexspline(): Node;
export function circularSpline(): Node;
export function gearParams(design: Design): Params; // for both gears
```

Both are undeformed and centred on the origin. A flexspline tooth is centred on +x, and so is a gap of the circular spline.
The flexspline is solid here. The flexed one, its inner wall and the wave generator are in [mechanism.md](mechanism.md).

The circular spline is a disc with a gear-shaped hole, so both gears use one private function `toothedDisc(gear)`, where `gear` is
`"flexspline"` or `"circularSpline"` and prefixes the parameter names:

    intersection(circle(outerRadiusMm), union(circle(innerRadiusMm), polarRepeat(involuteTooth(baseRadiusMm, baseHalfAngleRad), teeth)))

- `flexspline()` is `toothedDisc("flexspline")`.
- `circularSpline()` is `subtract(circle(param("circularSpline.outsideRadiusMm")), toothedDisc("circularSpline"))`.

| Parameter, after `<gear>.` | Value |
|---|---|
| `teeth` | `teeth` |
| `innerRadiusMm` | half the smaller of tip and root diameter |
| `outerRadiusMm` | half the larger |
| `baseRadiusMm` | `teeth * moduleMm / 2 * cos(a)`, with `a` the pressure angle in radians |
| `baseHalfAngleRad` | `π / (2 * teeth) + tan(a) - a` |
| `outsideRadiusMm` | half `outsideDiameterMm`; circular spline only |

Tooth and gap are equally wide on the pitch circle, because the baseline has no backlash or shift.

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
export interface Point { readonly xMm: number; readonly yMm: number }
export function toWorld(view: View, size: Size, xPx: number, yPx: number): Point;
// xMm = centerXMm + (xPx - widthPx / 2) / pxPerMm
// yMm = centerYMm - (yPx - heightPx / 2) / pxPerMm

// paint.ts
export interface Pixels { readonly data: Uint8ClampedArray; readonly width: number; readonly height: number } // fits ImageData
export interface Fields { readonly a: Field; readonly b: Field; readonly backdrop?: Field }
export const colors: { background; a; b; overlap; backdrop };  // each `readonly [number, number, number]`
export function paint(target: Pixels, view: View, fields: Fields): void;
```

`paint` samples each pixel at its centre, `(column + 0.5, row + 0.5)`, and writes opaque RGBA. A point is inside a shape when its
field is `< 0`. Don't allocate per pixel: compute `xMm` and `yMm` in the loops instead of calling `toWorld` for each.

| Color | RGB | Where |
|---|---|---|
| `background` | 255, 255, 255 | inside nothing |
| `a` | 158, 202, 225 | inside `a` only |
| `b` | 199, 233, 192 | inside `b` only |
| `overlap` | 214, 40, 40 | inside both `a` and `b` |
| `backdrop` | 217, 217, 217 | inside `backdrop`, and neither `a` nor `b` |

A backdrop never counts as overlap. Evaluate it only for pixels inside neither `a` nor `b`.

## Demos: `src/app/demo.ts` and `src/demos/`

The shell and the viewport know a demo only through these types. Only `main.tsx` imports from `src/demos/`.

```ts
// src/app/demo.ts: types only
export type Move = (dxMm: number, dyMm: number) => void;
export interface Motion {
  readonly angleRad: Signal<number>;          // the wave generator's angle, 0 ... 2π; the scrubber writes it
  readonly tooth: ReadonlySignal<Point>;      // where the followed tooth is at that angle
}
export interface Shape {
  readonly fields: ReadonlySignal<Fields>;    // a new value whenever the design or the angle changes
  readonly motion?: Motion;                   // only for shapes that move
  grab(xMm: number, yMm: number): Move | null; // what a drag from this point moves; null means the drag pans
}
export interface Demo { readonly name: string; createShape(): Shape }

// src/demos/registry.ts
export const demos: readonly Demo[]; // Circles (createCircles), Gears (createGears), Strain wave (createStrainWave)

// src/demos/strain-wave.ts
export function createStrainWave(): Shape; // a: flexed flexspline, b: circular spline, backdrop: wave generator

// src/demos/gears.ts
export function createGears(): Shape; // a: flexspline, b: circular spline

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
- `createGears` imports `designs/baseline.json`, passes it through `parseDesign`, and compiles and binds both gears once. `fields` is a
  `signal` that never changes, and `grab` always returns `null`, so a drag pans. The undeformed gears really do overlap in places.
  It stays as the reference that is checked against FreeCAD.
- `createStrainWave` parses the same design. It compiles the three shapes once, and binds the circular spline once. `angleRad` is a
  `signal(0)`. A `computed` merges `gearParams`, `flexParams` (both computed once) and `angleParams(design, angleRad.value)`; `fields` and
  `tooth` (`toothPose(params, 0)`) are `computed` from it. `grab` always returns `null`.

## Needs: `src/app/needs.ts` and `src/app/context.tsx`

How [ui.md](ui.md) § Needs are typed is written. Panels and workspaces are both `Mountable`.

```ts
// needs.ts: pure, type imports only
interface Values { // every context key, and the type of its value
  readonly demos: readonly Demo[];
  readonly openDemo: (demo: Demo) => void;
  readonly demo: Demo;
  readonly shape: Shape;
  readonly motion: Motion;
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
export function mountViewport(
  canvas: HTMLCanvasElement, shape: Shape, start: View, anchor: ReadonlySignal<Point>,
): () => void;  // returns a function that undoes everything

// viewport-panel.tsx, tooth-panel.tsx, scrub-panel.tsx, demo-list.tsx, shell.tsx
export const viewportPanel;  // mountable: name "Viewport", needs ["shape"]
export const toothPanel;     // mountable: name "Tooth", needs ["shape", "motion"]
export const scrubPanel;     // mountable: name "Scrub", needs ["motion"]
export const demoListPanel;  // mountable: name "DemoList", needs ["demos", "openDemo"]
export function Shell(props: { demos: readonly Demo[] }): JSX.Element;
```

- `canToggle` is true for the collapsed column, and for an expanded one only if a demo is open and nothing is collapsed.
- `toggle` returns the same layout when `canToggle` is false. Otherwise it expands the column if it is collapsed, and collapses it if not.
- `openDemo` with no demo open sets the demo and collapses `"demos"`. With one open it sets the demo and keeps `collapsed`, except
  that a collapsed `"demo"` expands.
- `mountViewport` holds three separate signals: view, size, and drag (`null`, or a `Move | null` from `shape.grab` with the last
  pointer position). It knows nothing about discs.
- The view signal starts at `start`, and its centre is relative to `anchor`. A `computed` named `shown` adds the anchor to the centre.
  Painting and `shape.grab` use `shown`; `reduceView` works on the relative view. So a moving anchor carries the picture with it, and
  pan and zoom still work while following.
- An `effect` reads `shape.fields`, view and size, and requests one animation frame if none is pending. The frame paints into an
  `ImageData` (kept until the size changes) and calls `putImageData`.
- The primary button drags what `shape.grab` returns for the point under the pointer, or pans if that is `null`. Capture the pointer. `pointerup` and `pointercancel`
  end the drag. The wheel zooms by `Math.exp(-deltaY * 0.001)`; its listener is `{ passive: false }` and calls `preventDefault`.
- The canvas fills its panel, with one canvas pixel per CSS pixel. A `ResizeObserver` keeps the size current. It is 0 while collapsed.
- `viewportPanel` renders `<canvas aria-label="Viewport" />`, and calls `mountViewport` from an effect hook that depends on `shape`. It passes
  `initialView` and an anchor that stays at (0, 0), a module constant.
- `toothPanel` is the same with `<canvas aria-label="Tooth" />`, the anchor `motion.tooth`, and a start of centre (0, 0) at 100 px/mm.
- `scrubPanel` renders the markup below. `degrees` is `(motion.angleRad.value * 180 / Math.PI).toFixed(1)`. `onInput` sets
  `motion.angleRad.value` to `event.currentTarget.valueAsNumber * Math.PI / 180`.

  ```tsx
  <div class="scrub">
    <input type="range" aria-label="Wave generator angle" min="0" max="360" step="0.1" value={degrees} onInput={onInput} />
    <output>{degrees}°</output>
  </div>
  ```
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
  `useMemo(() => demo.createShape(), [demo])`, provides `shape` and `motion` (`shape.motion`, possibly undefined), and renders the markup
  below. The two extra panels exist only when their need is met; the shell doesn't ask which demo it is.

```tsx
<div class="demo">
  <div class="views">
    <Mount item={viewportPanel} />
    {shape.motion !== undefined && <Mount item={toothPanel} />}
  </div>
  {shape.motion !== undefined && <Mount item={scrubPanel} />}
</div>
```

The styles are in `index.html`: `main` is a flex row. `.workspace` is a flex row with `flex: 1 1 0; min-width: 0`, and `.collapsed` has
`flex: 0 0 48px`. `.rail` has `flex: 0 0 48px`, `box-sizing: border-box` and `writing-mode: vertical-rl`. `.content` has
`flex: 1 1 0; min-width: 0; overflow: auto`, and must not set `display`, which would defeat `hidden`. Focused buttons keep a visible outline.
`.demo` is a flex column with `height: 100%`. `.views` is a flex row with `flex: 1 1 0; min-height: 0`, and `.views canvas` has
`flex: 1 1 0; min-width: 0`, so two canvases share the width equally. `.scrub` is a flex row with `flex: 0 0 auto; gap: 8px; padding: 8px`.
Its input has `flex: 1 1 0; min-width: 0`, and its output `flex: 0 0 4em`.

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
