# 07 — Simulated trials

A machine that exists only as numbers, run through the same procedure and studies as a real one. The model is settled in
[docs/friction.md](../docs/friction.md) § The machine and § The study.

**This plan uses the branch `prototype/friction-07`,** not `prototype/friction`, whose tools already include milestone 08.

A working prototype is on the git branch `prototype/friction-07`. Take files from it as each task says, with
`git show prototype/friction-07:PATH > PATH`, after making the folder, and read what you take. **Don't merge the branch or check it out, and don't take
files that belong to a later task.** Improve what is unclear, but don't change formulas, names, numbers or tolerances.

`tools/check` fails on unused exports and on the acceptance test until the last task, so earlier tasks don't run it. `npx` needs the dev shell:
`nix develop -c ...`. Files that aren't committed yet go in `build/`.

Not in this milestone: the ODrive, sticking and slipping, heat, anything in the browser.
### 1. Acceptance test

It must fail now, and only because the tool is missing.

- Take `accept/07-simulated-trials.test.ts` from the prototype. Change nothing else.

**Verify**
```bash
mkdir -p build && nix develop -c npx --no-install tsc -p . && ! nix develop -c npx vitest run accept/07 > build/07.log 2>&1 && grep -q "tools/run-trial.ts" build/07.log
```

- [x] Done

### 2. The simulated actuator

- Take `src/strain-wave/simulated-actuator.ts` and `src/strain-wave/simulated-actuator.test.ts` from the prototype. Compare the code with
  `docs/friction.md` § The machine.

**Verify**
```bash
nix develop -c npx --no-install tsc -p . && nix develop -c npx vitest run src/strain-wave/simulated-actuator.test.ts
```

- [x] Done

### 3. Run a trial from the command line

- Take `tools/run-trial.ts` from `prototype/friction-07`.
- Try it into `build/`, which isn't committed. A trial is never overwritten, so remove the folder before trying again.

**Verify**
```bash
nix develop -c npx --no-install tsc -p . && rm -rf build/trial && nix develop -c node tools/run-trial.ts lab/procedures/involute-simulated.md build/trial && test -s build/trial/signals.jsonl && test -s build/trial/procedure.md && grep -q '"status": "completed"' build/trial/metadata.json && ! nix develop -c node tools/run-trial.ts lab/procedures/involute-simulated.md build/trial
```

- [ ] Done

### 4. The trials and their conclusion

- Take `tools/compare-friction.ts` from the prototype.
- **Make the results by running the tools, not by copying them from the branch:**

  ```bash
  mkdir -p lab/conclusions
  nix develop -c node tools/run-trial.ts lab/procedures/involute-simulated.md lab/trials/involute-simulated
  nix develop -c node tools/run-trial.ts lab/procedures/half-path-simulated.md lab/trials/half-path-simulated
  nix develop -c node tools/compare-friction.ts --a lab/trials/half-path-simulated --b lab/trials/involute-simulated > lab/conclusions/tooth-friction-simulated.md
  ```
- Never edit a trial or a conclusion by hand.

**Verify**
```bash
nix develop -c npx --no-install tsc -p . && nix develop -c npx vitest run accept/07
```

- [ ] Done

### 5. Consolidate and accept

No new features.

- Check that the docs named at the top describe the code as it now is. Fix the docs where they don't.
- `git diff prototype/friction-07 -- src tools lab/procedures lab/conclusions accept/07-simulated-trials.test.ts` should show only improvements you made on purpose.
- Remove anything unused. Don't delete the branch.
- If an acceptance test fails with a Vite `renameSync` error, several dev servers were rebuilding their shared cache at once. Run it again.
- In `README.md`, add `docs/manufacturing-workflow.md`, `docs/friction.md` and `lab/` to the list, and the two commands that run and compare trials.
- In `.ralph/LESSONS.md`, add: trials and conclusions in `lab/` are generated. If the simulation changes on purpose, delete and regenerate them.

**Verify**
```bash
tools/check && grep -q "run-trial" README.md && grep -q "friction.md" README.md && grep -qi "conclusions" .ralph/LESSONS.md
```

- [ ] Done
