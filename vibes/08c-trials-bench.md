# 08c — The Trials bench

See the trials in `lab/`, and find out why two of them differ. The outline is in [ui.md](../docs/ui.md) § Planned outline. **Every name, signature, label and rule is settled in
[workbench-interfaces.md](../docs/workbench-interfaces.md),** in the sections marked 08c.

The program must not know the actuator: friction and motor current belong to `src/assemblies/actuator`.

`tools/check` fails on unused exports and on the acceptance test until the last task, so earlier tasks don't run it. `npx` needs the dev shell: `nix develop -c ...`.

Not in this milestone: running, deleting or keeping trials in the browser, and choosing the experiment.

### 1. Acceptance test

It must fail now, and only because the trials are missing.

- Create `accept/08c-trials-bench.test.ts` with port 4187. Copy the setup from `accept/08b-benches.test.ts`. `beforeEach` opens the actuator, and throws `no list of trials` if there is no region `Trials list`.
- Write these tests:
  1. **List.** `half-path-simulated` and `involute-simulated` are listed. Their rows show `0.220 N·m` and `0.250 N·m`, and the name of their reducer, but not of the motor, which is the same in both.
  2. **Compare.** The button is disabled. Tick one: it says `Open`. Tick both: it says `Compare`. Click it: the bench `Trials` opens, with an image `Position over time` and an image `Current against position`,
     each with two paths of different `stroke` and a `d` longer than 1000 characters.
  3. **The same numbers as the tool.** Run `tools/actuator/compare-friction.ts` on the two trials with `execFileSync`, and read `lossANm`, `lossBNm` and `differenceNm`. All three are on the bench, and so is `12%`.
  4. **What differs.** The bench shows `reducer: ` with both names and an arrow between them, and doesn't say that the cause isn't clear.
  5. **Restore.** Choose `half-path-proposed` on the Assembly bench. Click the button that uses the inputs of the trial `involute-simulated`: the combobox `Reducer` has the value `involute-printed`, and nothing is marked as edited.
  6. **One trial.** Open one alone: its inputs are listed, among them `pivotIn` and `frictionCoefficient`.

**Verify**
```bash
mkdir -p build && nix develop -c npm run typecheck && ! nix develop -c npx vitest run accept/08c > build/08c.log 2>&1 && grep -q "no list of trials" build/08c.log
```

- [ ] Done

### 2. Studies of trials, in the program

- Create `src/lab/study.ts`, per § Studies of trials, with `groupRepeats`, and `src/lab/study.test.ts` for it: three trials of which the first and last are repeats give two groups, in order. Use `kettleInputs` from
  `src/lab/kettle.ts`.
- In `src/lab/trial.ts`, add `samplesToText` and `samplesFromText`, and use them in `tools/run-trial.ts` and `tools/lab-files.ts` instead of the code there. Test in `src/lab/trial.test.ts` that a sample with a long fraction comes
  back rounded to 5 decimals.

**Verify**
```bash
nix develop -c npm run typecheck && nix develop -c npx vitest run src/lab accept/07
```

- [ ] Done

### 3. The actuator's study and plots

- Create `src/assemblies/actuator/friction-study.ts` and `src/assemblies/actuator/plots.ts`, per the end of § Studies of trials. The study uses `frictionLoss` and the motor's `torqueConstantNmPerA`.
- `tools/actuator/compare-friction.ts` uses `frictionStudy` and its rounding, and `groupRepeats` doesn't replace its own check. **Its output must not change.** Before
  you change anything, keep what it prints now:

  ```bash
  mkdir -p build && nix develop -c node tools/actuator/compare-friction.ts --a lab/actuator/trials/half-path-simulated --b lab/actuator/trials/involute-simulated > build/08c-before.md
  ```
- Test the study in `src/assemblies/actuator/friction-study.test.ts` on the trial `lab/actuator/trials/half-path-simulated`, read with `readFileSync`: the mean is within 0.0001 of 0.2197, with 3 values. A trial without `lowering` throws.

