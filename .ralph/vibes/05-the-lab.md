# Record: vibes/05-the-lab.md

## Task: 1-acceptance-test

### Attempt 1: 1. Acceptance test (2026-12-28T20:53)
<!-- worker: add Facts / Dead ends / Next bullets below -->

### Attempt 1: 1. Acceptance test (2026-12-28T20:54)
<!-- worker: add Facts / Dead ends / Next bullets below -->

Result: no progress; stopped after 1200s; log: .ralph/logs/vibes-05-the-lab-md--1-acceptance-test--worker-1798491243716.log

### Replan (free-planner): rewrite: 1. Acceptance test
Why: The task was unambiguous but the worker stalled: it ran a whole-filesystem `find / -name "05-lab-files*"` (blocked for the full 1200 s) instead of the `git show prototype/friction:PATH` command the milestone preamble already gives. The branch exists; only the worker lost it.

### Attempt 1: 1. Acceptance test (2026-12-28T21:17)
- Facts: `git show prototype/friction:accept/05-lab-files.test.ts` exists (4.7 KB, imports `src/lab/markdown.ts`, `src/lab/procedure.ts`, `tools/lab-files.ts`). Wrote it to `accept/05-lab-files.test.ts`.
- Dead ends: none (filesystem `find` was the prior attempt's stall; skipped it entirely).
- Facts: Verify passed — `nix develop -c npx vitest run accept/05` fails on `Cannot find module '../src/lab/markdown.ts'` (as expected until task 3); `grep -q "src/lab/markdown.ts" build/05.log` succeeds. `nix develop` here took ~20 s, no bgrun needed. Box ticked; nothing else changed (no tsc run, per the milestone).

Result: done; log: .ralph/logs/vibes-05-the-lab-md--1-acceptance-test--worker-1798492640348.log

### Done: 1. Acceptance test

## Task: 2-the-lab-s-files

### Attempt 1: 2. The lab's files (2026-12-28T21:18)
- Facts: `prototype/friction` exists only in git (no `prototype/` on disk). Copied README.md + machines/assumptions/simulations/prototypes/fixtures/experiments/procedures via `git show prototype/friction:lab/...`; skipped trials/, conclusions/, configurations/ (already here). Verify exits 0.
- Facts: `tools/check` typecheck fails on `accept/05-lab-files.test.ts` importing `src/lab/markdown.ts`, `src/lab/procedure.ts`, `tools/lab-files.ts` — pre-existing, those modules come in a later task; markdown copies can't cause TS2307.
- Dead ends: none.
- Next: task 3 (yaml dependency, read the files).

Result: done; log: .ralph/logs/vibes-05-the-lab-md--2-the-lab-s-files--worker-1798492694289.log

### Done: 2. The lab's files

## Task: 3-read-the-files

### Attempt 1: 3. Read the files (2026-12-28T21:19)
Facts: prototype branch is `prototype/friction`; took the six files with `git show prototype/friction:PATH > PATH`. They are self-contained (imports only among the six + `yaml`), no later-task files referenced. `npm install --save-exact yaml@2.9.1` added `"yaml": "2.9.1"` to dependencies; it was already in node_modules so the install was instant. `accept/05-lab-files.test.ts` (from task 1) needs exactly these six files.
Dead ends: none.
Next: Verify command running in bgrun `verify3`; tick line 56 if it exits 0.

Result: done; log: .ralph/logs/vibes-05-the-lab-md--3-read-the-files--worker-1798492774933.log

### Done: 3. Read the files

## Task: 4-run-a-procedure-and-find-the-friction

### Attempt 1: 4. Run a procedure, and find the friction (2026-12-28T21:21)
<!-- worker: add Facts / Dead ends / Next bullets below -->
- Facts: took `src/lab/trial.ts`, `src/lab/friction-loss.ts`, `src/lab/trial.test.ts` verbatim from `prototype/friction` (no changes needed); imports resolve against existing `channels.ts`/`driver.ts`/`procedure.ts`.
- Facts: Verify ran clean (bgrun `verify4`): tsc ok, 4/4 tests in `src/lab/trial.test.ts` pass. Line 68 ticked.
- Next: nothing; task done.

Result: done; log: .ralph/logs/vibes-05-the-lab-md--4-run-a-procedure-and-find-the-friction--worker-1798492868137.log

### Done: 4. Run a procedure, and find the friction

## Task: 5-compare-two-groups

### Attempt 1: 5. Compare two groups (2026-12-28T21:22)
<!-- worker: add Facts / Dead ends / Next bullets below -->
- Facts: prototype files live on branch `prototype/friction` (and `prototype/friction-07`), not a local `prototype/` dir. Copied `src/lab/compare.ts` + `compare.test.ts` verbatim via `git show`. Test imports `summarize` from `src/lab/friction-loss.ts`, which task 4 already landed. Verify and full `tools/check` pass (typecheck, test, deps, unused, accept). `compare`/`differences` are used by the test, so the unused-export check is satisfied.
- Dead ends: none.
- Next: none; task 5 complete. Task 6 (consolidate) will diff against `prototype/friction`.

Result: done; log: .ralph/logs/vibes-05-the-lab-md--5-compare-two-groups--worker-1798492922082.log

### Done: 5. Compare two groups

## Task: 6-consolidate-and-accept

### Attempt 1: 6. Consolidate and accept (2026-12-28T21:23)

- Facts:
  - `git diff prototype/friction -- src/lab tools/lab-files.ts accept/05-lab-files.test.ts` was already empty (files identical to prototype), nothing to reconcile.
  - Took `.dependency-cruiser.cjs` from `prototype/friction` (adds `src/lab` to shared folders + `lab-stands-alone` rule allowing `vitest`/`yaml`).
  - `docs/architecture.md` § Folders: added row `src/lab` knows about procedures, trials and studies of trials, and no subject; "the other three" → "the other four".
  - `docs/interfaces.md` § Tooling: "four rules" → "five rules"; added `src/lab` rule and shared-folder line.
  - Checked docs/manufacturing-workflow.md and docs/friction.md against `src/lab`: margins (5°), angle-averaging, half-difference/half-sum, 2-SE pooling, `differences()` all match. No changes needed.
  - `tools/check` passes: typecheck, 101 unit tests, depcruise (60 modules, no violations), knip clean (nothing unused to remove), 30 acceptance tests.
- Dead ends: none.
- Next: done; ticked line 98.

Result: done; log: .ralph/logs/vibes-05-the-lab-md--6-consolidate-and-accept--worker-1798493014811.log

### Done: 6. Consolidate and accept
