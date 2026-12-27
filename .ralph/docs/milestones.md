# Record: docs/milestones.md

## Task: 01-see-an-sdf

### Planned: vibes/01-see-an-sdf.md
The acceptance test is written first and drives the real app in Chromium. The SDF core, renderer and app are then built in small tasks against docs/interfaces.md, with each disc's position and radius as parameters, so dragging never recompiles. tools/check comes in once the SDF core has tests, and the last task adds the acceptance test to it so later milestones keep running it.
