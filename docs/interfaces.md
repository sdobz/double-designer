# Interfaces

Names, signatures and data shapes. For why the layers exist see [architecture.md](architecture.md); for how to change them see
[design.md](design.md). Relative imports include the extension (`./graph.ts`), so Node can run `src/sdf` directly.
Use `import type` for types. No enums, namespaces or constructor parameter properties. Export only what another file imports.

## Scalar graph: `src/sdf/graph.ts`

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
type ScalarOp = OpOf<OpKind>;

export interface ScalarGraph { readonly ops: readonly ScalarOp[]; readonly output: Ref }
export type Params = Readonly<Record<string, number>>; // a value for every `param` op, by name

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
export function constantPerDrawing(graph: ScalarGraph): readonly boolean[]; // per op: doesn't depend on x or y
```

Adding an op identical to an earlier one returns the earlier `Ref` (use a `Map` keyed by `JSON.stringify(op)`).
There is no other simplification. More ops are added when a shape needs them.

## Shapes: `src/sdf/shape.ts` and `src/sdf/shapes.ts`

```ts
// shape.ts
export interface Shape { lower(p: PointRef, g: GraphBuilder): Ref } // the distance at p in mm, negative inside
export type Value = number | { readonly param: string };            // a literal, or a named parameter
export function param(name: string): Value;
export function valueRef(value: Value, g: GraphBuilder): Ref;
export function lower(shape: Shape): ScalarGraph;

// shapes.ts: the general ones
export function circle(radiusMm: Value): Shape;                          // centred on the origin
export function ellipse(semiMajorMm: Value, semiMinorMm: Value): Shape;  // centred on the origin, major axis on x
export function translate(child: Shape, xMm: Value, yMm: Value): Shape;
export function rotate(child: Shape, angleRad: Value): Shape;            // counterclockwise about the origin
export function union(a: Shape, b: Shape): Shape;
export function intersection(a: Shape, b: Shape): Shape;
export function subtract(a: Shape, b: Shape): Shape;                     // a without b
export function polarRepeat(child: Shape, count: Value): Shape;          // copies about the origin; the child sits on +x

// src/strain-wave/tooth.ts and flex-path.ts: shapes only the strain wave uses
export function involuteTooth(baseRadiusMm: Value, baseHalfAngleRad: Value): Shape; // centred on +x, no tip or root
export function alongEllipse(child: Shape, path: EllipsePath, count: Value, phase: Value): Shape;
```

A shape is anything with a `lower`. A study defines its own in its own folder, and they combine with the general ones:

```ts
const halfPlane: Shape = { lower: (p) => p.x }; // inside where x < 0
intersection(halfPlane, circle(5));
```

Write the formula with 32 bits in mind: subtracting two large, nearly equal numbers loses precision in GLSL. The acceptance test compares
every shape of every study in `src/studies.ts` with JavaScript, so a formula that is too rough fails there.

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

## Design files: `designs/` and `src/strain-wave/design.ts`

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

## Gears: `src/strain-wave/gears.ts`

```ts
export function flexspline(): Shape;
export function circularSpline(): Shape;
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

## JavaScript: `src/sdf/to-js.ts`

The reference, in 64 bits. Tests, measurement and picking use it.

```ts
export type Field = (xMm: number, yMm: number) => number;  // negative inside
export interface Program { bind(params: Params): Field }    // cheap; called whenever a parameter changes
export function toJs(graph: ScalarGraph): Program;          // slow; called once per shape
export function parameterValues(graph: ScalarGraph, refs: readonly Ref[]): (params: Params) => number[];
```

- It generates JavaScript with `new Function`: op `i` becomes `const v<i> = <expression>;`, from one table with an entry per op kind.
- Ops that are constant per drawing run once, in `bind`. The rest run for every point.
- `bind` throws `Error("missing parameter: <name>")` if the graph uses a parameter that `params` lacks.
- `parameterValues` gives the values of chosen ops that are constant per drawing. The GLSL generator uses it.

## GLSL: `src/sdf/to-glsl.ts`

For display only.

```ts
interface GlslField {
  readonly source: string;             // the function `float <name>(float x, float y)` and its uniform
  readonly uniform: string;            // `<name>Values`, a float array
  values(params: Params): number[];    // what to set it to
}
export function toGlsl(graph: ScalarGraph, name: string): GlslField;
export const glslMath: string;         // goes once before any source
```

- GLSL has only 32-bit numbers. Whatever is constant per drawing is computed in JavaScript and passed in as a uniform, so changing a
  parameter never recompiles.
