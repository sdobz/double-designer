# Record: vibes/07-simulated-trials.md

## Task: 1-acceptance-test

### Attempt 1: 1. Acceptance test (2026-12-29T01:11)
<!-- worker: add Facts / Dead ends / Next bullets below -->

- Facts: the prototype is the git branch `prototype/friction-07` (line 4 of the plan). Copied `accept/07-simulated-trials.test.ts` from it unchanged (41 lines). It runs `node tools/run-trial.ts lab/procedures/{half-path,involute}-simulated.md <dir>` and `node tools/compare-friction.ts --a … --b …`, and compares against `lab/trials/*/signals.jsonl` and `lab/conclusions/tooth-friction-simulated.md`. Verify exits 0: tsc passes; vitest fails in beforeAll with `Cannot find module …/tools/run-trial.ts` (the only failure).
- Next: task 2 needs `tools/run-trial.ts` (parses a lab procedure markdown, runs the simulation, writes a trial folder with signals.jsonl, refuses to overwrite an existing trial with an error containing "never overwritten"). Then `tools/compare-friction.ts` (task 3).

Result: done; log: .ralph/logs/vibes-07-simulated-trials-md--1-acceptance-test--worker-1798506662352.log

### Done: 1. Acceptance test

## Task: 2-the-simulated-actuator

### Attempt 1: 2. The simulated actuator (2026-12-29T01:12)

Facts:
- Took both files verbatim from `prototype/friction-07` (`git show ... > PATH`); nothing in `src/strain-wave` needed first.
- Code matches `docs/friction.md` § The machine: 0.5 ms steps (`STEP_S`), PI loop with ODrive gains per output turn, load `weight*(pivot-balance)*cos(angle)/ratio`, ratio `ringTeeth/(ringTeeth-teeth)` = 37 for 72 teeth, drag = `otherDragNm` + tooth loss interpolated over 10 load steps, holds at rest, never reverses.
- Deps (`src/lab/channels.ts`, `driver.ts`, `markdown.ts`, `configuration.ts`, `tooth-friction.ts`) are identical on main and the branch; `src/lab` differs only in files already present.
- Verify passes: tsc clean, vitest 4/4 in `src/strain-wave/simulated-actuator.test.ts`.

Next:
- Task 3: take `tools/run-trial.ts` from the branch.

Result: done; log: .ralph/logs/vibes-07-simulated-trials-md--2-the-simulated-actuator--worker-1798506727018.log

### Done: 2. The simulated actuator

## Task: 3-run-a-trial-from-the-command-line

### Attempt 1: 3. Run a trial from the command line (2026-12-29T01:13)
- Facts: took `tools/run-trial.ts` verbatim from `prototype/friction-07`; all its imports (`src/lab/*`, `src/strain-wave/simulated-actuator.ts`, `tools/lab-files.ts`) already exist on main after tasks 1–2. Verify exits 0: `completed, 1953 samples in build/trial`; the expected re-run failure is the thrown `Error: build/trial already exists`, which node exits non-zero on, satisfying the final `!` clause. tsc clean. `build/` is uncommitted as the plan says.
- Dead ends: none.
- Next: task 4 (take `tools/compare-friction.ts`).

Result: done; log: .ralph/logs/vibes-07-simulated-trials-md--3-run-a-trial-from-the-command-line--worker-1798506824772.log

### Done: 3. Run a trial from the command line

## Task: 4-the-trials-and-their-conclusion

### Attempt 1: 4. The trials and their conclusion (2026-12-29T01:14)
- Facts: took `tools/compare-friction.ts` from `prototype/friction-07` (61 lines, imports `src/lab/compare.ts`, `friction-loss.ts`, `trial.ts` — all already in the tree from milestone 06). Ran the two trials (`lab/trials/involute-simulated`: 1953 samples, `lab/trials/half-path-simulated`: 1863) and generated `lab/conclusions/tooth-friction-simulated.md` with compare-friction (A=half-path 0.2197 N·m, B=involute 0.2503 N·m, lower: A). `nix develop` prints "warning: Git tree ... is dirty" on stderr; the redirected conclusion file is clean (starts with `---`).
- Dead ends: none; first attempt passed straight through.
- Next: task 5 (Consolidate and accept) — `tools/check`, README and LESSONS updates.

Result: done (tsc clean, accept/07 4/4 passed).

Result: done; log: .ralph/logs/vibes-07-simulated-trials-md--4-the-trials-and-their-conclusion--worker-1798506899096.log

### Done: 4. The trials and their conclusion

## Task: 5-consolidate-and-accept

### Attempt 1: 5. Consolidate and accept (2026-12-29T01:16)

- Facts: `git diff prototype/friction-07 -- src tools lab/procedures lab/conclusions accept/07` is empty (code taken as-is). docs/friction.md § The machine and § The study match the code (ratio 37 = 74/(74-72), weight 0.1061 N·m at pivot 10 in, 5° margins, angle-averaged torque, 2 SE rule).
- Facts: committed `tools/__pycache__/extract-outlines.cpython-314.pyc` was junk; removed it and added `__pycache__/` to .gitignore.
- Facts: README.md got docs/manufacturing-workflow.md, docs/friction.md and lab/ in the list plus a Trials section with the run-trial and compare-friction commands; LESSONS.md got the generated lab/ line.
- Next: `tools/check` running in the background (log .ralph/logs/check07.log); tick line 89 when it passes.

Result: done; log: .ralph/logs/vibes-07-simulated-trials-md--5-consolidate-and-accept--worker-1798506982211.log

### Done: 5. Consolidate and accept
