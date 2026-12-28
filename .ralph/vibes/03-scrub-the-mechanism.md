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
