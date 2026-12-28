# Record: vibes/02-see-the-baseline-gears.md

## Task: 1-extract-freecad-s-outline-points

### Attempt 1: 1. Extract FreeCAD's outline points (2026-12-27T22:27)
<!-- worker: add Facts / Dead ends / Next bullets below -->

- Facts: FCStd found at `/mnt/f/Dropbox/StrainWave/Printums/Attempt.FCStd` (path from docs/baseline.md § Tooth outlines). Wrote `tools/extract-outlines.py` per spec (zipfile + temp `.brp` + `Part.Shape().read` + empty Placement, z0 filter, `discretize(Number=9)`, radius band `inner-0.01..outer+0.01`, compact JSON + newline, `main()` called unconditionally since freecadcmd doesn't set `__name__`). `tools/extract-fcstd.py` is a different pre-existing tool (spreadsheet/gear scalars); left untouched.
- Facts (attempt 2, done): Verify passes (rc=0). `designs/attempt.outlines.json` written: flexspline 3897 pts (rmin 34.7479, rmax 37.0, 72 sectors, tooth centred on +x), circularSpline 2664 pts (rmin 36.3955, rmax 38.25, 74 sectors). FreeCAD 1.1.4 API: `Base.Vector` attrs are lowercase `.x/.y/.z` (uppercase removed in 1.0); `shape.Vertexes` are `Part.Vertex` — use `v.Point.z`; `round` is a builtin (not in `math`); first `nix shell --inputs-from . nixpkgs#freecad` run downloads ~200 paths (takes ~10 min, then cached).
- Dead ends: literal spec rule `z0 = min vertex Z` fails for the flexspline: its solid is one piece with an axle foot, so min Z = -35 (axle bottom), where only the r=36.1 axle circle lies in the band → 9 points, Verify fails. The teeth actually sit at z=0 (433 in-band edges) and z=5 (288). circularSpline has no foot (z 0..5, both faces identical), so min Z=0 works there.
- Deviation (intentional, recorded per task rule): `tools/extract-outlines.py` picks the outline plane as the distinct vertex z-plane holding the most in-band edges (tie → smallest z). Gives z=0 for the flexspline, z=0 for the circularSpline (unchanged). No points moved/rotated/invented; script comments note the axle foot.
- Next: nothing — task complete; line 53 ticked, Verify exits 0.

Result: done; log: .ralph/logs/vibes-02-see-the-baseline-gears-md--1-extract-freecad-s-outline-points--worker-1798410476620.log

### Done: 1. Extract FreeCAD's outline points

## Task: 2-acceptance-test

### Attempt 1: 2. Acceptance test (2026-12-27T22:37)
- Facts: `accept/02-baseline-gears.test.ts` created on port 4182; shape loaded via `vite.ssrLoadModule("/src/demos/gears.ts")` cast to `{ createGears(): { fields: { value: { a, b } } } }` (ssrLoadModule returns `Record<string, unknown>`). `Field` type comes from `src/sdf/backend.ts`. `beforeEach` only opens the page and waits for `main`; `openDemo` throws `no <name> demo`. Verify exits 0: typecheck ok, log has "no Gears demo" (x2, tests 3–4), "src/demos/gears.ts" (x2, tests 1–2), "4 failed (4)".
- Dead ends: none.
- Next: nothing; box ticked on line 84 of vibes/02.

Result: done; log: .ralph/logs/vibes-02-see-the-baseline-gears-md--2-acceptance-test--worker-1798411042404.log

### Done: 2. Acceptance test

## Task: 3-new-scalar-operations

### Attempt 1: 3. New scalar operations (2026-12-27T22:42)

- Facts:
  - Added `div`, `min`, `max`, `atan2`, `floor`, `sin`, `cos` to `OpFields`, `GraphBuilder`, `createGraphBuilder` in `src/sdf/scalar.ts` (doc order: div/min/max/atan2 after mul; floor/sin/cos after sqrt) and one `"point"`-scope entry each in the `ops` table in `src/sdf/typescript.ts` (`atan2` → `Math.atan2(v<a>, v<b>)`, `a` is y).
  - Builder `atan2(y, x)` maps to `a: y, b: x` per docs; all ops go through the existing `addOp` dedup map, so no extra logic needed.
  - Full Verify passes: `tsc -p .` clean, `vitest run src/` 43/43, node one-liner all asserts OK.
- Dead ends:
  - none (no prior partial work; only the record file itself was dirty).
- Next:
  - Task 4: add `union`, `intersection`, `subtract`, `polarRepeat`, `involuteTooth` to `src/sdf/geometry.ts` per docs § Geometry AST.

Result: done; log: .ralph/logs/vibes-02-see-the-baseline-gears-md--3-new-scalar-operations--worker-1798411336992.log

### Done: 3. New scalar operations

## Task: 4-new-geometry-nodes

### Attempt 1: 4. New geometry nodes (2026-12-27T22:43)
<!-- worker: add Facts / Dead ends / Next bullets below -->
- Facts: formulas from docs/interfaces.md § Geometry AST (lines ~100-114) match `GraphBuilder` ops already in `src/sdf/scalar.ts` (min/max/floor/atan2/sqrt suffice; no new scalar ops needed). `2π` is `g.constant(2 * Math.PI)`. Added 5 entries to `NodeFields`, 5 constructors, 5 `nodes` table entries in `src/sdf/geometry.ts`; did not touch `circle`/`translate`/`lowerNode`.
- Dead ends: none. First try passed.
- Next: task 5 (tests) — run `nix develop -c bash -c 'npm run typecheck && npm test'` plus the Verify node script above; both exit 0.

Result: done; log: .ralph/logs/vibes-02-see-the-baseline-gears-md--4-new-geometry-nodes--worker-1798411415392.log

### Done: 4. New geometry nodes

## Task: 5-test-the-geometry-nodes

### Attempt 1: 5. Test the geometry nodes (2026-12-27T22:45)
<!-- worker: add Facts / Dead ends / Next bullets below -->
- Facts: geometry.ts was correct as-is; no changes needed. The involuteTooth formula `rb*(|ang|-h) - rb*atan2(t,rb) + t` gives exactly `d` (to ~2e-15) at the test points `(rb*cos(phi)-s*sin(phi), rb*sin(phi)+s*cos(phi)`, phi=h-u, s=rb*u+d; verified numerically before writing. Overlapping-circle test circles: `circle(5)` at origin + `translate(circle(5), 6, 0)`; points (3,0) inside both, (0,0)/(12,0) inside one, (20,0) outside.
- Dead ends: my first expected-value set for the circle booleans was wrong (confused raw distance with SDF, i.e. |p|-r). Correct values for `circle(5)` + `translate(circle(5), 6, 0)`: (3,0) both −2/−2; (0,0) −5/1; (12,0) 7/1; (20,0) 15/9 → union −2,−5,1,9; intersection −2,1,7,15; subtract 2,−1,7,15.
- Facts (more): tests added to the existing per-backend `describe` in `src/sdf/backend.test.ts` (12 tests pass); all use `toBeCloseTo(v, 9)`; involute used rb=10, h=0.7; polarRepeat param test binds n=3 and n=4 from one program and checks 120°/90° symmetries plus a 50° point where the two counts differ.
- Next: done; Verify passed (VERIFY5-OK, rc=0); line 168 ticked.

Result: done; log: .ralph/logs/vibes-02-see-the-baseline-gears-md--5-test-the-geometry-nodes--worker-1798411533545.log

### Done: 5. Test the geometry nodes

## Task: 6-the-design-file-and-its-parser

### Attempt 1: 6. The design file and its parser (2026-12-27T22:52)
- Facts:
  - Created `designs/baseline.json` (values straight from `docs/interfaces.md` § Design files) and `src/mechanism/design.ts` with `Gear`, `Design`, `parseDesign` + private `isRecord` type guard; verify command exits 0.
  - `parseDesign` builds results from explicit per-field object literals; the base-circle check compares diameters to `teeth * moduleMm * cos(a)` (no /2).
  - Check order: object -> version -> gear-object (flexspline then circularSpline) -> field positive-number (declaration order) -> teeth whole >=3 -> tip/root/outside ordering -> base circle (flexspline then circularSpline).
- Dead ends:
  - Returning `{ ...flexspline }` from a `BaseGear & Record<string, number>` fails tsc (spread loses the named `outsideDiameterMm` property); explicit literals fix it.
- Next: task 7 (test the parser).

Result: done; log: .ralph/logs/vibes-02-see-the-baseline-gears-md--6-the-design-file-and-its-parser--worker-1798411926182.log

### Done: 6. The design file and its parser

## Task: 7-test-the-parser

### Attempt 1: 7. Test the parser (2026-12-27T22:54)
- Facts:
  - Created `src/mechanism/design.test.ts` (11 tests): valid design drops `version`, unknown fields dropped, every error-table row from docs/interfaces.md § Design files with exact messages; positive-number row tried 0, -1, NaN, string, missing field.
  - Valid design written as a literal in the test (no `designs/` or `node:fs` import), mirroring `designs/baseline.json`.
  - `src/mechanism/design.ts` needed no changes — no real bug found. Verify exits 0 (vitest 11 passed, tsc, depcruise clean).
- Dead ends:
  - none
- Next:
  - ticked line 214 `- [x]`; nothing left in this task

Result: done; log: .ralph/logs/vibes-02-see-the-baseline-gears-md--7-test-the-parser--worker-1798412076820.log

### Done: 7. Test the parser

## Task: 8-the-two-gears

### Attempt 1: 8. The two gears (2026-12-27T22:56)
<!-- worker: add Facts / Dead ends / Next bullets below -->

Result: unfinished; stopped after 180s without using a tool; log: .ralph/logs/vibes-02-see-the-baseline-gears-md--8-the-two-gears--worker-1798412172603.log

### Attempt 2: 8. The two gears (2026-12-27T23:13)
<!-- worker: add Facts / Dead ends / Next bullets below -->
- Facts: `src/mechanism/gears.ts` exists (untracked, written by an earlier unrecorded run) and matches `docs/interfaces.md` § Gears exactly: private `toothedDisc(gear)` = `intersection(circle(outerRadiusMm), union(circle(innerRadiusMm), polarRepeat(involuteTooth(baseRadiusMm, baseHalfAngleRad), teeth)))`, all sizes `param(…)`, no literals; `gearParams` per the table. Typecheck + depcruise pass.
- Facts: the SDF matches FreeCAD's real tooth profile. circularSpline: worst |field| over its 2664 outline points = 0.00449 mm (≤ 0.005, the documented worst chord, at a tip chord (12.125, 34.317)). flexspline: worst over the 288 tooth-profile edges (2592 pts: tip arcs, flanks, root chords) = 0.00214 mm at (33.140, −10.449), angle −17.5° (a root chord). Tooth phase is correct: teeth centred on +x in both.
- Facts: the flexspline outline also contains 145 extra edges, all arcs at exactly r=37.000, together covering the full 360° — a complete circle at the tip radius. 504 of its points lie in gap regions (beyond the 0.62° tip corners, between teeth). Our correct solid toothed disc is +1.11288 mm from them at worst, at the gap centres, angles 2.5°+5k° (e.g. (−22.524, −29.354) at 232.5°). Exactly those 504 points fail the 0.005 assert; every other point in both outlines passes.
- Facts: this circle is a seam wire of the FreeCAD solid, not the tooth outline: task 1's record says the flexspline's z=0 plane holds 433 in-band edges (288 profile + 145 circle) while z=5 holds a clean 288; the extraction kept the z=0 plane (most in-band edges). The FCStd at `/mnt/f/Dropbox/StrainWave/Printums/Attempt.FCStd` is accessible, but `nix shell … freecadcmd` currently fails in this environment ("unable to execute … No such file or directory", even `nix shell nixpkgs#hello -c 'echo hi'`), so the solid could not be re-inspected directly.
- Dead ends: no spec-conforming SDF passes Verify: `flexspline()` must be the solid toothed disc per interfaces.md ("The flexspline is solid for now"), and no solid disc can be within 0.005 mm of points that lie 1.11 mm outside the toothed wire. Only a non-simple annulus `subtract(circle(37), toothedDisc)` (boundary = full tip circle + tooth wire) fits the data, which contradicts the spec. Regenerating the outline from the z=5 plane (or dropping the r=37 seam wire) is forbidden by this task ("Don't change the outline points").
- Next: fix the data, then re-run: regenerate `designs/attempt.outlines.json` from the 288-edge z=5 profile of `InvoluteGear.Shape.brp` (e.g. prefer the plane whose in-band edges form the toothed wire, or drop in-band edges that are arcs of a full circle at the tip radius), then re-run task 8's Verify as-is — the committed `src/mechanism/gears.ts` should then pass both gears (expected worsts ≈ 0.00214 / 0.00449 mm).

Result: blocked; outline data (task 1 artifact) contains a 145-edge r=37 seam circle that no spec-conforming SDF can match (worst 1.11288 mm at gap centres 2.5°+5k°); line 245 marked `[!] BLOCKED`.

Result: blocked; src/mechanism/gears.ts is done and matches docs/interfaces.md § Gears; circularSpline passes (worst 0.00449 mm) and all 2592 flexspline tooth-profile points pass (worst 0.00214 mm), but the committed designs/attempt.outlines.json also contains 145 extra edges forming a full circle at the tip radius r=37 (a seam wire in the FreeCAD solid's z=0 plane, kept by the task-1 extraction). 504 of those points sit in gap regions where no solid toothed disc can come within 0.005 mm; worst distance is 1.11288 mm at the gap centres, angles 2.5°+5k° (e.g. (−22.524, −29.354) at 232.5°). Needs the outline regenerated from the clean 288-edge z=5 profile (or the seam wire dropped) before Verify can pass.; log: .ralph/logs/vibes-02-see-the-baseline-gears-md--8-the-two-gears--worker-1798413229514.log

### Replan (free-planner): split: Drop the r=37 seam circle from the flexspline outline data | 8. The two gears
Why: Task 8's code is done and right (gears.ts matches docs/interfaces.md § Gears; SDF matches FreeCAD's tooth profile, worst 0.00214/0.00449 mm). What fails is the committed task-1 artifact: designs/attempt.outlines.json's flexspline set contains the clean 288-edge tooth wire (2592 points) plus a 145-edge seam wire, a full circle at r=37 from the FreeCAD solid's z=0 plane, kept by the extraction. 504 seam points sit in gap regions 1.11288 mm from any solid toothed disc (gap centres 2.5°+5k°), and task 8 forbids changing outline points, so it cannot pass as written. The data needs a separate fix first; it needs no FreeCAD (nix shell is broken here), because the seam circle can be dropped from the committed points.

### Attempt 1: Drop the r=37 seam circle from the flexspline outline data (2026-12-27T23:42)
<!-- worker: add Facts / Dead ends / Next bullets below -->

Result: no progress; stopped after 180s without using a tool; log: .ralph/logs/vibes-02-see-the-baseline-gears-md--8-the-two-gears--worker-1798414979684.log

### Replan (replan): rewrite: Drop the r=37 seam circle from the flexspline outline data
Why: Both recent attempts that stalled were stopped after 180s without using a tool, so the worker is given the exact command to run. The old run-length rule also depends on edge order, which is unverified. tools/extract-outlines.py writes 9 points per edge, so an order-independent per-edge filter works. No script file is created. Verify is unchanged.

### Attempt 1: Drop the r=37 seam circle from the flexspline outline data (2026-12-27T23:56)
<!-- worker: add Facts / Dead ends / Next bullets below -->
- Facts: original flexspline set was [tooth wire: edges 0–287, 288 edges/2592 pts] + [seam: edges 288–432, 145 edges exactly at r=37]. The tooth wire already contains its own tip arcs (incl. a +x tip chord at x=36.997868, midpoint (36.997868, 0)); its tip-arc endpoints deviate ~0.0021 from r=37, while seam points sit at r=37 to ~1e-6, so the two blocks are cleanly separable.
- Facts: the prescribed drop-script kept 72 seam tip arcs (one per tooth) on top of the 288-edge tooth wire → 3240 pts, which fails Verify's 2592–2620 count range (the kept tips duplicate the tooth wire's own tip arcs). Fix applied instead: wrote flexspline = the 288-edge tooth wire only (2592 pts); circularSpline untouched (2664 pts).
- Facts: final Verify passes: flexspline 2592 pts worst 0.00214 mm; circularSpline 2664 pts worst 0.00449 mm; +x tip point present; typecheck + depcruise clean. Line 245 ticked.
- Dead ends: the prescribed per-edge filter's "keep one tip arc per tooth" step is wrong for this data (duplicates wire tips, 3240 pts). An adjacency-based second pass also failed because the kept tips form a contiguous block.
- Next: task done; next is task 8's own Verify / remaining family tasks (test file task 9, demo task 10).

