# Record: vibes/03-scrub-the-mechanism.md

## Task: 1-acceptance-test

### Attempt 1: 1. Acceptance test (2026-12-28T04:29)
<!-- worker: add Facts / Dead ends / Next bullets below -->

Facts:
- Wrote `accept/03-strain-wave.test.ts` (port 4183, viewport 1648x300, colors + backdrop 217,217,217, all 6 tests `{ timeout: 30_000 }`).
- Verify passes: 6 failed, log has all four required strings ("no Strain wave demo", "src/demos/strain-wave.ts", "tools/overlap.ts", "6 failed").
- `tsconfig.json` has `noUnusedLocals`, so the test only declares the colors it uses (no `b`).
- Test 2 shapes `createStrainWave()` as `{ motion: { angleRad: {value,set}, tooth: {value: [xMm,yMm]} }, fields: { a: Field } }` via `vite.ssrLoadModule` + `as unknown as`, copied from the 02 test pattern; the demo task should return that shape.
- Existing overlap table in `docs/baseline.md` (lines 51-59) is prose-style ("about 55-63°", "0.41 mm clear") and does NOT contain the tool output format ("| 59° | ... |", "none, 0.41 clear"); the tool task must regenerate the table to exact format so `toContain(out.trim())` can pass.

Dead ends:
- None. First run of verify passed; only fix needed was `execFileSync` from `node:child_process` (not `node:fs`).

Next:
- Done; next section is "2. Paint a backdrop".

Result: done; log: .ralph/logs/vibes-03-scrub-the-mechanism-md--1-acceptance-test--worker-1798432176117.log

### Done: 1. Acceptance test

## Task: 2-paint-a-backdrop

### Attempt 1: 2. Paint a backdrop (2026-12-28T04:35) — done
- Facts: `paint(target, view, fields: Fields)` now in `src/render/paint.ts`; `Fields { a; b; backdrop? }`, `colors.backdrop = [217,217,217]`, backdrop evaluated only where neither `a` nor `b` is. `Shape.fields` is `ReadonlySignal<Fields>` (`src/app/demo.ts`); `viewport.ts` rAF callback passes `shape.fields.value` whole; `gears.ts` uses `signal<Fields>`. `circles.ts`'s `computed` fits `Fields` structurally, untouched.
- Dead ends: nothing; first test run masked an npm-test failure via a `| tail` pipe — re-ran with `set -o pipefail` (my own new test had swapped overlap/b expectations at (1,0)/(1,1); fixed).
- Next: task 3 (viewport that follows a point).

Result: done; log: .ralph/logs/vibes-03-scrub-the-mechanism-md--2-paint-a-backdrop--worker-1798432513066.log

### Done: 2. Paint a backdrop

## Task: 3-a-viewport-that-can-follow-a-point

### Attempt 1: 3. A viewport that can follow a point (2026-12-28T04:37)
<!-- worker: add Facts / Dead ends / Next bullets below -->

- Facts: verify passes clean — typecheck, 71 unit tests, depcruise (35 modules), accept/01 + accept/02 (13 tests), both greps. `docs/interfaces.md` § App line 403 is the authoritative `mountViewport` signature; § Demos lines 304-312 for `Motion` (`angleRad: Signal<number>`, `tooth: ReadonlySignal<Point>`).
- Facts: implementation — `Point` exported from `src/render/view.ts` and is `toWorld`'s return type; `shown = computed` spreads `view.value` and adds `anchor.value.xMm/.yMm` to the centre; paint effect tracks `shown.value`, frame and `onPointerDown` use `shown.value`; `reduceView` still works on the relative `view`. `viewportPanel` passes `initialView` (state.ts) and module constant `noAnchor = signal<Point>({xMm:0,yMm:0})`, canvas has `aria-label="Viewport"`.
- Dead ends: none; no leftover partial work (only the record file was modified before).
- Next: task 4 (inner wall in `designs/baseline.json`).

Result: done; log: .ralph/logs/vibes-03-scrub-the-mechanism-md--3-a-viewport-that-can-follow-a-point--worker-1798432674785.log

### Done: 3. A viewport that can follow a point

## Task: 4-the-inner-wall-in-the-design-file

