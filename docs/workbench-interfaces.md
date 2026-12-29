# Workbench interfaces

Names, signatures and behaviour of the workbenches in [ui.md](ui.md) § Planned outline, settled before they are built by milestones 08b, 08c and 08d. **When a
milestone is done, its sections move to [interfaces.md](interfaces.md),** corrected to match the code. This file goes when it is empty.

"The program" and "an assembly" are as in [assemblies.md](assemblies.md): nothing in `src/lab` or `src/workspace` may name a part, variant or value of the
actuator.

## Layout: `src/workspace/layout.ts` (08b)

Pure. Which benches are open, from left to right, and which of those are collapsed.

```ts
export type BenchId = "assemblies" | "assembly" | "configuration" | "trials";
export interface Layout { readonly open: readonly BenchId[]; readonly collapsed: readonly BenchId[] }
export type LayoutAction =
  | { kind: "openAssembly" }                                  // another assembly was put on the Assembly bench
  | { kind: "open"; bench: "configuration" | "trials" }
  | { kind: "toggle"; bench: BenchId };
export const initialLayout: Layout; // { open: ["assemblies"], collapsed: [] }
export function canToggle(layout: Layout, bench: BenchId): boolean;
export function reduceLayout(layout: Layout, action: LayoutAction): Layout;
```

The parent of `assembly` is `assemblies`. The parent of the other two is `assembly`.

- **A bench that isn't open** is added at the right, expanded. Its parent is expanded, and every other bench collapses. `assemblies` always collapses, even
  as the parent.
- **A bench that is open** is expanded. Nothing else changes.
- **`openAssembly`** first closes `configuration` and `trials`, which belonged to the old one, then does the above for `assembly`.
- **`canToggle`** is true for a collapsed bench, and for an expanded one if another is expanded too. `toggle` returns the same layout when it is false.

## Displays: `src/workspace/display.ts` (08b)

Replaces `study.ts`. `Slider` and `Readout` stay as they are.

```ts
export interface DisplayContent { readonly scene: Scene; readonly views: readonly View[]; readonly sliders: readonly Slider[] }
export interface Display<T> {
  readonly name: string;
  open(source: ReadonlySignal<T>): DisplayContent; // fresh state each time. Follows the source while its variants stay the same
}
```

A change of value only changes `scene.params`, so nothing is compiled again. A change of variant changes the shapes, so the display is opened again: see
`followVariants`.

## What an assembly supplies: `src/workspace/entry.ts` (08b)

```ts
export type Configurations = Readonly<Record<string, Configuration>>; // by slot
export interface AssemblyEntry {
  readonly name: string; // the title of its bench
  readonly display: Display<Configurations>;
  readonly lab: LabEntry | null; // null if it has nothing to choose or run, like Circles
}
export interface LabEntry {
  readonly id: string; // its folder in lab/
  readonly files: LabFiles;
  readonly variants: Readonly<Record<string, Readonly<Record<string, VariantEntry>>>>; // by slot, then variant
}
export interface VariantEntry { // what a variant's code adds to the Configuration bench. A configuration without one only gets number fields
  readonly fields: Readonly<Record<string, FieldInfo>>; // by path. A value that isn't here is labelled with its path, and has no slider
  check(fields: Fields): void; // throws an Error that says what is wrong
  readonly displays: readonly Display<Fields>[];
  checks(fields: Fields): readonly Check[]; // fast
  readonly slowChecks: readonly SlowCheck[];
}
export interface FieldInfo { readonly label: string; readonly min: number; readonly max: number; readonly step: number; readonly unit: string }
export interface Check { readonly label: string; readonly value: string } // with its unit
export interface SlowCheck {
  readonly label: string;
  run(fields: Fields): Generator<void, string>; // does about 20 ms of work between yields, and returns the value
}
```

`src/entries.ts` replaces `src/studies.ts`: `export const entries: readonly AssemblyEntry[] = [circles, actuator];`. Circles stays first,
because `accept/01b-shell.test.ts` reaches it with one Tab.

## Selections: `src/lab/selection.ts` (08b)

Pure. What is on the Assembly bench: a procedure, with the user's edits.