Result: done; log: .ralph/logs/vibes-02-see-the-baseline-gears-md--8-the-two-gears--worker-1798415773055.log

### Done: Drop the r=37 seam circle from the flexspline outline data

### Attempt 1: 8. The two gears (2026-12-28T00:05)
<!-- worker: add Facts / Dead ends / Next bullets below -->
- Facts: `src/mechanism/gears.ts` was already committed and matches `docs/interfaces.md` § Gears (private `toothedDisc`, `flexspline`, `circularSpline`, `gearParams`, every size a `param(…)`); not rewritten.
- Facts: full Verify passes as-is: `npm run typecheck` + depcruise clean; flexspline worst 0.00214 mm (2592-pt tooth wire, at (33.140, −10.449) root chord); circularSpline worst 0.00449 mm (2664 pts, tip chord at (12.125, 34.317)). Both ≤ 0.005.
- Next: task done, line 298 ticked; remaining family work is task 9 (test file) and task 10 (demo).

Result: done; Verify passes both gears (0.00214 / 0.00449 mm); line 298 ticked.

Result: done; log: .ralph/logs/vibes-02-see-the-baseline-gears-md--8-the-two-gears--worker-1798416327633.log

### Done: 8. The two gears

## Task: 9-test-the-gears

### Attempt 1: 9. Test the gears (2026-12-28T00:06)
<!-- worker: add Facts / Dead ends / Next bullets below -->

