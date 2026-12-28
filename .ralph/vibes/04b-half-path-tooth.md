# Record: vibes/04b-half-path-tooth.md

## Task: 1-acceptance-test

### Attempt 1: 1. Acceptance test (2026-12-28T07:17)
- Facts: copied `accept/04b-half-path.test.ts` verbatim from branch `prototype/half-path` (`git show prototype/half-path:... > accept/...`). `tsc -p .` passes; vitest fails in beforeAll with exactly `Error: no Half-path tooth study` (4 tests skipped). Non-acceptance steps (test, deps, unused) pass; `tools/check` still fails on the `accept` step, which is expected until the study exists.
- Dead ends: none.
- Next: task 2 (make room in the flexed shapes).

Result: done; log: .ralph/logs/vibes-04b-half-path-tooth-md--1-acceptance-test--worker-1798442273748.log

### Done: 1. Acceptance test

## Task: 2-make-room-in-the-flexed-shapes

### Attempt 1: 2. Make room in the flexed shapes (2026-12-28T07:19)
- Facts: `git checkout prototype/half-path -- src/strain-wave/flexed.ts` gives the file byte-identical to the prototype (108 lines); it renames `path`→`flexPath`, `inside`→`wallInside`, and adds `pitchCurveParams` used by `flexParams`. Full Verify exits 0: tsc ok, 5 test files / 34 tests pass, `tools/overlap.ts` output matches `docs/baseline.md`.
- Dead ends: `tools/check` fails only on the `unused` step (knip flags `flexPath`, `wallInside`, `pitchCurveParams`). This is expected mid-plan: task 3's `half-path.ts` imports all three. No knip ignore added (that would weaken the check).
- Next: task 3.

Result: done; log: (this worker)

### Done: 2. Make room in the flexed shapes

Result: done; log: .ralph/logs/vibes-04b-half-path-tooth-md--2-make-room-in-the-flexed-shapes--worker-1798442370568.log

### Done: 2. Make room in the flexed shapes

## Task: 3-readouts-and-slider-labels

### Attempt 1: 3. Readouts and slider labels (2026-12-28T07:22)
- Facts: pulled the 8 task files via `git show prototype/half-path:PATH > PATH` (readouts-panel.tsx new; study.ts, needs.ts, needs.test.ts, shell.tsx, slider-panel.tsx, src/circles/study.ts, index.html overwritten). `workspace/study.ts` Study type now requires `readouts: readonly Readout[]`; added `readouts: [],` after `sliders` in both studies in src/strain-wave/studies.ts. Verify exits 0 (tsc clean; vitest 7 files / 41 tests pass).
- Dead ends: none. `tools/check` fails only on unused exports flexPath/wallInside/pitchCurveParams in flexed.ts — they are imported by task 4's half-path.ts, so leave them.
- Next: task 4 — take src/strain-wave/half-path.ts from the prototype.

Result: done; log: .ralph/logs/vibes-04b-half-path-tooth-md--3-readouts-and-slider-labels--worker-1798442549325.log

### Done: 3. Readouts and slider labels

## Task: 4-the-tooth

### Attempt 1: 4. The tooth (2026-12-28T07:24)
- Facts: `git show prototype/half-path:src/strain-wave/half-path.ts > src/strain-wave/half-path.ts` (325 lines); diff vs prototype is one comment line (the `velocity` comment reworded: "The velocity of the tooth's material that currently sits at a point of the ring..."). Compared with docs § Construction step by step, all 7 steps match: pitch curve = pitchCurveParams(neutralMm + w, 2π·neutralMm) with neutralMm = 36 − depth − wall/2; contact start = min flankAngle search over 0.25° steps to (contactEnd − 5)°, giving 23.25°/25.55° vs doc's "about 23°"/"25.5°" (doc's "simple formula 21° and 24°" is the § Flank angle table row r = 0.75); thickness = half the ring pitch arc at the start; 60 midpoint steps, degree-4 fit, tangent tip arc, 0.15 m root clearance + largest-fitting fillet, half-clearance inset on both gears. Full Verify exits 0 (bendingStrain 0.000745035…, all params finite; tsc clean). `largestWheelTipMm` = 0.774 for the proposed tooth (fillets clamped to 0.3 by wheelTipMm).
- Dead ends: none.
- Next: task 5 (measure its overlap — take src/strain-wave/tooth-overlap.ts and tools/half-path.ts from the prototype).

Result: done; log: .ralph/logs/vibes-04b-half-path-tooth-md--4-the-tooth--worker-1798442662517.log

### Done: 4. The tooth

## Task: 5-measure-its-overlap

