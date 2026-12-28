# 03 — Scrub the mechanism

The strain wave gear in motion, as a third demo: an elliptical wave generator, a flexspline whose teeth sit along the flexed curve, a
scrubber for the angle, and a second view that follows one tooth. A command-line tool measures the overlap, and its table replaces the
unverified estimate in [docs/baseline.md](../docs/baseline.md).

Every name, formula, signature and piece of markup is settled in [docs/mechanism.md](../docs/mechanism.md) and
[docs/interfaces.md](../docs/interfaces.md). Those docs already describe the end of this milestone, so they are ahead of the code. Follow them
exactly. If one turns out to be wrong, fix the doc in the same task. Export only what another file imports.

`tools/check` fails on unused exports until the last task, so the earlier tasks don't run it. Verify scripts go in `build/`, which isn't committed.

Not in this milestone: GLSL, faster painting, playing the angle automatically, plots, editing the design, saving the angle, bending teeth.

### 1. Acceptance test

Written before the mechanism exists, so all of it must fail now, and only because things are missing.

- Create `accept/03-strain-wave.test.ts`. Copy the server and browser setup, the colors, `demoButton` and `openDemo` from
  `accept/02-baseline-gears.test.ts`, but use port 4183 and a page of 1648 x 300. The page is short because painting is slow. Add the color
  `backdrop`, 217, 217, 217. Don't change the other acceptance tests.
- Give every test `{ timeout: 30_000 }` as its second argument.
- Helpers:
  - `openStrainWave()`: `openDemo("Strain wave")`, then wait for `canvas[aria-label="Tooth"]` to be visible, then for two animation frames.
  - `slider()`: `page.getByRole("slider", { name: "Wave generator angle" })`.
  - `setAngle(deg: string)`: `slider().fill(deg)`, then wait for two animation frames with `page.evaluate` and nested `requestAnimationFrame`
    calls. The picture is then up to date.
  - `pixelAt(label, dxPx, dyPx)`: the RGB of the canvas with that `aria-label`, at column `Math.floor(width / 2 + dxPx)` and row
    `Math.floor(height / 2 + dyPx)`. Read `width` and `height` in the page.
  - `redPixels(label)`: how many pixels of that canvas are exactly `overlap`.
- Write exactly these 6 tests:
  1. `the overlap table in baseline.md is what the tool measures`: run `execFileSync("node", ["tools/overlap.ts"], { encoding: "utf8" })`.
     `docs/baseline.md` contains the trimmed output. The output has a row for 59° with a number from 0.045 to 0.060, and its last line is
     `| 90° | none, 0.41 clear |`.
  2. `a full turn moves a tooth back by two teeth`: load `/src/demos/strain-wave.ts` with `vite.ssrLoadModule`, as the 02 test loads its demo, and
     call `createStrainWave()`. Set `motion.angleRad.value` and read `motion.tooth.value`. At 0 it is (37, 0), and at 1.0019 it is
     (35.5055, -0.5419), both within 0.001. At `2 * Math.PI`, `atan2(yMm, xMm)` in degrees is within 0.05 of -9.74. Field `a` has the same
     values at 0 and at `2 * Math.PI`, within 1e-6, at 100 points spread around the circle of radius 36.
  3. `scrubs a full revolution`: open the demo. The slider's `min` is `0` and its `max` is `360`. `pixelAt("Viewport", 0, 0)` is `backdrop`.
     For the angles `0`, `90`, `180`, `270`, `360` in turn, `pixelAt("Viewport", 362, 0)` is `a`, `background`, `a`, `background`, `a`.
  4. `follows one tooth all the way round`: open the demo. For every 30° from 0 to 360, `pixelAt("Tooth", 0, 0)` is `a`.
  5. `shows the overlap where baseline.md says`: open the demo. At `57.4` `redPixels("Tooth")` is above 0; at `87.6` it is 0. Those angles put
     the followed tooth 59° and 90° of arc from the major axis.
  6. `scrubs from the keyboard`: open the demo and focus the slider. After `End`, `page.locator("output")` reads `360.0°`; after `Home`, `0.0°`;
     after `ArrowRight`, `0.1°`. Then click the `Design Selection` region's `button.rail`, open `Gears`, and poll until `slider()` has a count of 0
     and `main canvas` a count of 1.

