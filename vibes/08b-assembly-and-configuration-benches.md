# 08b — The Assembly and Configuration benches

Choose what the actuator is made of on one bench, and tune a reducer on another. Why it looks this way is in [ui.md](../docs/ui.md) § Workbenches and § Planned outline.
**Every name, signature, label and rule is settled in [workbench-interfaces.md](../docs/workbench-interfaces.md),** in the sections marked 08b. Tasks point at a section: read all
of it, and don't invent names.

The program must not know the actuator: nothing in `src/lab` or `src/workspace` names a part, variant or value of it. See [assemblies.md](../docs/assemblies.md).

The new benches are built beside the old studies, which stay until every test of theirs has moved. `tools/check` fails on unused exports and on the acceptance test until the
last tasks, so earlier tasks don't run it. `npx` needs the dev shell: `nix develop -c ...`.

Not in this milestone: trials, running anything, saving to `lab/`, the choice of experiment.

### 1. Acceptance test

It must fail now, and only because the benches are missing.

- Create `accept/08b-benches.test.ts`. Copy the setup and the helpers `frames` and `picture` from `accept/04b-half-path.test.ts`, with port 4186. `picture` takes the name of a bench
  as well, and looks for the canvas inside it: `section[aria-label="<bench>"] canvas[aria-label="Tooth"]`.
- `beforeEach` opens a new page. If there is no region `Assemblies`, throw `no Assemblies workspace`. Then click the button `Actuator` in it.
- Write these tests. `bench(name)` is `page.getByRole("region", { name, exact: true })`:
  1. **Dropdowns.** On `Actuator`, the comboboxes `Motor`, `Drive`, `Reducer` and `Control` have the values `ri50`, `odrive-micro`, `half-path-swap` and `abs-greased`. `Reducer` has the options
     `half-path-proposed`, `half-path-swap` and `involute-printed`.
  2. **Swapping.** Choosing `involute-printed` changes the picture of `Actuator`, and no region `Configuration` opens.
  3. **Tuning.** Click `Tune reducer`. `Configuration` opens beside `Actuator`, both expanded, and `Assemblies` is collapsed. Fill the slider `Wall under teeth` with `1`. The
     picture of `Actuator` changes, and the text `edited` is on both benches. The spinbutton `Wall under teeth` has the value `1`.
  4. **Reload.** After such an edit, reload and click `Actuator`: `edited` is shown, and after `Tune reducer` the wall is still `1`. Collapse and expand `Configuration`: still `1`.
  5. **Discard.** `Discard reducer edits` on `Actuator` brings back the picture from before the edit, the wall `1.925`, and no `edited`.
  6. **An impossible value.** With `involute-printed`, fill the spinbutton `flexspline.tipDiameterMm` with `60`. An alert says `flexspline.tipDiameterMm must be larger than rootDiameterMm`, and the
     picture stays. Fill in `74`: the alert and `edited` are gone.
  7. **Checks.** For `half-path-swap`, the list `Checks` shows `Reduction` as `37:1`, and `Largest overlap` becomes `none, 0.082 mm clear` within 20 s.
  8. **Keyboard.** Focus the combobox `Reducer` and press `ArrowDown`: its value changes. Tab to `Tune reducer` and press `Enter`: `Configuration` opens.
  9. **Circles.** Click `Circles` in `Assemblies`, after expanding it. `Actuator` and `Configuration` are gone, `Circles` has one canvas, and no combobox.

**Verify**
```bash
mkdir -p build && nix develop -c npm run typecheck && ! nix develop -c npx vitest run accept/08b > build/08b.log 2>&1 && grep -q "no Assemblies workspace" build/08b.log
```

- [ ] Done

### 2. Make room: a layout for any number of benches

No change in what the user sees.

- Replace the contents of `src/workspace/layout.ts`, per § Layout. Rewrite `src/workspace/layout.test.ts` for it, with a test for each rule in that section, and one that no action ever leaves
  every bench collapsed.
- The layout no longer holds the study. In `src/workspace/shell.tsx`, keep the open study in a `useState`, and use the benches `assemblies` and `assembly` for the two columns.
  Choosing another study dispatches `openAssembly`.