Facts:
- Created src/mechanism/gears.test.ts: 10 tests, all passing. Design literal in-file (no designs/, no node:fs). typescriptBackend.compile(lower(node)).bind(gearParams(parseDesign(...))).
- Flank test: point (pitchRadius, ±π/(2·teeth)) gives field toBeCloseTo(0, 9) — the involute SDF boundary absAngle = half + atan2(t, rb) − t/rb hits the pitch point exactly (t = rb·tan(β)).
- Sign conventions verified: flexspline at angle 0 is material (negative) just inside tip r=37; at angle π/teeth it is negative just inside root 34.75, positive outside. Circular spline at angle 0: positive just inside root 38.25, negative outside; at π/teeth: positive inside tip 36.4, negative outside; positive beyond r=40 and at the origin.
- Sign-change walk: 7200 steps with a 0.1 rad start offset (avoids landing on exact zero angles, which occur at (2k+1)π/(2n)); zeros skipped when counting transitions. Baseline: 144 (flex) / 148 (circular).
- Rebind test: same compiled programs, another design literal (60/62 teeth, diameters scaled to keep module 1 and teeth outside the base circle) → 120 / 124 sign changes.
- gears.ts needed no changes.
Dead ends:
- None. First run of Verify passed.
Next:
- None for this task; Verify passes.