**Verify**
```bash
nix develop -c bash -c 'npm run typecheck || exit 1; mkdir -p build; if npx vitest run accept/03 > build/accept-03.log 2>&1; then echo "passed too early"; exit 1; fi; for s in "no Strain wave demo" "src/demos/strain-wave.ts" "tools/overlap.ts" "6 failed"; do grep -q "$s" build/accept-03.log || { echo "log lacks: $s"; exit 1; }; done'
```

- [x] Done

### 2. Paint a backdrop

Makes room for the wave generator. The picture of the existing demos doesn't change.

- In `src/render/paint.ts`, export `Fields`, add `colors.backdrop`, and change the signature to `paint(target, view, fields)`, per
  `docs/interfaces.md` § Rendering. Evaluate the backdrop only for pixels inside neither `a` nor `b`.
- In `src/app/demo.ts`, `Shape.fields` becomes `ReadonlySignal<Fields>`, importing the type from `../render/paint.ts`.
- Update the callers: `src/app/viewport.ts` passes `shape.fields.value` whole. `src/demos/gears.ts` uses `signal<Fields>` in place of its own
  object type.
- In `src/render/paint.test.ts`, change the calls to the new signature without changing what they expect. Add one test: a backdrop
  shows only where neither `a` nor `b` is, and never counts as overlap.
- Don't change how the viewport handles its view. That is task 3.

**Verify**
```bash
nix develop -c bash -c 'npm run typecheck && npm test && npm run deps && grep -q "backdrop" src/render/paint.test.ts && npx vitest run accept/01-see accept/02'
```

- [x] Done

### 3. A viewport that can follow a point

Makes room for the tooth view. What the app shows doesn't change.

- In `src/render/view.ts`, export the interface `Point` from `docs/interfaces.md` § Rendering, and make it the return type of `toWorld`.
- In `src/app/demo.ts`, add `Motion`, and the optional `motion` on `Shape`, per § Demos.
- In `src/app/needs.ts`, add `readonly motion: Motion` to `Values`.
- In `src/app/viewport.ts`, change the signature to `mountViewport(canvas, shape, start, anchor)`, per § App:
  - the `view` signal starts at `start`, and stays relative to the anchor;
  - a `computed` named `shown` is `view` with `anchor.value.xMm` and `.yMm` added to its centre;
  - the paint effect tracks `shown`, the frame paints with `shown.value`, and `onPointerDown` uses `shown.value` for `toWorld`;
  - `reduceView` keeps working on `view`.
- In `src/app/viewport-panel.tsx`, pass `initialView` and a module constant `signal<Point>({ xMm: 0, yMm: 0 })`, and render
  `<canvas ref={canvasRef} aria-label="Viewport" />`.
- Don't create the tooth or scrub panel, and don't change `shell.tsx`. That is task 12.

**Verify**
```bash
nix develop -c bash -c 'npm run typecheck && npm test && npm run deps && npx vitest run accept/01 accept/02 && grep -q "anchor: ReadonlySignal<Point>" src/app/viewport.ts && grep -q "aria-label=\"Viewport\"" src/app/viewport-panel.tsx'
```

- [x] Done

### 4. The inner wall in the design file

- Add `"pitchToInnerWallMm": 2.675` to `flexspline` in `designs/baseline.json`.
- In `src/mechanism/design.ts`, add the field to `Design` and `parseDesign`, and add the last two checks of the error table, per
  `docs/interfaces.md` § Design files. Both run after both base circle checks, in the table's order.
- Update the design literals in `src/mechanism/design.test.ts` and `src/mechanism/gears.test.ts`. In `design.test.ts`, add a test for each new row
  with its exact message, including a circular spline that is too large and one that is no larger than the flexspline.
- Don't weaken or remove an existing test.

