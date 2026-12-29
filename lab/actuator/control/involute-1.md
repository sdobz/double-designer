---
variant: odrive
fitted: { motor: ri50, drive: odrive-micro, reducer: involute-printed }
horizontalRev: 0
raisingSign: 1
---

# The first printed actuator

Hardware, operated through an ODrive. `fitted` is what is really on the bench: a procedure that names other parts is refused.

Probably ABS throughout, including the bearing races, with steel balls and a light coat of automotive grease. The pieces are described in
[manufacturing-workflow.md](../../../docs/manufacturing-workflow.md) § The prototype.

`horizontalRev` is what the output encoder reads with the tube horizontal, and `raisingSign` is 1 if the reading grows as the weight rises, or
-1. **Both are placeholders** until the shop day. Building it again, or fitting another part, makes a new file.
