# Record: vibes/06-tooth-friction.md

## Task: 1-acceptance-test

### Attempt 1: 1. Acceptance test (2026-12-29T00:08)
<!-- worker: add Facts / Dead ends / Next bullets below -->

### Attempt 2: 1. Acceptance test (completed)
- Facts: `accept/06-tooth-friction.test.ts` taken verbatim from `prototype/friction` (no browser; it runs `node tools/tooth-friction.ts` and compares stdout to the table in `docs/friction.md`). It needs 6 table rows, `rows[0][2] === 0`, and halfPath < involute per row. `tsc -p .` passes with the new file. Verify exits 0: the test fails with `Cannot find module '.../tools/tooth-friction.ts'` and nothing else.
- Dead ends: none.
- Next: task 2 — take `src/strain-wave/configuration.ts` from the prototype branch.

Result: done; log: .ralph/logs/vibes-06-tooth-friction-md--1-acceptance-test--worker-1798502891280.log

### Done: 1. Acceptance test

## Task: 2-a-configuration-as-a-pair-of-gears

### Attempt 1: 2. A configuration as a pair of gears (2026-12-29T00:09)
<!-- worker: add Facts / Dead ends / Next bullets below -->
- Facts: `src/strain-wave/configuration.ts` taken verbatim from `prototype/friction`. All its imports already exist (`parseDesign`, `flexedFlexspline`, `flexParams`, `angleParams`, `circularSpline`, `gearParams`, `halfPathTooth`, `halfPathFlexspline`, `halfPathRing`, `waveAngleParams`); no other file changed. Verify exits 0: `tsc -p .` clean, both configurations give teeth 72 / ringTeeth 74 / ringPitchMm 37.
- Dead ends: none.
- Next: task 3 — take `src/strain-wave/tooth-contact.ts`, `src/strain-wave/tooth-friction.ts` and `tools/tooth-friction.ts` from the prototype, then `nix develop -c npx vitest run accept/06`.

Result: done; log: .ralph/logs/vibes-06-tooth-friction-md--2-a-configuration-as-a-pair-of-gears--worker-1798502967666.log

### Done: 2. A configuration as a pair of gears

## Task: 3-contact-and-friction

### Attempt 1: 3. Contact and friction (completed)
- Facts: took `src/strain-wave/tooth-contact.ts` (117 lines), `src/strain-wave/tooth-friction.ts` (46 lines), `tools/tooth-friction.ts` (12 lines) verbatim from `prototype/friction` branch. All imports already exist (`lower`, `toJs`/`Field`, `GearPair`/`gearPair`, `toothPose`, `numberField`/`Fields`, `readLab`), no other file changed. Compared every comment with docs/friction.md § Teeth steps 1–5; all match (1°/0–90°, ±0.3 mm in 0.01 mm, deepest outline penetration, sliding = |v × n|, all 72 teeth via phase offsets, energy bisect, 5 phases between teeth) — no wording fixes needed. `tools/check` full run: CHECK PASS.
- Dead ends: none.
- Next: task 4 — take `src/strain-wave/tooth-friction.test.ts` from the prototype branch and run `nix develop -c npx vitest run src/strain-wave/tooth-friction.test.ts`.

Result: done; log: .ralph/logs/vibes-06-tooth-friction-md--3-contact-and-friction--worker-1798503025953.log

### Done: 3. Contact and friction

## Task: 4-test-them

### Attempt 1: 4. Test them (2026-12-29T00:14)
- Facts: `src/strain-wave/tooth-friction.test.ts` taken verbatim from `prototype/friction` (6 `it(` tests: overlap agreement, symmetry, no-load drag, load growth, load too great, unknown design). `git diff prototype/friction -- src/strain-wave/tooth-contact.ts src/strain-wave/tooth-friction.ts src/strain-wave/configuration.ts tools/tooth-friction.ts` is empty, so no code fixes were needed. Verify exits 0: `nix develop -c npx vitest run src/strain-wave/tooth-friction.test.ts` → 6 passed (6). Task 3's record says `tools/check` was already CHECK PASS.
- Dead ends: none.
- Next: task 5 — consolidate: check docs describe the code, review the git diff vs `prototype/friction`, run `tools/check`.

Result: done; log: .ralph/logs/vibes-06-tooth-friction-md--4-test-them--worker-1798503275132.log

### Done: 4. Test them

## Task: 5-consolidate-and-accept

### Attempt 1: 5. Consolidate and accept (2026-12-29T00:15)
- Facts: tree was clean (tasks 1-4 done). `git diff prototype/friction -- src/strain-wave tools/tooth-friction.ts accept/06-tooth-friction.test.ts` shows only the two simulated-actuator files deleted, which is the expected 07 gap. `docs/friction.md` § Teeth matches the code (1° arc steps 0-90, ±0.3 mm in 0.01 mm, 5 phases, bisection, loss sum) and its table matches `node tools/tooth-friction.ts` output exactly. The doc's "The machine" section names `simulated-actuator.ts`, which is 07's file; left untouched. `tools/check` passes (typecheck, test, deps, unused, accept); `docs/baseline.md` unchanged vs HEAD.
- Dead ends: none.
- Next: ticked Done; ralph's re-run of `tools/check && git diff --quiet HEAD -- docs/baseline.md` should pass.

Result: done; log: .ralph/logs/vibes-06-tooth-friction-md--5-consolidate-and-accept--worker-1798503321533.log

### Done: 5. Consolidate and accept