**Verify**
```bash
mkdir -p build && cat > build/verify-03-4.mjs <<'EOF'
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parseDesign } from "../src/mechanism/design.ts";
const read = () => JSON.parse(readFileSync("designs/baseline.json", "utf8"));
const { version, ...gears } = read();
assert.deepEqual(parseDesign(read()), gears);
assert.equal(gears.flexspline.pitchToInnerWallMm, 2.675);
const fails = (change, message) => { const d = read(); change(d); assert.throws(() => parseDesign(d), { message }); };
const pitch = "circularSpline pitch diameter must be between 1 and 1.5 times the flexspline's";
fails((d) => { delete d.flexspline.pitchToInnerWallMm; }, "flexspline.pitchToInnerWallMm must be a positive number");
fails((d) => { d.flexspline.pitchToInnerWallMm = 1.25; }, "flexspline.pitchToInnerWallMm must be larger than the depth of the teeth");
fails((d) => { d.circularSpline.teeth = 72; }, pitch);
fails((d) => { Object.assign(d.circularSpline, { teeth: 108, tipDiameterMm: 107, rootDiameterMm: 110, outsideDiameterMm: 114 }); }, pitch);
EOF
nix develop -c node build/verify-03-4.mjs && nix develop -c bash -c 'npm run typecheck && npm test && npm run deps && npx vitest run accept/02'
```

- [x] Done

### 5. Ellipse helpers

- Create `src/mechanism/ellipse.ts` with `solveSemiMinorMm` and `arcSeries`, per `docs/mechanism.md` § Ellipse helpers. Follow its numbered steps
  in order. `mean` is private.
- Don't write tests (task 8) or geometry nodes (task 6).

**Verify**
```bash
mkdir -p build && cat > build/verify-03-5.mjs <<'EOF'
import assert from "node:assert/strict";
import { arcSeries, solveSemiMinorMm } from "../src/mechanism/ellipse.ts";
const near = (got, want, by) => assert.ok(Math.abs(got - want) < by, got + " is not " + want);
const A = 37;
const B = solveSemiMinorMm(A, 72 * Math.PI);
near(B, 34.986, 0.001);
near(solveSemiMinorMm(10, 20 * Math.PI), 10, 1e-6);
const { toArc, toAngle } = arcSeries(A, B);
near(toArc, -0.0140, 0.0002);
near(toAngle[0], 0.0140, 0.0002);
near(toAngle[1], 0.000245, 0.00001);
near(toAngle[2], 0.0000066, 0.000001);
// Arc length integrated numerically up to the angle the series gives.
for (const arc of [0.3, 0.8, 1.2, 2, 3, 5]) {
  const t = arc + toAngle[0] * Math.sin(2 * arc) + toAngle[1] * Math.sin(4 * arc) + toAngle[2] * Math.sin(6 * arc);
  const n = 20000;
  let mm = 0;
  for (let i = 0; i < n; i++) {
    const s = ((i + 0.5) * t) / n;
    mm += (Math.hypot(A * Math.sin(s), B * Math.cos(s)) * t) / n;
  }
  near(mm, 36 * arc, 0.0001);
}
EOF
nix develop -c node build/verify-03-5.mjs && nix develop -c bash -c 'npm run typecheck && npm run deps'
```

- [x] Done

### 6. Geometry nodes: rotate, ellipse, along an ellipse

- In `src/sdf/geometry.ts`, add `rotate`, `ellipse` and `alongEllipse`: the entry in `NodeFields`, the exported constructor, and the entry in the
  `nodes` table. Also add the interface `EllipsePath`; export it only if another file ends up importing it. The formulas are in
  `docs/interfaces.md` § Geometry AST. Copy them term by term.
- No new scalar operations, and no change to the existing nodes.
- Don't write tests. That is task 8.