### Attempt 1: 5. Measure its overlap (2026-12-28T07:29)
- Facts: took both files verbatim via `git show prototype/half-path:PATH > PATH` (src/strain-wave/tooth-overlap.ts 50 lines, tools/half-path.ts 24 lines). `overlapAroundTooth` now backs `toothOverlap` (baseline) and the new `halfPathOverlap` (uses `halfPathFlexspline`, `halfPathRing`, `halfPathTooth`, `waveAngleParams` from task 4's half-path.ts; box is `x0: toothMm − 1.6m, x1: toothMm + 1.6m`). Full Verify exits 0: `tools/half-path.ts` prints `no overlap; closest: 0.0297 mm at 17°`; `build/overlap.md` unchanged and matches `docs/baseline.md` byte-for-byte (docs/ untouched); `tsc -p .` clean; 5 files / 34 tests in src/strain-wave pass.
- Dead ends: none.
- Next: task 6 (take src/strain-wave/half-path.test.ts from the prototype).

Result: done; log: .ralph/logs/vibes-04b-half-path-tooth-md--5-measure-its-overlap--worker-1798442972278.log

### Done: 5. Measure its overlap

## Task: 6-test-the-tooth

### Attempt 1: 6. Test the tooth (2026-12-28T07:31)
<!-- worker: add Facts / Dead ends / Next bullets below -->

Result: no progress; stopped after 1200s; log: .ralph/logs/vibes-04b-half-path-tooth-md--6-test-the-tooth--worker-1798443101136.log

### Replan (free-planner): rewrite: 6. Test the tooth
Why: Attempt 1 never got the file. The section says 'from the prototype' but the branch name only appears in the milestone intro; the worker's reads of the checklist came back truncated by context mode, it re-read the file repeatedly, then searched the filesystem (a whole-disk find) for the 'prototype' and was killed at 1200s. Working tree is clean, no partial work, branch verified present.

### Attempt 1: 6. Test the tooth (2026-12-28T07:54)
<!-- worker: add Facts / Dead ends / Next bullets below -->
- Facts: `git show prototype/half-path:src/strain-wave/half-path.test.ts > src/strain-wave/half-path.test.ts` works (96 lines, 9 tests over half-path.ts + tooth-overlap.ts). Verify passed first try: 9/9, no src changes needed.
- Dead ends: none this attempt.
- Next: ticked line 93; task done. (Later task owns studies.ts / accept/04b-half-path.test.ts.)

Result: done; log: .ralph/logs/vibes-04b-half-path-tooth-md--6-test-the-tooth--worker-1798444466282.log

### Done: 6. Test the tooth

## Task: 7-the-study

### Attempt 1: 7. The study (2026-12-28T07:55)
- Facts: prototype = git branch `prototype/half-path`; copied `src/studies.ts` and `src/strain-wave/studies.ts` from it with `git show`. The branch's `half-path.ts` differs from HEAD by one comment line only — no code change needed. `tsc -p .` passes with the new files. `accept/04-glsl.test.ts` changed `toBe(7)` to `toBe(10)` (line 139).
- Dead ends:
- Next: `nix develop -c npx vitest run accept/04` (bgrun t4b, log `.ralph/logs/t4b.log`); tick line 115 if it exits 0.

Result: done; log: .ralph/logs/vibes-04b-half-path-tooth-md--7-the-study--worker-1798444520181.log

### Done: 7. The study

## Task: 8-consolidate-and-accept

### Attempt 1: 8. Consolidate and accept (2026-12-28T07:57)
<!-- worker: add Facts / Dead ends / Next bullets below -->
- `Facts:` working tree was clean except the record file. `git diff prototype/half-path -- src accept/04b-half-path.test.ts tools index.html` shows only one intended change: a comment rewording in `src/strain-wave/half-path.ts` (velocity definition). Docs checked against code: § Construction steps match (60 midpoint steps, degree-4 polynomial, clearance/2 per side, largest fillet that fits); interfaces.md and ui.md already describe the `halfPath` study correctly; `accept/04b-half-path.test.ts` uses port 4185.
- `Changed:` flex-spline-geometry.md § Construction now says `tools/half-path.ts` measures (was "A prototype on the branch"); interfaces.md halfPath bullet mentions the second "Tooth" view and readouts; LESSONS.md ports now 4180-4185.
- `Next:` done — `tools/check` passed (typecheck, test, deps, unused, accept), Verify command exits 0, box ticked. Branch `prototype/half-path` kept.

Result: done; log: .ralph/logs/vibes-04b-half-path-tooth-md--8-consolidate-and-accept--worker-1798444630616.log

### Done: 8. Consolidate and accept
