# Record: vibes/07-simulated-trials.md

## Task: 1-acceptance-test

### Attempt 1: 1. Acceptance test (2026-12-29T01:11)
<!-- worker: add Facts / Dead ends / Next bullets below -->

- Facts: the prototype is the git branch `prototype/friction-07` (line 4 of the plan). Copied `accept/07-simulated-trials.test.ts` from it unchanged (41 lines). It runs `node tools/run-trial.ts lab/procedures/{half-path,involute}-simulated.md <dir>` and `node tools/compare-friction.ts --a … --b …`, and compares against `lab/trials/*/signals.jsonl` and `lab/conclusions/tooth-friction-simulated.md`. Verify exits 0: tsc passes; vitest fails in beforeAll with `Cannot find module …/tools/run-trial.ts` (the only failure).
- Next: task 2 needs `tools/run-trial.ts` (parses a lab procedure markdown, runs the simulation, writes a trial folder with signals.jsonl, refuses to overwrite an existing trial with an error containing "never overwritten"). Then `tools/compare-friction.ts` (task 3).

Result: done; log: .ralph/logs/vibes-07-simulated-trials-md--1-acceptance-test--worker-1798506662352.log

### Done: 1. Acceptance test