**Verify**
```bash
mkdir -p build && cat > build/verify-03-6.mjs <<'EOF'
import assert from "node:assert/strict";
import * as s from "../src/sdf/geometry.ts";
import { typescriptBackend } from "../src/sdf/typescript.ts";
const field = (node, params = {}) => typescriptBackend.compile(s.lower(node)).bind(params);
const near = (got, want) => assert.ok(Math.abs(got - want) < 1e-9, got + " is not " + want);
const turned = field(s.rotate(s.translate(s.circle(1), 10, 0), s.param("q")), { q: Math.PI / 2 });
near(turned(0, 10), -1);
near(turned(10, 0), Math.hypot(10, 10) - 1);
const e = field(s.ellipse(5, 3));
for (const t of [0, 0.7, 2, 4]) near(e(5 * Math.cos(t), 3 * Math.sin(t)), 0);
near(e(0, 0), -3);
assert.ok(e(4.9, 0) < 0 && e(5.1, 0) > 0 && e(0, 2.9) < 0 && e(0, 3.1) > 0);
const round = { semiMajorMm: 10, semiMinorMm: 10, toArc: 0, toAngle: [0, 0, 0] };
const four = field(s.alongEllipse(s.translate(s.circle(1), 2, 0), round, 4, s.param("phase")), { phase: 0 });
for (const [x, y] of [[12, 0], [0, 12], [-12, 0], [0, -12]]) near(four(x, y), -1);
const back = field(s.alongEllipse(s.circle(1), round, 4, 0.5));
near(back(10 * Math.SQRT1_2, -10 * Math.SQRT1_2), -1);
near(back(10 * Math.SQRT1_2, 10 * Math.SQRT1_2), -1);
const aside = field(s.alongEllipse(s.translate(s.circle(1), 0, 0.5), round, 4, 0));
near(aside(10, 0.5), -1); // the child's +y is counterclockwise
near(aside(-0.5, 10), -1);
const flat = { semiMajorMm: 5, semiMinorMm: 3, toArc: 0, toAngle: [0, 0, 0] };
const onFlat = field(s.alongEllipse(s.translate(s.circle(1), 2, 0), flat, 4, 0));
near(onFlat(7, 0), -1);
near(onFlat(0, 5), -1);
EOF
nix develop -c node build/verify-03-6.mjs && nix develop -c bash -c 'npm run typecheck && npm test && npm run deps'
```

- [x] Done

### 7. The flexed shapes

- Create `src/mechanism/flexed.ts` with `flexedFlexspline`, `waveGenerator`, `flexParams`, `angleParams` and `toothPose`, per
  `docs/mechanism.md` § Flexed shapes. Every size is a `param(...)`, never a number.
- `flexParams` and `angleParams` return only the `flex.` parameters. Callers merge them with `gearParams`.
- `src/mechanism/gears.ts` stays as it is: the undeformed gears are the reference checked against FreeCAD.
- Don't write tests (task 8), measurements (task 9) or a demo (task 11).

**Verify**
```bash
mkdir -p build && cat > build/verify-03-7.mjs <<'EOF'
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parseDesign } from "../src/mechanism/design.ts";
import { angleParams, flexParams, flexedFlexspline, toothPose, waveGenerator } from "../src/mechanism/flexed.ts";
import { gearParams } from "../src/mechanism/gears.ts";
import { lower } from "../src/sdf/geometry.ts";
import { typescriptBackend } from "../src/sdf/typescript.ts";
const design = parseDesign(JSON.parse(readFileSync("designs/baseline.json", "utf8")));
const near = (got, want, by) => assert.ok(Math.abs(got - want) < by, got + " is not " + want);
const flex = typescriptBackend.compile(lower(flexedFlexspline()));
const wave = typescriptBackend.compile(lower(waveGenerator()));
const at = (angle) => ({ ...gearParams(design), ...flexParams(design), ...angleParams(design, angle) });
const pose = toothPose(at(1.0019), 0);
near(pose.xMm, 35.5055, 0.001);
near(pose.yMm, -0.5419, 0.001);
near(pose.normalRad, -0.0640, 0.001);
for (const angle of [0, 0.4, 1.0019, 2.5, 6]) {
  const params = at(angle);
  const [f, w] = [flex.bind(params), wave.bind(params)];
  assert.ok(f(0, 0) > 0 && w(0, 0) < 0);
  for (const k of [0, 1, 17, 40, 71]) {
    const p = toothPose(params, k);
    const along = (u) => [p.xMm + u * Math.cos(p.normalRad), p.yMm + u * Math.sin(p.normalRad)];
    assert.ok(f(...along(0.999)) < 0, "tooth " + k + " is short at " + angle);
    assert.ok(f(...along(1.001)) > 0, "tooth " + k + " is long at " + angle);
    assert.ok(f(...along(-2.6)) < 0 && f(...along(-2.75)) > 0, "wall is wrong at " + angle);
    assert.ok(w(...along(-2.6)) > 0 && w(...along(-2.75)) < 0, "wave generator is wrong at " + angle);
  }
}
EOF
nix develop -c node build/verify-03-7.mjs && nix develop -c bash -c 'npm run typecheck && npm run deps'
```

- [x] Done

### 8. Test the flexed geometry

