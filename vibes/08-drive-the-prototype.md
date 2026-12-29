# 08 — Drive the prototype

The runner from milestone 07 on the real actuator, through a small Python process that talks to the ODrive. It is tested against a stand-in only. The
day it meets the motor is described in [docs/shop-day.md](../docs/shop-day.md).

**This code can drop a weight on someone.** Don't loosen a limit, and don't remove a check because a test is easier without it. Never run
`tools/odrive_bridge.py`, or `tools/run-trial.ts` on a prototype, without its fake option.

A working prototype is on the git branch `prototype/friction`. Take files from it as each task says, with
`git show prototype/friction:PATH > PATH`, after making the folder, and read what you take. **Don't merge the branch or check it out, and don't take
files that belong to a later task.** Improve what is unclear, but don't change formulas, names, numbers or tolerances.

`tools/check` fails on unused exports and on the acceptance test until the last task, so earlier tasks don't run it. `npx` needs the dev shell:
`nix develop -c ...`. Files that aren't committed yet go in `build/`.

Not in this milestone: the real motor, tuning, fitting the assumptions, a procedure for the printed half-path tooth.
### 1. Acceptance test

It must fail now, and only because the bridge is missing.

- Take `accept/08-prototype-driver.test.ts` from the prototype. Change nothing else.

**Verify**
```bash
mkdir -p build && nix develop -c npx --no-install tsc -p . && ! nix develop -c npx vitest run accept/08 > build/08.log 2>&1 && grep -q "test_odrive_bridge.py" build/08.log
```

- [x] Done

### 2. The bridge and its stand-in

- Take `tools/odrive_bridge.py`, `tools/fake_odrive.py` and `tools/test_odrive_bridge.py` from the prototype, and `.gitignore`, which now leaves out
  `__pycache__/`.
- Check each promise in the docstring of `odrive_bridge.py` against the code.

**Verify**
```bash
python3 tools/test_odrive_bridge.py && grep -q "__pycache__" .gitignore
```

- [ ] Done

### 3. Use it from the runner

- Take `tools/bridge-driver.ts` and `tools/run-trial.ts` from the prototype. `run-trial.ts` gains prototypes and `--fake-drive`, and is otherwise the
  same.
- With `--fake-drive`, a trial's `source` is `fake drive`, so it can't be mistaken for a measurement.

**Verify**
```bash
nix develop -c npx --no-install tsc -p . && nix develop -c npx vitest run accept/08 accept/07
```

- [ ] Done

### 4. Consolidate and accept

No new features.

- Check that the docs named at the top describe the code as it now is. Fix the docs where they don't.
- `git diff prototype/friction -- src tools accept/08-prototype-driver.test.ts` should show only improvements you made on purpose.
- Remove anything unused. Don't delete the branch.
- If an acceptance test fails with a Vite `renameSync` error, several dev servers were rebuilding their shared cache at once. Run it again.
- Read `docs/shop-day.md` against the tools: every command, file name, field and message in it must exist. Its first command, with `--fake-drive`,
  must work.
- `tools/__pycache__/extract-outlines.cpython-314.pyc` was committed by mistake. Remove it with `git rm --cached`.

**Verify**
```bash
tools/check && rm -rf build/fake && nix develop -c node tools/run-trial.ts lab/procedures/involute-prototype.md build/fake --fake-drive && test -z "$(git ls-files tools/__pycache__)" && grep -q "must hang to start" docs/shop-day.md
```

- [ ] Done
