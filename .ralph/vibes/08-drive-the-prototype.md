# Record: vibes/08-drive-the-prototype.md

## Task: 1-acceptance-test

### Attempt 1: 1. Acceptance test (2026-12-29)

Facts:
- `accept/08-prototype-driver.test.ts` taken verbatim via `git show prototype/friction:accept/08-prototype-driver.test.ts > accept/08-prototype-driver.test.ts` (35 lines, nothing else changed).
- Everything the test needs already exists on main except the bridge: `lab/procedures/involute-prototype.md`, `lab/trials/involute-simulated`, `tools/compare-friction.ts`, `tools/run-trial.ts` (but no `--fake-drive` and no bridge).
- `tsc -p .` passes with the new test; `vitest run accept/08` fails with 3/3 tests failing, first one `execFileSync("python3", ["tools/test_odrive_bridge.py"])` → python "can't open file", so the log names `test_odrive_bridge.py`. Full Verify exits 0.
- Dead ends: none.
- Next: task 2 — take `tools/odrive_bridge.py`, `tools/fake_odrive.py`, `tools/test_odrive_bridge.py` and the `.gitignore` change from the prototype branch, and check the docstring promises.

Result: done; log: .ralph/logs/vibes-08-drive-the-prototype-md--1-acceptance-test--worker-1798507229720.log

### Done: 1. Acceptance test

## Task: 2-the-bridge-and-its-stand-in

### Attempt 1: 2. The bridge and its stand-in (2026-12-29T01:22)

Facts:
- Took `tools/odrive_bridge.py`, `tools/fake_odrive.py`, `tools/test_odrive_bridge.py` verbatim via `git show prototype/friction:... > ...` (all `diff -q` identical to the branch).
- Took the prototype `.gitignore` verbatim too; it differed from main only in the line order of `.direnv/` vs `__pycache__/` (both contain `__pycache__/`).
- All five docstring promises of `odrive_bridge.py` hold: one-JSON-line in/out via `serve()`; start/step return a reading and stop returns null; `serve`'s `except` calls `bridge.stop()` before answering `{"error": ...}`; `finally: bridge.stop()` covers end of input; `start` arms the ODrive watchdog (0.5 s) and each `step` re-feeds it. Each is covered by one of the 7 unit tests.
- `python3 tools/test_odrive_bridge.py`: 7 tests OK. Full Verify exits 0.
- Dead ends: none.
- Next: task 3 — take `tools/bridge-driver.ts` and `tools/run-trial.ts` from the prototype; `run-trial.ts` must gain prototypes and `--fake-drive`.

Result: done; log: .ralph/logs/vibes-08-drive-the-prototype-md--2-the-bridge-and-its-stand-in--worker-1798507322388.log

### Done: 2. The bridge and its stand-in

## Task: 3-use-it-from-the-runner

### Attempt 1: 3. Use it from the runner (2026-12-29T01:23)

Facts:
- `git show prototype/friction:tools/run-trial.ts` is byte-identical to main's except the additions the task asks for (prototype `kind` branch, `--fake-drive` arg filtering, `source: "fake drive"`, two comment lines), so it was taken verbatim; `tools/bridge-driver.ts` also taken verbatim.
- `bridgeDriver` spawns `[ODRIVE_PYTHON ?? "python3", "tools/odrive_bridge.py", "--fake"?]` with one JSON line per call; `stop()` ends stdin, which the bridge treats as stop.
- Verify passed: `tsc -p .` clean; `vitest run accept/08 accept/07` 2 files, 7 tests, 0 failures (~2 s). accept/08's fake-drive trial compares against the simulated involute trial and recovers the stand-in's friction current.
- Dead ends: none.
- Next: task 4 — consolidate, `tools/check`, run the shop-day first command with `--fake-drive`, `git rm --cached tools/__pycache__/extract-outlines.cpython-314.pyc`.

Result: done; Verify exits 0.

Result: done; log: .ralph/logs/vibes-08-drive-the-prototype-md--3-use-it-from-the-runner--worker-1798507411041.log

### Done: 3. Use it from the runner

## Task: 4-consolidate-and-accept

### Attempt 1: 4. Consolidate and accept (2026-12-29T01:25)
<!-- worker: add Facts / Dead ends / Next bullets below -->

- Facts: `git ls-files tools/__pycache__` is empty on main — the extract-outlines .pyc exists only on prototype/friction; nothing to `git rm --cached`, the verify's `test -z` already passes. Worktree pycache (fake_odrive, odrive_bridge) is untracked and .gitignored.
- Facts: `git diff prototype/friction -- src tools accept/08` shows only the pyc deletion; src/tools/accept match the branch exactly.
- Facts: shop-day.md cross-checked: all referenced files exist; weightLb/balanceIn in lab/fixtures/tube-and-slug.md, phaseResistanceOhm in lab/machines/actuator.md, pivotIn in all 3 procedures; bridge messages "the weight must hang to start", "the ODrive reports error", "the ODrive bridge stopped" exist in odrive_bridge.py/bridge-driver.ts; "approaching took too long" is a prefix in src/lab/trial.test.ts/run-trial path.
- Facts: first shop-day command with --fake-drive runs: build/fake written, metadata source "fake drive".
- Next: none — task 4 verified (full Verify command exits 0) and ticked.

Result: done; log: .ralph/logs/vibes-08-drive-the-prototype-md--4-consolidate-and-accept--worker-1798507510268.log

### Done: 4. Consolidate and accept