Tests only. Change the code only if a test finds a real bug in it. Files under `src/mechanism/` can't import `designs/` or `node:fs`, so
write the baseline as a literal there, as `gears.test.ts` does.

- `src/sdf/backend.test.ts`, inside the existing `describe`, one `it` each:
  - `rotate` turns a translated circle counterclockwise, with the angle as a parameter;
  - `ellipse` is 0 on its curve, negative inside and positive outside;
  - `alongEllipse` on a circular path (equal semi-axes, all series values 0) puts copies at equal angles, and `phase` 0.5 turns them back by
    half a pitch;
  - `alongEllipse` points the child's +x outward and its +y counterclockwise.
- `src/mechanism/ellipse.test.ts`: the solved semi-minor axis gives the perimeter back when it is integrated numerically; a circle's
  perimeter gives a circle, whose series values are all 0 to 9 decimals; the angle from `toAngle` is at the right arc length within 0.0001 mm.
- `src/mechanism/flexed.test.ts`:
  - the worked check at the end of `docs/mechanism.md` § Flexed shapes;
  - neighbouring teeth are one pitch, `π * moduleMm`, apart along the curve: the chord between their poses is 3.14 within 0.005;
  - at angle 0, tooth 0 is at (37, 0) and points at 0;
  - after a full turn the shape is the same within 1e-6, and tooth 2 is where tooth 0 was;
  - tooth 0's tip is 1 mm beyond the pitch curve at several angles.

**Verify**
```bash
nix develop -c bash -c 'npx vitest run src/sdf/backend.test.ts src/mechanism/ellipse.test.ts src/mechanism/flexed.test.ts && for n in rotate ellipse alongEllipse; do grep -q "$n(" src/sdf/backend.test.ts || { echo "$n is not tested"; exit 1; }; done && test -f src/mechanism/ellipse.test.ts && test -f src/mechanism/flexed.test.ts && npm run typecheck && npm run deps'
```

- [x] Test rotate, ellipse and alongEllipse in src/sdf/backend.test.ts
  <!-- ralph: family=8-test-the-flexed-geometry free=1 -->
  - Add four `it`s inside the existing per-backend `describe` in src/sdf/backend.test.ts, in the file's style: `backend.compile(lower(...)).bind(...)`, compute expected values in code, `toBeCloseTo(x, 9)` where exact. Add rotate, ellipse, alongEllipse to the ./geometry.ts import.
  - rotate: `rotate(translate(circle(5), 10, 0), param("a"))`, bind a = 0.8: f(10*cos 0.8, 10*sin 0.8) is -5 to 9 decimals (proves counterclockwise) and f(10, 0) > 0.
  - ellipse: `ellipse(5, 3)`: f(5, 0) = 0 and f(0, 3) = 0 to 9 decimals, f(0, 0) < 0, f(10, 0) > 0.
  - alongEllipse, copies at equal angles: child `circle(2)`, path {semiMajorMm 10, semiMinorMm 10, toArc 0, toAngle [0,0,0]}, count 8, phase 0: f = -2 at each of the 8 copy centres (radius 10, angles k*PI/4) and > 0 at radius 10, angle PI/8. With phase 0.5 the copies sit at (k+1/2)*PI/4: f(10*cos(PI/8), 10*sin(PI/8)) = -2 and f(10, 0) > 0.
  - alongEllipse, child frame: same circular path, count 1, phase 0. Child `translate(circle(2), 4, 0)`: f(14, 0) = -2 and f(6, 0) > 0 (+x is outward). Child `translate(circle(2), 0, 4)`: f(10, 4) = -2 and f(10, -4) > 0 (+y is counterclockwise).
  - Tests only; change the code under test only if a test finds a real bug.
  Verify:
  ```bash
  nix develop -c bash -c 'npx vitest run src/sdf/backend.test.ts && for n in rotate ellipse alongEllipse; do grep -q "$n(" src/sdf/backend.test.ts || { echo "$n is not tested"; exit 1; }; done'
  ```