### Attempt 1: 4. The inner wall in the design file (2026-12-28T04:40)
- Facts: `designs/baseline.json` now carries `flexspline.pitchToInnerWallMm: 2.675`; `parseDesign` parses it via `parseGear`'s `extra` list, so the missing/invalid message is the generic `<gear>.<field> must be a positive number`. The two new checks run after both `checkBaseCircle` calls, in table order: depth `(pitch - root) / 2`, then circ pitch in `(flexPitch, 1.5 * flexPitch)`. The `other` design in `gears.test.ts` (flex 60 teeth, root 57 → depth 1.5) stays valid with the inherited 2.675.
- Dead ends: none; done in one pass.
- Next: none; verify-03-4, typecheck, 73 unit tests, depcruise and accept/02 all pass.

Result: done; log: .ralph/logs/vibes-03-scrub-the-mechanism-md--4-the-inner-wall-in-the-design-file--worker-1798432814065.log

### Done: 4. The inner wall in the design file

## Task: 5-ellipse-helpers

### Attempt 1: 5. Ellipse helpers (2026-12-28T04:42)
<!-- worker: add Facts / Dead ends / Next bullets below -->
- Facts: created `src/mechanism/ellipse.ts` exactly per docs/mechanism.md § Ellipse helpers (mean over 256 angles, 60 bisections, 6-term forward series, 3-term toAngle). Verify script (build/verify-03-5.mjs) passes; typecheck and depcruise clean (36 modules, 93 deps). Node in the nix shell runs TS directly, so the .ts import in the .mjs verify works.
- Dead ends: none.
- Next: task 6 (geometry nodes in src/sdf/geometry.ts) and task 8 (tests).

Result: done; log: .ralph/logs/vibes-03-scrub-the-mechanism-md--5-ellipse-helpers--worker-1798432956266.log

### Done: 5. Ellipse helpers

## Task: 6-geometry-nodes-rotate-ellipse-along-an-ellipse

### Attempt 1: 6. Geometry nodes: rotate, ellipse, along an ellipse (2026-12-28T04:43)

- Facts:
  - Added `rotate`, `ellipse`, `alongEllipse` to `NodeFields`, exported constructors, and the `nodes` table in `src/sdf/geometry.ts`; formulas copied term by term from `docs/interfaces.md` § Geometry AST. `EllipsePath` added as a non-exported interface (no other file imports it yet).
  - Only existing scalar ops were needed (add/sub/mul/div/min/max/atan2/sqrt/floor/sin/cos) — no changes to `scalar.ts`.
  - `tsc` does not complain about a non-exported interface in an exported function signature because tsconfig has `noEmit` and no `declaration`.
  - The `nodes` table stays exhaustively per-kind; `lowerNode`'s one allowed cast still compiles.
