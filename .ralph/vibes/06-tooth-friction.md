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
