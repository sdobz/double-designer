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
