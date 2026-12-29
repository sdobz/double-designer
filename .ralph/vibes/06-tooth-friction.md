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