```ts
export type LabFiles = Readonly<Record<string, string>>; // the text of each .md file, by its path inside the assembly's folder
export interface Selection {
  readonly names: Readonly<Record<string, string>>; // the chosen configuration, by slot
  readonly drafts: Readonly<Record<string, Fields>>; // edited values, by "<slot>/<name>"
  readonly experiment: string | null;
  readonly values: Fields; // the experiment's parameters
}
export type SelectionAction =
  | { kind: "choose"; slot: string; name: string }
  | { kind: "edit"; slot: string; path: string; value: number } // of the chosen configuration
  | { kind: "discard"; slot: string }
  | { kind: "procedure"; name: string };
export function slotsOf(files: LabFiles): readonly string[];
export function optionsOf(files: LabFiles, slot: string): readonly Configuration[]; // as in the files, sorted by name
export function chosen(files: LabFiles, selection: Selection, slot: string): Configuration;
export function procedureNames(files: LabFiles): readonly string[]; // sorted
export function initialSelection(files: LabFiles): Selection;
export function reduceSelection(files: LabFiles, selection: Selection, action: SelectionAction): Selection;
export function parseSelection(files: LabFiles, json: string | null): Selection;
export function numbersIn(fields: Fields): readonly { readonly path: string; readonly value: number }[];
```

- **A slot** is the folder that configurations are chosen from: `parts/<part>` for each part in `assembly.md`, in that order, then `control`. For the
  actuator: `parts/motor`, `parts/drive`, `parts/reducer`, `control`.
- **`chosen`** returns the draft if there is one, with `edited: true`. `Configuration` in `inputs.ts` gains `readonly edited?: true`.
- **`edit`** makes or changes a draft. If every value is then the same as in the file, the draft is removed.
- **`procedure`** takes the names, experiment and values from a file in `procedures/`. **Drafts are kept,** so no work is lost.
- **`initialSelection`** is the first procedure by name. If there is none: the first option of every slot, `experiment: null` and `values: {}`.
- **`parseSelection`** returns the initial selection if the text is null, isn't JSON, has another shape, or chooses a file that doesn't exist. A draft of a
  file that doesn't exist is dropped.
- **`numbersIn`** lists every number in nested fields, in the order of the file, with paths such as `flexspline.teeth`. Text and lists are left out.
- **`bodyOf(text)`** in `markdown.ts` returns what follows the frontmatter, trimmed.

## The state of the Assembly bench: `src/workspace/bench-state.ts` (08b)

```ts
export interface BenchState {
  readonly lab: LabEntry;
  readonly selection: ReadonlySignal<Selection>;
  readonly shown: ReadonlySignal<Configurations>; // what the displays and checks use
  readonly problems: ReadonlySignal<Readonly<Record<string, string>>>; // why the chosen configuration can't be shown, by slot
  dispatch(action: SelectionAction): void;
}
export function createBenchState(lab: LabEntry, storage: Pick<Storage, "getItem" | "setItem">): BenchState;
export function variantsKey(configurations: Configurations): string; // changes when the variant of any slot does
export function followVariants(source: ReadonlySignal<Configurations>): ReadonlySignal<Configurations>;
```

- **Storage:** the selection as JSON, under `strain-wave/<lab.id>/selection`. Read once with `parseSelection`, and written after every dispatch.
- **`shown`:** `chosen` for every slot, if the variant's `check` passes, or there is no `VariantEntry`. If it throws, the message goes in `problems`, and `shown` keeps
  what it had for that slot, if that has the same name. Otherwise it is the configuration as in the file.
- **`followVariants`** is given to a display, which must never see another variant. It follows the source while the variants are the ones it started with, and
  then keeps its last value:

  ```ts
  const key = variantsKey(source.peek());
  let last = source.peek();
  return computed(() => {
    if (variantsKey(source.value) === key) last = source.value;
    return last;
  });
  ```

## The benches: `src/workspace/` (08b)

New context keys in `needs.ts`: `entries`, `openAssembly`, `entry`, `bench` (a `BenchState`), `tune` (`(slot: string) => void`) and `slot`. `studies`, `openStudy` and `study` go.

`Shell` takes `{ entries }`. It keeps the layout, the entry on the Assembly bench, its `BenchState`, and the slot being tuned. Choosing the entry that is already
open keeps its state. Every column is the same `Column` as today.

| Bench | Title of its column | Mounted when |
|---|---|---|
| `assemblies` | `Assemblies` | always |
| `assembly` | the entry's `name` | an entry is open |
| `configuration` | `Configuration` | `tune` was used |
| `trials` | `Trials` | 08c |

### Assembly bench

