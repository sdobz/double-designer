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
