# Lab

Descriptions of the physical and simulated work, kept as flat files apart from the application so they can move to their own repo. The words
are defined in [docs/manufacturing-workflow.md](../docs/manufacturing-workflow.md).

Rules:

- Nothing here imports code. Studies are code, in the application; what they conclude is kept here. The application and the test rig read these files, never the other way round.
- Files refer to each other by relative path.
- Configurations are Markdown. The frontmatter holds the parameters, with units in their names, and the text says why.

| Folder | Holds |
|---|---|
| `machines/` | what goes in and comes out, and the parts every build shares |
| `configurations/` | one set of a design's parameters, with reasons |
| `prototypes/`, `simulations/` | one build of a configuration, physical or digital |
| `assumptions/` | what a simulation has to guess |
| `fixtures/` | what a machine is tested with |
| `experiments/`, `procedures/` | a method, and the method filled in for one subject |
| `trials/` | one folder per trial: `procedure.md` as it was, `metadata.json`, and `signals.jsonl` |
| `conclusions/` | what a study found, printed by its tool |