- **`partsPanel`,** only if the entry has a `lab`. A `<div class="parts">` with a row for each slot. A slot's label is the last word of its path, with a capital: `Reducer`.
  - `<select aria-label="Reducer">` with an option for each configuration. If the options have more than one variant, they are in an `<optgroup>` for each.
  - If edited: `<span class="edited">edited</span>`, and a button with the text `Discard` and `aria-label="Discard reducer edits"`.
  - A button with the text `Tune` and `aria-label="Tune reducer"`.
  - The slot's problem, if any, as `<p role="alert">`.
- **The display** under it, as the study is shown today: views side by side, sliders under them. It is keyed by `variantsKey(shown)`, and opened with
  `followVariants(shown)`.

### Configuration bench

It shows the configuration chosen for `slot`, and follows if another is chosen on the Assembly bench. From the top:

- **A heading:** `<h2>Reducer: half-path-swap</h2>`, with the edited mark and Discard as above.
- **The display:** if the variant has several, a button for each, with `aria-pressed`. The first one is open at first. Keyed by slot, variant and display name. A
  display of `Fields` is opened with a computed signal of `followVariants(shown).value[slot].fields`.
- **`valuesPanel`:** a row for each of `numbersIn` of the chosen configuration. With a `FieldInfo`: its label, a range input, a number input and the unit. Without:
  the path as the label, and a number input. Both inputs have the label as `aria-label`. The number input has `step="any"`, shows the value in full, and may go beyond
  the slider's range. Input that isn't a finite number is ignored.
- **`checksPanel`,** only if there is a `VariantEntry`: a `<dl class="readouts" aria-label="Checks">` of `checks(shown)`, then the slow checks.
- **`whyPanel`:** `<section aria-label="Why">` with `bodyOf` the file in a `<pre>`.

**Slow checks** start when the shown values haven't changed for 300 ms. The panel calls `next()` once per `setTimeout(…, 0)`, so the page stays responsive, and shows
`…` until the value is there. A change or unmounting abandons the generator.

## The actuator's side (08b)

- **`src/assemblies/actuator/files.ts`,** the only place that knows where the files are. It works in the browser and in vitest, but not in plain Node, so **`tools/` must
  not import it.** The keys of `import.meta.glob` start with `/lab/actuator/`, which is removed:

  ```ts
  const found = import.meta.glob<string>("/lab/actuator/**/*.md", { query: "?raw", import: "default", eager: true });
  ```
- **`src/assemblies/actuator/reducer/variants.ts`** exports `reducerVariants: Record<"involute" | "half-path", VariantEntry>`. The scenes come from `studies.ts`, which it replaces.
- **`src/assemblies/actuator/entry.ts`** exports `actuator: AssemblyEntry`. Its display opens the first display of the reducer's variant, with both views.

| | Involute | Half path |
|---|---|---|
| `fields` | none | the table below |
| `check` | `parseInvolute` | `halfPathDesign`, then the limits below |
| Displays | `In motion`, as the Strain wave study. `At rest`, as the Gears study | `In motion`, as the Half-path tooth study |
| `checks` | `Reduction` | `Reduction`, and the other readouts of the Half-path tooth study with their labels |
| `slowChecks` | `Largest overlap`, with `toothOverlap` | `Largest overlap`, with `halfPathOverlap` |

- On the Configuration bench, `In motion` shows only the view named `Tooth`. The Assembly bench shows both.
- **Reduction** is `<teeth / 2 + 1>:1`, because the cup is fixed. For 72 teeth: `37:1`. The study said 36:1, for a fixed ring.
- **Largest overlap** is the largest value over 0 to 90° in steps of 1°, with a `yield` after each. Above 0: `0.058 mm at 60°`. Otherwise: `none, 0.082 mm clear`. Those are
  the values for `involute-printed` and `half-path-swap`.

| Path | Label | Min | Max | Step | Unit |
|---|---|---|---|---|---|
| `teeth` | Flexspline teeth | 60 | 120 | 2 | |
| `displacement` | Displacement | 0.6 | 1 | 0.01 | ` m` |
| `contactEndDeg` | Contact ends at | 35 | 60 | 1 | `°` |
| `engagement` | Engagement | 0.8 | 1.6 | 0.05 | ` m` |
| `clearanceMm` | Clearance per side | 0 | 0.3 | 0.005 | ` mm` |
| `wallMm` | Wall under teeth | 0.4 | 2.4 | 0.005 | ` mm` |
| `wheelTipMm` | Wheel tip radius | 0.1 | 0.5 | 0.05 | ` mm` |

**Limits of the half path.** `halfPathTooth` doesn't check anything: it gives finite numbers even for a negative wall. So `check` does, in this order:

| Rule | Message |
|---|---|
| `teeth` is an even whole number of at least 12 | `teeth must be an even whole number of at least 12` |
| `displacement`, `engagement` and `wallMm` are above 0 | `<name> must be above 0` |
| `clearanceMm` and `wheelTipMm` are at least 0 | `<name> must be at least 0` |
| `contactEndDeg` is from 10 to 90 | `contactEndDeg must be from 10 to 90` |
| every number in `halfPathTooth(…).params` is finite | `these values give no tooth` |

The ranges of the sliders were tried with the GLSL acceptance test, and pass it.

## Studies of trials: `src/lab/study.ts` (08c)

```ts
export interface Measurement { readonly summary: Summary; readonly notes: readonly { readonly label: string; readonly value: string }[] }
export interface TrialStudy {
  readonly name: string; // "Friction loss"
  readonly unit: string; // "N·m"
  readonly rounding: number; // for compare
  measure(inputs: Inputs, samples: readonly Sample[]): Measurement; // throws an Error that says why the trial doesn't fit
}
export interface Plot {
  readonly name: string;
  readonly x: Axis;
  readonly y: Axis;
}
export interface Axis { readonly label: string; of(sample: Sample): number }
export function groupRepeats<T extends { readonly trial: Trial }>(trials: readonly T[]): readonly (readonly T[])[];
```

- **`groupRepeats`** puts trials whose inputs have no `differences` together, in the order they first appear.
- `trial.ts` gains `samplesToText(samples): string` and `samplesFromText(text): Sample[]`, for `signals.jsonl`. They replace the code in `tools/run-trial.ts` and `tools/lab-files.ts`,
  and numbers are still rounded to 5 decimals.
- `LabEntry` gains `studies: readonly TrialStudy[]`, `plots: readonly Plot[]` and `trials: readonly StoredTrial[]`:

  ```ts
  export interface StoredTrial { // src/workspace/stored-trial.ts
    readonly id: string; // the name of its folder
    readonly origin: "lab" | "browser";
    readonly trial: Trial;
    samples(): Promise<readonly Sample[]>; // read at the first call, and kept
  }
  ```
- **The actuator's:** `src/assemblies/actuator/friction-study.ts` exports `frictionStudy: TrialStudy`, whose rounding is 1e-4 and whose one note is `Weight`. `plots.ts` exports two: `Position over time` (`Time, s`; `Position, °`)
  and `Current against position` (`Position, °`; `Motor current, A`).

## Restoring inputs: `src/lab/selection.ts` (08c)

A new action, `{ kind: "restore"; inputs: Inputs }`, puts a trial's inputs on the Assembly bench. Names, experiment and values come from the inputs. If a configuration's
fields differ from its file, they become its draft, and if they don't, its draft is removed. If a file doesn't exist any more, it throws `there is no
parts/reducer/<name>.md any more`, and nothing changes.

## Trials: `src/workspace/` (08c)

**`trialsPanel`,** on the Assembly bench under the display, only if the entry has a `lab`. A `<section aria-label="Trials list">` with a row for each trial, newest first by
`startedAt`: a checkbox with the trial's `id` as `aria-label`, the id, the name of each configuration that isn't the same in every trial of the list, and the first study's
result, such as `0.220 N·m`. The result is `…` while samples load, and `—` if the trial doesn't fit or didn't complete. A button under the list, disabled with nothing
ticked, says `Open` for one trial and `Compare` for more.

**The Trials bench** keeps the trials it was opened with, whatever is ticked afterwards, until the button is used again. Context key: `chosenTrials`. It names trials A, B, C…
in the order of the list, and each has a colour from `["#1f77b4", "#d62728", "#2ca02c", "#9467bd", "#ff7f0e", "#8c564b"]`, repeated if there are more. From the top:

- **`plotsPanel`:** an `<svg role="img" aria-label="<plot name>">` for each plot, with one `<path>` per trial in its colour, the axis labels, and round numbers along both axes. The scale
  fits all the trials.
- **`trialStudyPanel`,** one per study. A table with a row for each group from `groupRepeats`: the letters of its trials, passes, mean and spread to 4 decimals with the unit, and
  the notes. If there are exactly two groups, a sentence follows: `A is lower by 0.0306 N·m, 12%.`, or `No clear difference.` The percentage is of the larger mean. A trial that doesn't fit is
  listed under the table with the reason.
