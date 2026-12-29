# 08d — Run it in the browser

Change something, press Run, and compare. The outline is in [ui.md](../docs/ui.md) § Planned outline. **Every name, signature, label and rule is settled in
[workbench-interfaces.md](../docs/workbench-interfaces.md),** in the sections marked 08d.

A simulated trial takes about 0.5 s, nearly all of it before the first sample, while the teeth's contact is worked out. So it runs in a worker, which also makes it easy to stop: the worker is thrown away.

`tools/check` fails on unused exports and on the acceptance test until the last task, so earlier tasks don't run it. `npx` needs the dev shell: `nix develop -c ...`.

Not in this milestone: running hardware from the browser, and saving anything to `lab/`.

### 1. Acceptance test

It must fail now, and only because nothing can be run.

- Create `accept/08d-run.test.ts` with port 4188. Copy the setup from `accept/08c-trials-bench.test.ts`. `beforeEach` opens a page of a **new browser context**, so that nothing is kept from the last test, opens the actuator, and throws
  `no Run button` if there is none.
- `finished(id)` waits up to 20 s for a row with that id whose result isn't `…`.
- Write these tests:
  1. **The same signals.** With the procedure `half-path-simulated`, click `Run` and wait for `run-1`. Read `signals` from IndexedDB in the page: database `strain-wave`, store `trials`, key `["actuator", "run-1"]`. It equals the text of
     `lab/actuator/trials/half-path-simulated/signals.jsonl`.
  2. **An edited reducer.** Tune the wall to `1.5` and run. Then compare `run-1` with `half-path-simulated`: the Trials bench shows `half-path-swap (edited)`, and `wallMm` with `1.5` and `1.925`.
  3. **An edited control.** `Tune control`, set `frictionCoefficient` to `0.3`, and run. The bench Trials shows `frictionCoefficient` with both values, and the result of `run-1` is larger than `0.220`.
  4. **Responsive, and stoppable.** Set `passes` to `2000` and run. While it runs, `Stop` is shown, and 10 animation frames take less than 1 s. Click `Stop`: `Run` is back within 1 s, and there is no `run-1`.
  5. **Kept and deleted.** After a run, reload and open the actuator: `run-1` is listed. `Delete run-1` removes it, and after another reload it is still gone.
  6. **Not possible.** Set `passes` to `1.5`: `Run` is disabled, and the page says `passes must be a whole number of at least 1`.
  7. **Hardware.** Choose the procedure `involute-prototype`. There is no `Run`, and the region `Run on hardware` has `node tools/run-trial.ts lab/actuator/procedures/involute-prototype.md`. Change `pivotIn` to `4`: it shows the text of a procedure
     with `pivotIn: 4` instead.

**Verify**
```bash
mkdir -p build && nix develop -c npm run typecheck && ! nix develop -c npx vitest run accept/08d > build/08d.log 2>&1 && grep -q "no Run button" build/08d.log
```

- [ ] Done

### 2. From a selection to inputs

- In `src/lab/inputs.ts`, move the check of what is fitted to a function of its own that takes the control and the chosen names, and use it in `readInputs`.
- In `src/lab/selection.ts`, add `inputsOf`, and the actions `experiment` and `value`, per § Running and `experimentPanel`.
- Make `differences` write the name of an edited configuration as `<name> (edited)`. If both names are the same, it still lists the values that changed.
- Test all of it in `selection.test.ts` and `differences.test.ts`: the inputs of an unedited selection equal those `readInputs` gives for the same procedure, an edited one has `edited: true`, a part that isn't fitted throws as `readInputs` does, and
  changing the experiment keeps only the values that both have.

**Verify**
```bash
nix develop -c npm run typecheck && nix develop -c npx vitest run src/lab accept/05 accept/07
```

- [ ] Done

### 3. The worker

- `runTrial` gets its third argument, `onSample`, and `Trial.code` becomes optional, per § Running. Test in `src/lab/trial.test.ts` that `onSample` is called once per sample.
- Create `src/lab/run-messages.ts` and `src/run-worker.ts`. Everything that can throw is inside a `try`, whose `catch` posts `failed`.
- Add `src/run-worker.ts` to `entry` in `knip.json`. Give `Shell` the prop `createWorker`, and pass it from `src/main.tsx`.

**Verify**
```bash
nix develop -c bash -c 'npm run typecheck && npm run deps && npx vitest run src/lab accept/01b accept/07'
```

- [ ] Done

### 4. The runner

- Create `src/workspace/runner.ts`, per § Running.
- Test it in `src/workspace/runner.test.ts` with a stand-in worker, an object with `postMessage`, `terminate`, `onmessage` and `onerror`: progress is shown, `done` calls `onDone` with the inputs and `startedAt`, `stop` terminates and calls
  nothing, a message after `stop` is ignored, a second `run` while running does nothing, and `failed` and `onerror` both end in the state `failed` with the message.

**Verify**
```bash
nix develop -c npm run typecheck && nix develop -c npx vitest run src/workspace/runner.test.ts
```

- [ ] Done

### 5. Keep trials in the browser

- Create `src/workspace/trial-store.ts`, per § Running. Use IndexedDB directly, without a package. Open the database at the first call and keep it open.
- It has no unit test, because Node has no IndexedDB. The next tasks test it in Chromium.

**Verify**
```bash
nix develop -c npm run typecheck && nix develop -c npm run deps
```

- [ ] Done

### 6. Run from the Assembly bench

- Create `src/workspace/experiment-panel.tsx`, per `experimentPanel` in § Running, and put it between the parts and the display. `LabEntry` gains `assembly`. Leave `Run on hardware` to the next task.
- When a run is done, give it the next id, put it in the store, and add it to the list in `trials-panel.tsx`, which becomes the trials of `lab/` and those of the store.
- Give `trialsPanel` its `Delete` buttons, and `src/workspace/layout.ts` the action `close`, with a test.

**Verify**
```bash
nix develop -c bash -c 'npm run typecheck && npx vitest run src/workspace accept/08b accept/08c && npx vitest run accept/08d -t "same signals|edited|Responsive|Kept|Not possible"'
```

- [ ] Done

### 7. Hardware is run from the command line

- Add the region `Run on hardware` to the experiment panel. The text of a procedure comes from a pure function in `src/lab/selection.ts`: `procedureText(selection: Selection): string`. It writes the frontmatter with `stringify` from `yaml`, and a heading.
- Test in `selection.test.ts` that a file with that text, put in `procedures/` and chosen with the action `procedure`, gives the same selection back.

**Verify**
```bash
nix develop -c npm run typecheck && nix develop -c npx vitest run src/lab accept/08d
```

- [ ] Done

### 8. Consolidate and accept

No new features.

- Move the rest of `docs/workbench-interfaces.md` to `docs/interfaces.md`, corrected to match the code. Delete the file, and its links in `README.md` and `docs/ui.md`.
- In `docs/ui.md`, the planned outline is now the current one. Keep the notes under it that are about later work.
- `docs/shop-day.md`: say that the text for a procedure at another clamp position can be copied from the app.
- `README.md` § Trials: running in the browser, and that those trials stay in the browser.
- `.ralph/LESSONS.md`: port 4188 is taken, and a test that runs trials needs a new browser context.

**Verify**
```bash
tools/check && test ! -e docs/workbench-interfaces.md && ! grep -rq "workbench-interfaces" README.md docs src
```

- [ ] Done