- `accept/01b-shell.test.ts` must pass without changes.

**Verify**
```bash
nix develop -c npm run typecheck && nix develop -c npx vitest run src/workspace/layout.test.ts accept/01 accept/01b accept/02
```

- [ ] Done

### 3. Make room: assemblies instead of studies

- Create `src/workspace/display.ts` and `src/workspace/entry.ts`, per § Displays and § What an assembly supplies. Move `Slider` and `Readout` there from `src/workspace/study.ts`, and delete that file.
  **For now `DisplayContent` also has `readonly readouts?: readonly Readout[]`,** which only the old half-path study uses. Task 14 removes it.
- `LabEntry` needs `LabFiles`, which is `Readonly<Record<string, string>>`. Create `src/lab/selection.ts` with only that type.
- Create `src/entries.ts` with four entries in this order: Circles, Gears, Strain wave, Half-path tooth. Each has `lab: null`, and a display that ignores its source. Delete `src/studies.ts`.
  Update `src/main.tsx`, the study files, `src/assemblies/circles/study.test.ts` and `.dependency-cruiser.cjs`'s comment.
- `src/workspace/study-list.tsx` becomes `assembly-list.tsx`, whose panel is `AssemblyList`. Context keys are per § The benches. `Shell` takes `{ entries }`, and the first column is titled
  `Assemblies`.
- In `accept/`, replace `Design Selection` by `Assemblies`, and make `accept/studies.ts` and `accept/04-glsl.test.ts` open entries. Change nothing else there.

**Verify**
```bash
nix develop -c bash -c 'npm run typecheck && npm test && npm run deps && npx vitest run accept/01 accept/01b accept/02 accept/03 accept/04' && test ! -e src/studies.ts && ! grep -rq "Design Selection" src accept
```

- [ ] Done

### 4. Selections

- Write the rest of `src/lab/selection.ts` per § Selections, `bodyOf` in `src/lab/markdown.ts`, and `edited?: true` in `Configuration` in `src/lab/inputs.ts`.
- To compare fields, export a function `sameFields(a: Fields, b: Fields): boolean` from `src/lab/differences.ts`, built on `changedValues`, which exists there.
- Never change a selection in place: return a new one.

Not here: `restore`, `experiment`, `value` and `inputsOf`, which belong to later milestones. The tests are the next task.

**Verify**
```bash
nix develop -c npm run typecheck && nix develop -c npm run deps
```

- [ ] Done

### 5. Test the selections

- Create `src/lab/selection.test.ts`. Use a small made-up set of files with an `assembly.md` of two parts, as `src/lab/inputs.test.ts` does. **Don't read `lab/`.**
- One test for each rule in the list under § Selections: slots in order, options sorted, a draft marked `edited`, a draft that goes away when edited back, a draft kept when another configuration or
  procedure is chosen, nested paths in `edit` and `numbersIn`, the initial selection with and without procedures, and each case where `parseSelection` falls back.
- Fix `src/lab/selection.ts` where a test shows that it breaks a rule.

**Verify**
```bash
nix develop -c npm run typecheck && nix develop -c npx vitest run src/lab
```

- [ ] Done

### 6. The proposed tooth becomes a configuration

- Create `lab/actuator/parts/reducer/half-path-proposed.md` with `variant: half-path` and the seven values of `proposedTooth` in `src/assemblies/actuator/reducer/half-path.ts`. Give the reasons in a few
  lines from `docs/flex-spline-geometry.md`, and link to it as `half-path-swap.md` does.
- Export `halfPathDesign(fields: Fields): HalfPathDesign` from `half-path.ts`, taking the code from `gearPair` in `configuration.ts`, which then uses it.
- Delete `proposedTooth`. `tools/actuator/half-path.ts` and the study read the file instead: the tool with `readLab`, the study with `?raw`, as it reads `involute-printed.md`. `half-path.test.ts` keeps the
  values as a constant of its own.

**Verify**
```bash
nix develop -c bash -c 'npm run typecheck && npx vitest run src/assemblies accept/04b accept/05' && ! grep -rq proposedTooth src tools
```

- [ ] Done