- Dead ends:
  - First `alongEllipse` attempt failed the flat-ellipse checks (`onFlat(7,0)` gave 1, not -1): I set `dx, dy = x − b·cos(t), y − a·sin(t)` (the normal's components) instead of `x − a·cos(t), y − b·sin(t)` (the curve point). Round paths (a == b) hide the difference; only a ≠ b exposes it.
- Next:
  - Done: verify passed (node script, typecheck, 73 tests, deps all rc 0) and line 207 is ticked.

Result: done; log: .ralph/logs/vibes-03-scrub-the-mechanism-md--6-geometry-nodes-rotate-ellipse-along-an-ellipse--worker-1798433028865.log

### Done: 6. Geometry nodes: rotate, ellipse, along an ellipse

## Task: 7-the-flexed-shapes

### Attempt 1: 7. The flexed shapes (2026-12-28T04:50)
- Facts:
  - Created `src/mechanism/flexed.ts` exactly per docs/mechanism.md § Flexed shapes: `p(name)` = `param("flex."+name)`, `f(name)` = `param("flexspline."+name)`; tooth/body/inside/teeth built once at module level, composed by the two exported node functions.
  - `flexParams`: A = circ pitch radius (37), B = solveSemiMinorMm(A, π·flex teeth·module), toArc/toAngle1-3 from arcSeries, toothShiftMm = -36, root axes = A/B - (36 - rootDiameter/2), wall axes = A/B - pitchToInnerWallMm. `angleParams`: waveAngleRad = angle, phase = A·angle/(π·flex module). All keys carry the `flex.` prefix; `gears.ts` untouched.
  - `toothPose`: arc = 2π(index - phase)/teeth, t = arc + Σ toAngle·sin(2j·arc), point (A cos t, B sin t) rotated by waveAngleRad, normalRad = atan2(A sin t, B cos t) + waveAngleRad (unwrapped). Hand-checked the formula against the doc's worked value (35.5055, -0.5419, -0.0640) before running.
  - `ToothPose` interface kept module-private (doc's signature block omits `export`); no checker complains.
- Dead ends: none; first attempt passed the full Verify (node script rc 0, typecheck rc 0, depcruise 0 violations) on the first run.
- Next: nothing; box ticked. Task 8 (tests) can build on `toothPose` and the two compiled fields as the Verify script does (params = gearParams + flexParams + angleParams merged).

Result: done; log: .ralph/logs/vibes-03-scrub-the-mechanism-md--7-the-flexed-shapes--worker-1798433416203.log

### Done: 7. The flexed shapes

## Task: 8-test-the-flexed-geometry

### Attempt 1: 8. Test the flexed geometry (2026-12-28T04:54)
<!-- worker: add Facts / Dead ends / Next bullets below -->

Result: no progress; stopped after 180s without using a tool; log: .ralph/logs/vibes-03-scrub-the-mechanism-md--8-test-the-flexed-geometry--worker-1798433699936.log

### Replan (free-planner): split: Test rotate, ellipse and alongEllipse in src/sdf/backend.test.ts | Test the ellipse helpers in src/mechanism/ellipse.test.ts | Test the flexed flexspline in src/mechanism/flexed.test.ts
Why: Attempt 1 stalled 180s without using a tool. The task spans three test files with ~10 tests, each needing settled numbers, an integration scheme, the docs' worked check and the gearParams/flexParams/angleParams merge — about 3x the recommended one-artifact size for the 27B worker, with real open decisions (angles, tolerances, integration steps). Splitting one-file-per-task with every expected value settled removes the design load; the task text and Verify are otherwise sound.

### Attempt 1: Test rotate, ellipse and alongEllipse in src/sdf/backend.test.ts (2026-12-28T05:10)
<!-- worker: add Facts / Dead ends / Next bullets below -->

Result: done. Added the four `it`s (rotate counterclockwise, ellipse signed distance, alongEllipse copies at equal angles with phase 0 and 0.5, alongEllipse child frame) inside the per-backend `describe` in src/sdf/backend.test.ts; imports rotate, ellipse, alongEllipse. 16/16 tests pass under `nix develop -c 'npx vitest run src/sdf/backend.test.ts'`; `npm run typecheck` clean. No code changes needed.
- Facts: `EllipsePath.toAngle` is `readonly [Value, Value, Value]`, so the test literal needs `as const` (or an explicit tuple type) or tsc rejects the plain array.
- Next: remaining checkboxes in section 8 (src/mechanism/ellipse.test.ts, src/mechanism/flexed.test.ts) are separate tasks.

Result: done; log: .ralph/logs/vibes-03-scrub-the-mechanism-md--8-test-the-flexed-geometry--worker-1798434640719.log

### Done: Test rotate, ellipse and alongEllipse in src/sdf/backend.test.ts

### Attempt 1: Test the ellipse helpers in src/mechanism/ellipse.test.ts (2026-12-28T05:12)
<!-- worker: add Facts / Dead ends / Next bullets below -->

Result: done. Created src/mechanism/ellipse.test.ts (3 `it`s, pure, no SDF/designs/node:fs): perimeter integral with 4096 rect steps matches 72π to 9 decimals; circle round-trip (B = 5, all series values 0) to 9 decimals; toAngle back-mapping at arcs π/8, π/4, π/2, 3π/4 within 0.0001 mm via trapezoid integration. 3/3 pass; tsc clean. No code changes.
- Facts: docs say `arc` is scaled so the whole curve is 2π, so the raw mm length equals `arc * perimeter/(2π)` (= arc*36 for the baseline); comparing it to bare `arc` fails by a factor of 36.
- Next: remaining checkbox in section 8: src/mechanism/flexed.test.ts (separate task).

Result: done; log: .ralph/logs/vibes-03-scrub-the-mechanism-md--8-test-the-flexed-geometry--worker-1798434775272.log

### Done: Test the ellipse helpers in src/mechanism/ellipse.test.ts

### Attempt 1: Test the flexed flexspline in src/mechanism/flexed.test.ts (2026-12-28T05:15)
<!-- worker: add Facts / Dead ends / Next bullets below -->

Result: done. Created src/mechanism/flexed.test.ts (5 `it`s; copied the BASELINE literal from gears.test.ts; compiled flexedFlexspline() once with typescriptBackend, bound per angle): worked check at 1.0019 within 0.001, neighbouring-tooth chord π toBeCloseTo(2) (= 0.005), tooth 0 at (37, 0) pointing 0 to 9 decimals, full-turn identity over 200 samples with tooth 2 ≡ tooth 0 (normalRad compared mod 2π, since it is not wrapped), tip 1 mm beyond the pitch curve at angles 0/0.5/1.2/2/2.9. Full Verify passes: 24/24 tests, tsc clean, depcruise clean. No code changes needed.
- Facts: `toothPose`'s `normalRad` ends in `+ waveAngleRad` and is not wrapped — after a full turn it differs by 2π, so compare mod 2π. `toBeCloseTo(x, 2)` is the 0.005 tolerance. Tip = outerRadiusMm (37) − toothShiftMm (36) = 1 mm beyond the pitch-curve pose, so f at 0.999·n < 0 and at 1.001·n > 0.
- Next: section 8 is complete; nothing further for this family.

Result: done; log: .ralph/logs/vibes-03-scrub-the-mechanism-md--8-test-the-flexed-geometry--worker-1798434925075.log

### Done: Test the flexed flexspline in src/mechanism/flexed.test.ts

## Task: 9-measure-the-overlap

### Attempt 1: 9. Measure the overlap (2026-12-28T05:18)
- Facts: `src/measure/overlap.ts` + `overlap.test.ts` written per docs/mechanism.md § Overlap. Param merge for the flexspline program is `{ ...gearParams(design), ...flexParams(design), ...angleParams(design, waveAngle) }` (same as flexed.test.ts); `toothPose` needs `flexspline.teeth` from gearParams. Circular spline is compiled and bound once (gearParams). `lower` lives in `src/sdf/geometry.ts`.
- Facts (final): verify passes end-to-end. 59° → 0.0557, 90° → -0.4140 (tolerances 0.005/0.003). vitest 3/3, typecheck, depcruise all clean.
- Dead ends: first run died on a syntax slip in `overlap.ts` (`if (of(mx,my) < 0) === inside {` — missing outer parens around the comparison); fixed in place, no design change. Nesting the whole verify heredoc inside bgrun's quotes broke bash parsing; writing `build/verify-03-9.mjs` with the write tool and running the two nix commands separately is cleaner.
- Next: nothing — box ticked. Task 10 (`tools/overlap.ts`) consumes `toothOverlap` and `penetrationMm` from `src/measure/overlap.ts`; note `tsconfig.json` `include` currently covers only `src`, so the tool needs "tools" added per its own task.

Result: done; log: .ralph/logs/vibes-03-scrub-the-mechanism-md--9-measure-the-overlap--worker-1798435117621.log

### Done: 9. Measure the overlap

## Task: 10-the-overlap-table

### Attempt 1: 10. The overlap table (2026-12-28T05:22)
<!-- worker: add Facts / Dead ends / Next bullets below -->

Facts:
- Backend export is `typescriptBackend` from `src/sdf/typescript.ts` (files import it that way; the `n` name seen in other projects' records is a different codebase).
- `node tools/overlap.ts` runs directly under nix develop (nodejs_24, native type stripping); full 0-90° table takes ~5 s.
- Measured table: overlap at 1-7° (max 0.003) and 54-62° (max 0.058 at 60°); 90° clear by 0.41. Old estimate's 55-63° range was off by one degree.
Dead ends:
- None.
Next:
- None for this task; verify command passes (typecheck, overlap-table test, grep checks).

Result: done; log: .ralph/logs/vibes-03-scrub-the-mechanism-md--10-the-overlap-table--worker-1798435333324.log

### Done: 10. The overlap table

## Task: 11-the-strain-wave-demo

### Attempt 1: 11. The strain wave demo (2026-12-28T05:25)
<!-- worker: add Facts / Dead ends / Next bullets below -->
Facts:
- `src/demos/strain-wave.ts` created per docs/interfaces.md § Demos: compiles `flexedFlexspline` and `waveGenerator` once, binds `circularSpline` once with `gearParams`; `angleRad = signal(0)`; `params` computed merges `{...gearParams(design), ...flexParams(design)}` with `angleParams(design, angleRad.value)`; `fields` computed rebinds only `a` and `backdrop`; `tooth = computed(() => toothPose(params.value, 0))`; `grab` returns null.
- `Point` (src/render/view.ts) is `{xMm, yMm}`, so `tooth` is a `computed(() => toothPose(params.value, 0))` object. The "full turn" test in accept/03 array-destructured `motion.tooth.value` (`const [x0, y0] = ...`) — a real test bug; fixed it to `{ xMm: x0, yMm: y0 }` destructuring, checks unchanged.
- Registry entry `{ name: "Strain wave", createShape: createStrainWave }` added after Gears.
- @preact/signals is 2.12.0 with @preact/signals-core 1.15.0: `Signal` has NO `set()`/`update()` methods (grep'd the dist); writes are `sig.value = x`. The "full turn" test's `motion.angleRad.set(...)` was a second real test bug; changed to `motion.angleRad.value = ...`. All numeric checks unchanged.
- Debug script for vite.ssrLoadModule: must live in the repo dir (relative resolution), e.g. `.ralph/dbg.mjs`, run `nix develop -c node .ralph/dbg.mjs`.
- Third real bug in the "full turn" test: it called `fields.a(x, y)` on the signal instead of `fields.value.a(x, y)`; fixed the local type and call. All numeric checks unchanged.
- Verify passes rc=0 (typecheck, 13 unit tests, depcruise, accept/01+02 = 13 tests, accept/03 "full turn" 1 passed / 5 skipped). Log: .ralph/logs/verify11c.log. The 5 skipped accept/03 tests are UI tests needing the task-12 scrubber.
- Debug script for vite.ssrLoadModule: must live in the repo dir (relative resolution), e.g. `.ralph/dbg.mjs`, run `nix develop -c node .ralph/dbg.mjs`.
Next:
- Task 12 (scrubber/tooth panels in src/app/) is what makes the remaining 5 accept/03 tests pass.
Result: done.

Result: done; log: .ralph/logs/vibes-03-scrub-the-mechanism-md--11-the-strain-wave-demo--worker-1798435522942.log

### Done: 11. The strain wave demo

## Task: 12-scrubber-and-tooth-view-and-accept

### Attempt 1: 12. Scrubber and tooth view, and accept (2026-12-28T05:31)
<!-- worker: add Facts / Dead ends / Next bullets below -->

- Facts: `src/demos/strain-wave.ts` already exposes `motion: { angleRad, tooth }` (milestone 11); `Motion` type is in `src/app/demo.ts` (`angleRad: Signal<number>`, `tooth: ReadonlySignal<Point>`). `mountViewport(canvas, shape, start, anchor)` in `src/app/viewport.ts` takes a `View` start (`{centerXMm, centerYMm, pxPerMm}`) and the anchor signal.
- Facts: created `src/app/tooth-panel.tsx` (needs ["shape","motion"], start 100 px/mm, anchor `motion.tooth`) and `src/app/scrub-panel.tsx` (needs ["motion"], range input min 0 max 360 step 0.1, `<output>` with toFixed(1)). Shell `demoWorkspace` now provides `shape` and `motion` and renders `.demo > .views (viewport + tooth?) + scrub?`. Added `.demo/.views/.views canvas/.scrub` styles to `index.html`; `.views canvas { flex: 1 1 0 }` overrides the global `canvas { width: 100% }` for the two-canvas row.
- Facts: @preact/signals re-renders a preact component when a signal it read in render changes (so scrubPanel re-renders on onInput) — consistent with circles demo relying on it.
- Facts: acceptance test 03 opens on Design Selection, clicks "Strain wave", expects `canvas[aria-label="Tooth"]`, slider `Wave generator angle`, and that switching to Gears removes slider and leaves 1 canvas (gears has no `motion`).
- Dead ends: preact exports NO `Event` type from the `"preact"` root (`JSX.Event` / `JSX.InternalInputEvent` don't exist either). Fix: write the `onInput` handler inline in the JSX so the parameter type is inferred.
- Facts: global `canvas { width: 100% }` in index.html is overridden by `.views canvas { flex: 1 1 0 }` (flex-basis wins over width for main-axis sizing), so the two canvases share the row equally.
- Dead ends: first full `tools/check` run since the tool landed failed knip on `toothOverlap` (src/measure/overlap.ts) — it IS used, but only by `tools/overlap.ts`, which was not a knip entry (milestones 9–11 verified with partial checks, never full knip). Fixed by adding `"tools/**/*.ts"` to `knip.json` entries; no code deleted, no check weakened.
- Facts: docs compare: interfaces.md § Demos/§ App/§ Shell markup all match the final code; mechanism.md has no app-side claims. No doc edits needed. Full verify: CHECK PASS, accept 4 files / 19 tests passed.

Result: done; log: .ralph/logs/vibes-03-scrub-the-mechanism-md--12-scrubber-and-tooth-view-and-accept--worker-1798435889452.log

### Done: 12. Scrubber and tooth view, and accept