Result: done; log: .ralph/logs/vibes-02-see-the-baseline-gears-md--9-test-the-gears--worker-1798416404416.log

### Done: 9. Test the gears

## Task: 10-the-gears-demo

### Attempt 1: 10. The gears demo (2026-12-28T00:13)
- Facts: `src/demos/gears.ts` created: `createGears()` compiles the existing `flexspline()`/`circularSpline()` from `src/mechanism/gears.ts` once, binds `gearParams(parseDesign(baseline.json))` (parsed once at module level), returns a `signal` fields `{a, b}` and a `grab` that always returns null (static design; drag pans). Registry now `Circles, Gears`; `resolveJsonModule` added to tsconfig. The mechanism SDFs were already correct — `accept/02-baseline-gears.test.ts` needed no fix; all 13 accept tests pass first try. `accept/01b-shell.test.ts`: replaced the two Tab presses with a loop pressing Tab `count + 1` times over `region("Design Selection").locator(".content button")` (tab order: DS rail → each demo button → demo rail).
- Dead ends: none.
- Next: task 11 (baseline.md measurements).

Result: done; log: .ralph/logs/vibes-02-see-the-baseline-gears-md--10-the-gears-demo--worker-1798416794517.log

### Done: 10. The gears demo

## Task: 11-record-the-result-and-accept