### 7. What the reducer's variants supply

- Create `src/assemblies/actuator/reducer/variants.ts`, per § The actuator's side: `reducerVariants` with fields, checks, slow checks and displays for both variants.
- The displays are the three studies of `studies.ts`, but their parameters come from the `source` signal instead of sliders. Only the slider `Wave generator angle` remains. **Copy the scenes
  now, and leave `studies.ts` alone:** task 14 deletes it.
- Export a function that opens a variant's `In motion` with both views, for the Assembly bench. The one in `displays` keeps only the view `Tooth`.
- Create `src/assemblies/actuator/reducer/variants.test.ts`: with the fields of `involute-printed.md`, `half-path-swap.md` and `half-path-proposed.md` read by `readFileSync`, `check` passes, every field in the table exists
  in both half-path files and is within its range, `Reduction` is `37:1`, and changing a value of the source changes `scene.params` but not `scene.solids`. `Largest overlap` is
  `0.058 mm at 60°` for the involute and `none, 0.082 mm clear` for the swap. `check` refuses each limit of the half path with its message: try `teeth` -4 and 73, `displacement` 0, `wallMm` -5, `clearanceMm` -0.1 and `contactEndDeg` 200.

**Verify**
```bash
nix develop -c npm run typecheck && nix develop -c npx vitest run src/assemblies/actuator/reducer/variants.test.ts
```

- [ ] Done

### 8. The state of the Assembly bench

- Create `src/workspace/bench-state.ts`, per § The state of the Assembly bench.
- Create `src/workspace/bench-state.test.ts` with made-up files and one made-up variant whose `check` refuses negative numbers. Test: the selection is written to a stand-in storage and read back by a second state;
  a refused edit leaves `shown` and fills `problems`; a refused draft read from storage shows the file's values; choosing another configuration clears the problem; and `followVariants` follows a value
  but not a variant.

**Verify**
```bash
nix develop -c npm run typecheck && nix develop -c npx vitest run src/workspace
```

- [ ] Done

### 9. The Assembly bench

- Create `src/assemblies/actuator/files.ts` and `src/assemblies/actuator/entry.ts`, per § The actuator's side. Put the actuator second in `src/entries.ts`, after Circles and before the three old studies.
- Create `src/workspace/parts-panel.tsx`, and make the Assembly column show it above the display, per § The benches and § Assembly bench. The bench's own component goes in `src/workspace/assembly-bench.tsx`, so that
  `shell.tsx` keeps only the columns.
- `Tune` calls `tune`, which may do nothing yet.
- Styles are in `index.html`: `.parts` is a grid with columns `max-content minmax(0, 24em) max-content max-content max-content` and a gap of 8px.

**Verify**
```bash
nix develop -c bash -c 'npm run typecheck && npm run deps && npx vitest run accept/01 accept/01b && npx vitest run accept/08b -t "Dropdowns|Swapping"'
```

- [ ] Done

### 10. The Configuration bench

- Create `src/workspace/configuration-bench.tsx`, `values-panel.tsx` and `why-panel.tsx`, per § Configuration bench. `tune` opens the bench. Leave the checks to the next task.
- Styles: the bench is a column with full height. The views have `flex: 1 1 0` and `min-height: 240px`. Everything under them is in one `<div class="tools">` with `overflow: auto` and `max-height: 50%`.
  The `<pre>` has `white-space: pre-wrap`.
- A range input can't show every value, so never write its rounded value back: only dispatch `edit` from an input event.

**Verify**
```bash
nix develop -c bash -c 'npm run typecheck && npm run deps && npx vitest run accept/08b -t "Tuning|Reload|Discard|impossible|Keyboard|Circles"'
```

- [ ] Done

### 11. Checks

- Create `src/workspace/checks-panel.tsx`, per § Configuration bench. It replaces nothing yet.
- Test it in the browser only: the acceptance test covers it. While `Largest overlap` is being worked out, dragging a slider must still move the picture.

**Verify**
```bash
nix develop -c npm run typecheck && nix develop -c npx vitest run accept/08b
```

- [ ] Done

### 12. Move the tests of the gears and the strain wave