- **`inputsPanel`:** for one group, every input. For more, what differs between the first group and each other one, as `reducer: half-path-swap → involute-printed`. If two groups differ in more
  than one thing: `3 inputs differ, so the cause isn't clear.` For every trial, a button `Use A's inputs`, which dispatches `restore`. If that throws, the message is
  shown as an alert.

## Running: `src/lab/` and `src/run-worker.ts` (08d)

```ts
// selection.ts
export function inputsOf(files: LabFiles, selection: Selection): Inputs; // throws if no experiment is chosen, or a part isn't the one fitted
// trial.ts: a third argument for runTrial, called after each sample
runTrial(procedure, control, onSample?: (sample: Sample<C, R>) => void)
// run-messages.ts
export interface RunRequest { readonly assembly: string; readonly inputs: Inputs } // the id of the assembly
export type RunMessage =
  | { kind: "progress"; phase: string; pass: number }
  | { kind: "done"; status: "completed" | "stopped"; reason?: string; signals: string } // from samplesToText
  | { kind: "failed"; message: string }; // it never started
```

- **`inputsOf`** shares the check of what is fitted with `readInputs`: move it to a function in `inputs.ts` that both call.
- **`src/run-worker.ts`** runs one request and stays outside `src/workspace`, because it lists the assemblies by id: `const assemblies = { actuator }`. It uses `assembly.simulate`, and posts progress
  when the phase or pass changes.
- **`Shell` gains a prop,** `createWorker: () => Worker`, which `main.tsx` gives as
  `() => new Worker(new URL("./run-worker.ts", import.meta.url), { type: "module" })`.
- **`Trial.code` becomes optional.** The browser doesn't know the commit, so it leaves it out, and the inputs panel then says `Code: not recorded`.
- **An edited configuration** is stored with `edited: true`, and `differences` writes its name as `half-path-swap (edited)`.

```ts
// src/workspace/runner.ts
export type RunState = { kind: "idle" } | { kind: "running"; phase: string; pass: number } | { kind: "failed"; message: string };
export interface Runner { readonly state: ReadonlySignal<RunState>; run(inputs: Inputs): void; stop(): void }
export function createRunner(assembly: string, createWorker: () => Worker, onDone: (trial: Trial, signals: string) => void): Runner;
```

- **Every run has its own worker,** terminated when it is done, failed or stopped. Stopping keeps no trial. A trial that ended by itself with a reason is kept, with
  `status: "stopped"`. A second run can't start while one is running.

```ts
// src/workspace/trial-store.ts: IndexedDB, database "strain-wave", object store "trials", key path ["assembly", "id"]
interface TrialRecord { readonly assembly: string; readonly id: string; readonly trial: Trial; readonly signals: string }
export function listTrials(assembly: string): Promise<readonly TrialRecord[]>;
export function putTrial(record: TrialRecord): Promise<void>;
export function deleteTrial(assembly: string, id: string): Promise<void>;
```

- **Ids** are `run-1`, `run-2`…, one more than the highest there is.
- If the store can't be opened, runs still work, and the list says `Trials can't be kept: <reason>`.

**`experimentPanel`,** on the Assembly bench between the parts and the display, only if the entry has a `lab`:

- `<select aria-label="Procedure">` with the saved procedures and `(none)`. It shows a procedure's name while the selection has its names, experiment and values, and no
  chosen configuration is edited. Choosing one dispatches `procedure`.
- `<select aria-label="Experiment">`, and a number input for each of its parameters, labelled with the parameter's name. New actions in `selection.ts`:
  `{ kind: "experiment"; name }`, which keeps the values both experiments have and leaves the rest out, and `{ kind: "value"; name; value }`.
- A `Run` button, or while running `Stop` and the phase and pass. It is disabled if there are `problems`, or `inputsOf` or `fillIn` throws, with the message beside it. `fillIn`
  needs the assembly, so `LabEntry` gains `assembly: Assembly`.
- **If the control isn't simulated,** there is no Run button. A `<section aria-label="Run on hardware">` says to run it from the command line. If the selection is a saved
  procedure, it shows `node tools/run-trial.ts lab/<id>/procedures/<name>.md lab/<id>/trials/<new name>`. If not, it says to save one first, and shows the text for the file. If a
  configuration is edited, it says that hardware can't run edited configurations.

**`trialsPanel`** lists the trials of the store with those of `lab/`. Those from the browser have a button `Delete` with `aria-label="Delete run-1"`. A layout action `{ kind: "close"; bench: "trials" }` closes the
Trials bench if a trial on it is deleted. If nothing else is expanded, `assembly` expands.