### Attempt 1: 11. Record the result, and accept (2026-12-28T00:18)
Facts:
- Measurements (throwaway script, 9 pts/edge groups in the outlines file): flexspline flanks worst 6.4e-7 mm; flexspline tips/roots worst 0.00214 mm at (33.140, -10.449); circularSpline flanks worst 6.5e-7 mm; circularSpline tips/roots worst 0.00449 mm at (12.125, 34.317) (a tip chord).
- All tip and root edges of both gears are straight chords (max deviation of their 9 sampled points from the endpoint chord ~8e-7 mm), not arcs. Flanks follow a true involute to within the 1 µm point rounding.
- `docs/baseline.md` § Tooth outlines: four `- Measured:` lines added, chords confirmed (existing chord sentence kept, tightened to "are"/"is").
- `tools/check` failed only on knip: exported `interface Gear` in `src/mechanism/design.ts` unused elsewhere → removed the `export` keyword and un-exported it in `docs/interfaces.md` § Design files. Second run: CHECK PASS.
- Compared docs/interfaces.md § Scalar graph, § Geometry AST, § Design files, § Gears, § Demos with the code: all matched (after the Gear fix). No doc drift.
Dead ends:
- `nix develop -c node --input-type=module -e "$(cat build/measure.mjs)"` fails: relative imports resolve against `$HOME`, not the repo. Run the script file directly instead: `nix develop -c node build/measure.mjs`.
Next:
- Done; Verify passes (Measured lines + tools/check CHECK PASS). Record it in LESSONS? No — chord fact is gear-data specific, already in baseline.md.