**Verify**
```bash
cmp build/08c-before.md <(nix develop -c node tools/actuator/compare-friction.ts --a lab/actuator/trials/half-path-simulated --b lab/actuator/trials/involute-simulated) && nix develop -c npm run typecheck && nix develop -c npx vitest run src/assemblies/actuator accept/08-
```

- [ ] Done

### 4. The list of trials

- Create `src/workspace/stored-trial.ts`, and give `LabEntry` its `studies`, `plots` and `trials`. In `src/assemblies/actuator/files.ts`, find the trials: every `trial.json` at once, and `signals.jsonl` only when `samples()` is called:

  ```ts
  import.meta.glob<Trial>("/lab/actuator/trials/*/trial.json", { import: "default", eager: true });
  import.meta.glob<string>("/lab/actuator/trials/*/signals.jsonl", { query: "?raw", import: "default" });
  ```
- Create `src/workspace/trials-panel.tsx` with `trialsPanel`, per § Trials, and put it on the Assembly bench under the display. The button does nothing yet.
- Give up on a trial whose samples fail to load with `—` and the reason as `title`, and go on with the rest.

**Verify**
```bash
nix develop -c bash -c 'npm run typecheck && npm run deps && npx vitest run accept/08b && npx vitest run accept/08c -t "List"'
```

- [ ] Done

### 5. The Trials bench, and what went in

- Create `src/workspace/trials-bench.tsx` and `src/workspace/inputs-panel.tsx`, per § Trials. The button on the Assembly bench opens the bench `trials`, which `src/workspace/layout.ts` already knows.
- Add the action `restore` to `src/lab/selection.ts`, per § Restoring inputs, with tests in `selection.test.ts`: values that equal the file leave no draft, others become a draft, and a missing file throws and changes nothing.

**Verify**
```bash
nix develop -c bash -c 'npm run typecheck && npx vitest run src/lab && npx vitest run accept/08c -t "What differs|Restore|One trial"'
```

- [ ] Done

### 6. The study panel

- Create `src/workspace/trial-study-panel.tsx`, per § Trials. Use `summarize`, `compare` and `groupRepeats` from `src/lab`. A group's summary is of the values of all its trials together.

**Verify**
```bash
nix develop -c npm run typecheck && nix develop -c npx vitest run accept/08c -t "same numbers"
```

- [ ] Done

### 7. The plots

- Create `src/workspace/scale.ts`, pure: `roundTicks(min: number, max: number): readonly number[]` gives 3 to 8 multiples of 1, 2 or 5 times a power of ten, all within the range. Test it in `scale.test.ts` with 0 to 1, -90 to 45, 0 to 97.65,
  -7 to 7, and a range where both ends are equal, which gives that one number.
- Create `src/workspace/plots-panel.tsx`, per § Trials. The `viewBox` is `0 0 600 300`, and the image fills the width of the bench. Lines have `fill="none"` and `vector-effect="non-scaling-stroke"`. Draw every sample: there are about 2000.

**Verify**
```bash
nix develop -c npm run typecheck && nix develop -c npx vitest run src/workspace/scale.test.ts accept/08c
```

- [ ] Done

### 8. Consolidate and accept

No new features.

- The two trials in `lab/actuator/trials` say `"changed": true`, so nobody can tell which code made them. **Do this first, before you change anything in
  `src/` or `tools/`:** delete the two folders, run both again with the command in `README.md`, and check with `git diff --stat` that both `signals.jsonl` are unchanged.
- Move the sections of `docs/workbench-interfaces.md` marked 08c to `docs/interfaces.md`, corrected to match the code. In `docs/ui.md`, move the bench `Trials` from the planned outline to the current one.
- `docs/friction.md` § The study: say that the Trials bench shows the same as the tool. `README.md` § Trials: say that they are listed in the app.
- `.ralph/LESSONS.md`: port 4187 is taken.

**Verify**
```bash
tools/check && ! grep -q "(08c)" docs/workbench-interfaces.md && ! grep -l '"changed": true' lab/actuator/trials/*/trial.json && ! grep -rniE "friction|torque|motor" src/workspace src/lab --include=*.ts --include=*.tsx --exclude=*.test.ts --exclude=control.ts
```

- [ ] Done