- [x] Test the ellipse helpers in src/mechanism/ellipse.test.ts
  <!-- ralph: family=8-test-the-flexed-geometry free=1 -->
  - Create src/mechanism/ellipse.test.ts (pure; no SDF, no designs/, no node:fs). Import solveSemiMinorMm, arcSeries from "./ellipse.ts". Baseline figures from docs/mechanism.md: A = 37, perimeter 72*Math.PI, solved B about 34.986; the 256-step mean there is accurate to rounding for smooth periodic functions.
  - it 1: B = solveSemiMinorMm(37, 72*Math.PI); the numerically integrated perimeter, 2*PI times the mean of Math.hypot(37*Math.sin(t), B*Math.cos(t)) over at least 4096 equal steps, is 72*Math.PI within 1e-6.
  - it 2: solveSemiMinorMm(5, 10*Math.PI) is 5 to 9 decimals; arcSeries(5, 5) has toArc and all three toAngle values 0 to 9 decimals.
  - it 3: with B and s = arcSeries(37, B), for each arc in [PI/8, PI/4, PI/2, 3*PI/4]: t = arc + s.toAngle[0]*sin(2*arc) + s.toAngle[1]*sin(4*arc) + s.toAngle[2]*sin(6*arc); integrate Math.hypot(37*sin(tau), B*cos(tau)) from 0 to t in 4096 substeps; the length is arc within 0.0001 (docs: the series is good to about 0.00001 mm).
  - Tests only; change ellipse.ts only if a test finds a real bug.
  Verify:
  ```bash
  nix develop -c bash -c 'npx vitest run src/mechanism/ellipse.test.ts'
  ```
- [x] Test the flexed flexspline in src/mechanism/flexed.test.ts
  <!-- ralph: family=8-test-the-flexed-geometry free=1 -->
  - Create src/mechanism/flexed.test.ts; copy the BASELINE literal and parseDesign pattern from src/mechanism/gears.test.ts (no designs/ or node:fs imports). Params = { ...gearParams(baseline), ...flexParams(baseline), ...angleParams(baseline, angle) }. Compile flexedFlexspline() once with typescriptBackend, rebind per angle.
  - it 1, the worked check from docs/mechanism.md § Flexed shapes: at angle 1.0019, toothPose(params, 0) is at (35.5055, -0.5419) pointing -0.0640, each within 0.001.
  - it 2: at angle 0.7 the chord between toothPose(params, 0) and toothPose(params, 1) is Math.PI within 0.005 (pitch = PI * moduleMm).
  - it 3: at angle 0, tooth 0 is at (37, 0) and points at 0, to 9 decimals.
  - it 4: the fields at angle 0 and at 2*PI agree within 1e-6 over ~200 sample points, and at 2*PI tooth 2 is where tooth 0 was at angle 0, within 1e-6 (a full turn moves every tooth back by two, docs § Motion).
  - it 5: at angles 0, 0.5, 1.2, 2.0, 2.9, with pose = toothPose(params, 0) and normal n: f(pose + 0.999*n) < 0 and f(pose + 1.001*n) > 0 (the tip is 1 mm beyond the pitch curve).
  - Tests only; change the code only if a test finds a real bug.
  Verify:
  ```bash
  nix develop -c bash -c 'npx vitest run src/sdf/backend.test.ts src/mechanism/ellipse.test.ts src/mechanism/flexed.test.ts && for n in rotate ellipse alongEllipse; do grep -q "$n(" src/sdf/backend.test.ts || { echo "$n is not tested"; exit 1; }; done && test -f src/mechanism/ellipse.test.ts && test -f src/mechanism/flexed.test.ts && npm run typecheck && npm run deps'
  ```

### 9. Measure the overlap

- Create `src/measure/overlap.ts` with `penetrationMm` and `toothOverlap`, per `docs/mechanism.md` § Overlap. It is pure: no files, no backend of
  its own.
- Create `src/measure/overlap.test.ts` for `penetrationMm` only, with circles written as plain functions: two that overlap by a known depth,
  two that are a known distance apart, and a box holding no outline, which gives `-Infinity`.
- If the numbers in Verify are off, look for a mistake in the formulas. Don't change the box, the step or the limits.
- Don't write the command-line tool. That is task 10.

