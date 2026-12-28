# Lab

Descriptions of the physical and simulated work, kept as flat files apart from the application so they can move to their own repo. The words
are defined in [docs/manufacturing-workflow.md](../docs/manufacturing-workflow.md).

Rules:

- Nothing here imports code. Studies are code, in the application; what they conclude is kept here. The application and the test rig read these files, never the other way round.
- Files refer to each other by relative path.
- Configurations are Markdown. The frontmatter holds the parameters, with units in their names, and the text says why.

| Folder | Holds | |
|---|---|---|
| `configurations/` | one file per configuration | started; not read by the app yet |
| `machines/`, `prototypes/`, `experiments/`, `procedures/`, `conclusions/` | one Markdown file each | to come |
| `trials/` | one folder per trial: `metadata.json`, `signals.jsonl`, and copies of the procedure and the drive's settings | to come |
