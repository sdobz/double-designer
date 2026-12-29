# Lab

One folder per assembly, kept as flat files apart from the application so they can move to their own repo. The words are defined in
[docs/manufacturing-workflow.md](../docs/manufacturing-workflow.md).

Rules:

- Nothing here imports code. The application and the test rig read these files, never the other way round.
- Values are in YAML frontmatter, with units in their names. The text below says why.
- A procedure names files without their folder or ending: `reducer: half-path-swap` is `parts/reducer/half-path-swap.md`.
- Conclusions aren't kept: run the study again. Decisions based on them go in the text of the file they changed.

| In `actuator/` | Holds |
|---|---|
| `assembly.md` | what goes in and comes out, and which parts it has |
| `parts/<part>/` | the configurations of each part. `variant` says which code implements it, where there is a choice |
| `control/` | the configurations of the control: `variant: simulated` or `variant: odrive` |
| `experiments/` | a setup and its steps, and the parameters they leave open |
| `procedures/` | an experiment's parameters filled in, with the parts and control to use |
| `trials/` | one folder per trial: `trial.json`, with a copy of every input, and `signals.jsonl` |