- `glslMath` has our own `sin`, `cos` and `atan2`. The built-in ones were measured up to 0.006 mm wrong at an outline, and differ per driver.
- **Tolerance:** within 0.1 mm of an outline, GLSL is within 0.001 mm of JavaScript, and never on the wrong side of an outline further
  away than that. The machine shop's finest measurement is 0.001 inch, 25 times as much. The worst measured is 0.00002 mm, in Chromium's
  software renderer.

## Penetration: `src/sdf/penetration.ts`

`penetrationMm(of, into, box, stepMm)`: how far one shape goes into another. See [mechanism.md](mechanism.md) § Overlap.

## Viewer: `src/viewer/`

```ts
// camera.ts: pure. World y points up; pixel y points down.
export interface Camera { readonly centerXMm: number; readonly centerYMm: number; readonly pxPerMm: number }
export interface Size { readonly widthPx: number; readonly heightPx: number }
export interface Point { readonly xMm: number; readonly yMm: number }
export const defaultCamera: Camera;  // centre (0, 0), 10 px/mm
export function toWorld(camera: Camera, size: Size, xPx: number, yPx: number): Point;
type CameraAction =
  | { kind: "pan"; dxPx: number; dyPx: number }   // the picture follows the pointer
  | { kind: "zoom"; size: Size; xPx: number; yPx: number; factor: number };  // the point under the pointer stays put
export function reduceCamera(camera: Camera, action: CameraAction): Camera;  // pxPerMm is clamped to 0.1 ... 10000

// scene.ts: what there is to see, and where to look at it from
type Rgb = readonly [number, number, number];
interface Layer { readonly shape: Shape; readonly color: Rgb }
export type Move = (dxMm: number, dyMm: number) => void;
interface Solid extends Layer { readonly drag?: Move }  // without it, a drag pans
export interface Scene {
  readonly solids: readonly Solid[];
  readonly backdrops: readonly Layer[];
  readonly params: ReadonlySignal<Params>;              // for every shape
}
export interface View { readonly name: string; readonly start: Camera; readonly follow?: ReadonlySignal<Point> }
export const colors: { background; first; second; overlap; backdrop };

// pick.ts, renderer.ts, viewer.ts
export function createPicker(scene: Scene): (params: Params, xMm: number, yMm: number) => Move | null;
export function createRenderer(scene: Scene): Renderer;  // draw(target, camera, params) and dispose()
export function mountViewer(canvas, scene: Scene, view: View, onError: (message: string | null) => void): () => void;
```

A pixel is sampled at its centre, and is inside a shape when the distance is `< 0`. Later layers are in front:

| Color | RGB | Where |
|---|---|---|
| `overlap` | 214, 40, 40 | inside two or more solids |
| a solid's own | `first` is 158, 202, 225 and `second` is 199, 233, 192 | inside that solid only |
| a backdrop's own | `backdrop` is 217, 217, 217 | inside that backdrop and no solid |
| `background` | 255, 255, 255 | inside nothing |

- **Drawing:** browsers allow only a few WebGL contexts, so all viewers draw on one hidden canvas and copy the result to their own 2D
  canvas. If the browser takes the context away, the next drawing makes a new one.
- **Camera:** its centre is relative to `follow`, so a moving point carries the picture with it, and pan and zoom still work.
- **Repainting:** when the parameters, camera or size change, one animation frame is requested if none is pending.
- **Dragging:** the primary button drags the front solid under the pointer if it has `drag`, and pans otherwise. The wheel zooms by
  `Math.exp(-deltaY * 0.001)`.
- **Size:** one canvas pixel per CSS pixel, kept current by a `ResizeObserver`. It is 0 while collapsed.

## Studies: `src/workspace/study.ts` and `src/studies.ts`

A study is something the user opens to look at, move and measure. The app knows it only through these types.

```ts
export interface Slider { label: string; value: Signal<number>; min: number; max: number; step: number; unit: string }  // all readonly
export interface Readout { label: string; value: ReadonlySignal<string> }                                                // all readonly; value has its unit
export interface StudyContent { scene: Scene; views: readonly View[]; sliders: readonly Slider[]; readouts: readonly Readout[] }  // all readonly
export interface Study { readonly name: string; open(): StudyContent }  // fresh state each time
```

To add one, write it in its subject's folder and list it in `src/studies.ts`. `open` returns plain descriptions: a study never compiles
or draws anything itself.

- `circles` (`src/circles/study.ts`): two discs of radius 10 at (-6, 0) and (6, 0). Dragging one moves it.
- `gears` (`src/strain-wave/studies.ts`): both gears of `designs/baseline.json`, undeformed. They really do overlap in places. It stays as
  the reference that is checked against FreeCAD.