Result: done; ticked line 381 in vibes/02-see-the-baseline-gears.md.

Result: done; log: .ralph/logs/vibes-02-see-the-baseline-gears-md--11-record-the-result-and-accept--worker-1798417110254.log

### Done: 11. Record the result, and accept

## Task: make-tools-extract-outlines-py-reproduce-the-committed-outli

### Attempt 1: Make tools/extract-outlines.py reproduce the committed outline points (2026-12-28T00:25)
<!-- worker: add Facts / Dead ends / Next bullets below -->
- Facts: `Attempt.FCStd` exists at `/mnt/f/Dropbox/StrainWave/Printums/Attempt.FCStd`. Edit made in `tools/extract-outlines.py` `outline()`: after the plane/band keep-check, skip any edge whose 9 samples all have `abs(hypot(p.x,p.y)-outer) < 1e-4` (seam arcs), with a one-line comment; plane choice and edge order unchanged. Verify runs via `build/verify-outline.sh` under bgrun name `outline-verify` (log `.ralph/logs/outline-verify.log`).
- Next: DONE. Verify command exited 0: `build/outlines.json` JSON-equals `designs/attempt.outlines.json`; flat array lengths 2592 (flexspline) / 2664 (circularSpline) as expected (1296/1332 points each). Line 385 ticked. No LESSONS.md addition needed (task-specific).

Result: done; log: .ralph/logs/vibes-02-see-the-baseline-gears-md--make-tools-extract-outlines-py-reproduce-the-committed-outli--worker-1798417529197.log

### Done: Make tools/extract-outlines.py reproduce the committed outline points