**Verify**
```bash
mkdir -p build && cat > build/verify-03-9.mjs <<'EOF'
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { penetrationMm, toothOverlap } from "../src/measure/overlap.ts";
import { parseDesign } from "../src/mechanism/design.ts";
import { typescriptBackend } from "../src/sdf/typescript.ts";
const near = (got, want, by) => assert.ok(Math.abs(got - want) < by, got + " is not " + want);
const disc = (cx) => (x, y) => Math.hypot(x - cx, y) - 5;
const box = { x0: -6, x1: 18, y0: -6, y1: 6 };
near(penetrationMm(disc(0), disc(8), box, 0.05), 2, 0.001);
near(penetrationMm(disc(0), disc(12), box, 0.05), -2, 0.001);
assert.equal(penetrationMm(disc(0), disc(8), { x0: 20, x1: 21, y0: 0, y1: 1 }, 0.05), -Infinity);
const overlap = toothOverlap(parseDesign(JSON.parse(readFileSync("designs/baseline.json", "utf8"))), typescriptBackend);
const rad = (deg) => (deg * Math.PI) / 180;
console.log("59 degrees:", overlap(rad(59)), "90 degrees:", overlap(rad(90)));
near(overlap(rad(59)), 0.052, 0.005);
near(overlap(rad(-59)), overlap(rad(59)), 0.002);
near(overlap(rad(90)), -0.414, 0.003);
EOF
nix develop -c node build/verify-03-9.mjs && nix develop -c bash -c 'npx vitest run src/measure/overlap.test.ts && npm run typecheck && npm run deps'
```

- [x] Done

### 10. The overlap table

- Create `tools/overlap.ts`, per `docs/mechanism.md` § Overlap table. Import from `../src/` with the `.ts` extension. It prints the table and nothing else.
- Add `"tools"` to `include` in `tsconfig.json`, so the tool is type-checked.
- In `docs/baseline.md`, replace the whole section `First estimate of overlap` with a section `Overlap`:
  - one sentence saying what is measured, linking to `mechanism.md` § Overlap, and the command that prints the table;
  - the table, pasted exactly as the tool printed it;
  - for each of the old estimate's three rows (0-8° up to about 0.003 mm; 55-63° up to about 0.06 mm at the tooth tips; 90° clear by
    0.41 mm), whether it is confirmed or corrected, with the measured range of angles and the largest value;
  - keep the last sentence, about the overlap being invisible without zooming in.
- Report what the tool prints, even if it contradicts the estimate. Never edit the table by hand.

**Verify**
```bash
nix develop -c bash -c 'npm run typecheck && npx vitest run accept/03 -t "overlap table"' && ! grep -Eq "Unverified|First estimate" docs/baseline.md && grep -Eiq "confirmed|corrected" docs/baseline.md
```

- [x] Done

### 11. The strain wave demo

- Create `src/demos/strain-wave.ts` with `createStrainWave`, per `docs/interfaces.md` § Demos. `a` is the flexed flexspline, `b` the circular spline,
  and `backdrop` the wave generator. Compile each shape once. Only `bind` runs when the angle changes.
- Import the design as `src/demos/gears.ts` does.
- In `src/demos/registry.ts`, add `{ name: "Strain wave", createShape: createStrainWave }` after Gears.
- Don't change `src/app/`. The demo opens at angle 0 with no scrubber until task 12.
- If `accept/03-strain-wave.test.ts` has a real bug, fix it without weakening any check.

**Verify**
```bash
nix develop -c bash -c 'npm run typecheck && npm test && npm run deps && npx vitest run accept/01 accept/02 && npx vitest run accept/03 -t "full turn"'
```

- [x] Done

### 12. Scrubber and tooth view, and accept

- Create `src/app/scrub-panel.tsx` and `src/app/tooth-panel.tsx`, per `docs/interfaces.md` § App. The tooth panel is written like
  `src/app/viewport-panel.tsx`, with `motion.tooth` as its anchor.
- In `src/app/shell.tsx`, change only `demoWorkspace`: it also provides `motion`, and renders the markup in § Shell markup. The shell never
  asks which demo is open.
- In `index.html`, add the styles for `.demo`, `.views`, `.views canvas`, `.scrub`, its input and its output, from the end of § Shell markup.
- If `accept/03-strain-wave.test.ts` has a real bug, fix it without weakening any check.
- Run `tools/check` and fix what it reports. For an unused export, remove the `export` keyword, or the code if nothing uses it.
- Compare `docs/mechanism.md` and `docs/interfaces.md` with the code of this milestone, and correct the docs where they differ.
- No other features.

**Verify**
```bash
tools/check
```

- [ ] Done