- `strainWave` (same file): the flexed flexspline, the circular spline, and the wave generator as backdrop. The slider holds the angle in
  degrees, and a second view named "Tooth" follows tooth 0.
- `halfPath` (same file): the tooth of [flex-spline-geometry.md](flex-spline-geometry.md) § Construction, with a slider per parameter. A second
  view named "Tooth" follows the middle of tooth 0, and readouts show its numbers.

## Workspace: `src/workspace/`

How [ui.md](ui.md) § Needs are typed is written. Panels and workspaces are both `Mountable`.

```ts
// needs.ts
interface Values { // every context key, and the type of its value
  readonly studies: readonly Study[];
  readonly openStudy: (study: Study) => void;
  readonly study: Study;
  readonly scene: Scene;
  readonly view: View;
  readonly slider: Slider;
  readonly readouts: readonly Readout[];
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
export function mountable(item: Mountable<N, W>): Mountable<N, W>; // returns item; infers N and W
export function mount(item: Mountable<N, W>, available: Available): ComponentChildren;

// context.tsx: the only file that reads the preact context
export function Provide(props: { values: Available; children: ComponentChildren }): JSX.Element; // merges values over the inherited ones
export function Mount(props: { item: Mountable<N, W> }): ComponentChildren;

// layout.ts: pure. Which columns exist, and which one is collapsed. At most one is, so both never can be.
export type ColumnId = "studies" | "study";
export interface Layout { readonly study: Study | null; readonly collapsed: ColumnId | null }
export type LayoutAction = { kind: "openStudy"; study: Study } | { kind: "toggle"; column: ColumnId };
export const initialLayout: Layout;  // { study: null, collapsed: null }
export function canToggle(layout: Layout, column: ColumnId): boolean;
export function reduceLayout(layout: Layout, action: LayoutAction): Layout;

// study-list.tsx, view-panel.tsx, slider-panel.tsx, readouts-panel.tsx, shell.tsx
export const studyListPanel;  // mountable: name "StudyList", needs ["studies", "openStudy"]
export const viewPanel;       // mountable: name "View", needs ["scene", "view"]
export const sliderPanel;     // mountable: name "Slider", needs ["slider"]
export const readoutsPanel;   // mountable: name "Readouts", needs ["readouts"]
export function Shell(props: { studies: readonly Study[] }): JSX.Element;
```

- `mount` throws `Error("<name> is missing needs: <key>, <key>")`, listing every required key whose value is `undefined`, in
  declared order. Otherwise it builds an object with only the declared keys that are present, and returns `item.component(given)`.
  One commented cast to `Given<N, W>` is allowed inside `mount`, and nowhere else.
- `Mount` returns `mount(item, useContext(...))`. The component's hooks therefore belong to that `Mount`, so an `item` must not change
  in place.
- `canToggle` is true for the collapsed column, and for an expanded one only if a study is open and nothing is collapsed.
- `toggle` returns the same layout when `canToggle` is false. Otherwise it expands the column if it is collapsed, and collapses it if not.
- `openStudy` with no study open sets the study and collapses `"studies"`. With one open it sets the study and keeps `collapsed`, except
  that a collapsed `"study"` expands.
- `viewPanel` is a canvas whose `aria-label` is the view's name. If drawing fails it also shows `Can't draw: <reason>` with `role="alert"`.
- `sliderPanel` is a range input labelled `slider.label`, and an `<output>` with the value and unit, to as many decimals as `step` has.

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
- `Shell` renders `<main>` with `studies` and `openStudy` provided around both columns. The first is titled `Design Selection` and mounts
  `studyListPanel`. The second exists only while a study is open. It is titled with the study's name and provides `study`, keyed by the name.
- The study's workspace calls `study.open()` once, provides `scene`, and mounts one `viewPanel` per view, side by side, with one
  `sliderPanel` per slider under them, and a `readoutsPanel` if there are readouts. The shell never asks which study it is.

The styles are in `index.html`. `.content` must not set `display`, which would defeat `hidden`. Focused buttons keep a visible outline.

Studies and cameras are not saved yet, so a reload resets both.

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

`.dependency-cruiser.cjs` checks five rules:

- `src/sdf` and `src/lab` import nothing from outside themselves, except `vitest` in tests and `yaml` in `src/lab`;
- `src/viewer` doesn't import `src/workspace`;
- `src/sdf`, `src/lab`, `src/viewer` and `src/workspace` import no subject, such as `src/strain-wave`;
- there are no import cycles.