The old studies are about to go. What their tests check must still be checked, on the benches.

- `accept/studies.ts` becomes `accept/displays.ts`. `openDisplay(vite, reducer, name)` opens a display of the reducer's variant, with a signal of the fields of `lab/actuator/parts/reducer/<reducer>.md`.
  `solidFields` stays.
- `accept/02-baseline-gears.test.ts`: `Gears` becomes the display `At rest` of `involute-printed` on the Configuration bench. There are more canvases now, so find it inside that bench. Collapse the Assembly bench, make
  the page wide enough for a canvas of at least 800 px, and read pixels relative to its centre: (400, 300) becomes (0, 0) and (767, 300) becomes (367, 0).
- `accept/03-strain-wave.test.ts`: `Strain wave` becomes the Assembly bench of the actuator with `involute-printed`. The last test's switch to `Gears` becomes a switch to `Circles`.
- **Keep every expected value and tolerance.** `-t` names and helper functions may change.

**Verify**
```bash
nix develop -c npm run typecheck && nix develop -c npx vitest run accept/02 accept/03 && ! grep -Eq '"(Gears|Strain wave)"' accept/02-*.ts accept/03-*.ts
```

- [ ] Done

### 13. Move the tests of the half path and the shaders

- `accept/04b-half-path.test.ts`: use the Configuration bench with `half-path-proposed`. The numbers are in `Checks`. The two reductions become `37:1` and `51:1`, because the cup is fixed: this is the only expected
  value that changes. The list of sliders to move stays, and each one is moved back by its number field.
- `accept/04-glsl.test.ts`: compare Circles, and every display of every reducer variant, with the fields of `involute-printed` and `half-path-proposed`. For the half path, also move every field that has a `FieldInfo` from `min` to `max`, as the
  sliders are now. `report.length` stays 10, and the tolerance stays.
- The other two tests of that file use `Strain wave` and `Gears`: use the actuator with `involute-printed`, and Circles followed by the actuator.

**Verify**
```bash
nix develop -c npm run typecheck && nix develop -c npx vitest run accept/04 accept/04b && ! grep -Eq '"(Gears|Strain wave|Half-path tooth)"' accept/04*.ts
```

- [ ] Done

### 14. Delete the old studies

- Delete `src/assemblies/actuator/reducer/studies.ts`, its three entries in `src/entries.ts`, and `readouts` in `DisplayContent`. The checks panel may use `readouts-panel.tsx`; if it doesn't, delete that too.
- Remove context keys, styles and exports that nothing uses.

**Verify**
```bash
tools/check && test ! -e src/assemblies/actuator/reducer/studies.ts
```

- [ ] Done

### 15. Consolidate and accept

No new features.

- Move the sections of `docs/workbench-interfaces.md` marked 08b to `docs/interfaces.md`, in place of § Studies and § Workspace, and what is the actuator's to `docs/reducer-interfaces.md`. Correct them to match the
  code.
- In `docs/ui.md`, § Current outline becomes the benches that exist now, and § Planned outline keeps what is left. § One application talks about entries and displays instead of studies.
- Bring `docs/architecture.md`, `docs/design.md` and `docs/assemblies.md` up to date with `src/entries.ts`. `docs/design.md`'s dependency direction gains that `src/workspace` may import `src/lab`.
- `docs/flex-spline-geometry.md` and `docs/baseline.md`: where they say the reduction is 36:1, say that it is 37:1 with the cup fixed.
- `.ralph/LESSONS.md`: the app opens on `Assemblies`, and the same canvas name may be on two benches, so look inside a region. Ports up to 4186 are taken. Conclusions are no longer kept in `lab/`.
- Check that the program doesn't know the actuator: search `src/lab` and `src/workspace` for `reducer`, `teeth`, `motor` and `half-path`. Only tests and comments may have them.

**Verify**
```bash
tools/check && ! grep -q "(08b)" docs/workbench-interfaces.md && grep -q "entries.ts" docs/interfaces.md && ! grep -rnE "teeth|half-path|involute" src/workspace src/lab --include=*.ts --include=*.tsx --exclude=*.test.ts --exclude=differences.ts
```

- [ ] Done
