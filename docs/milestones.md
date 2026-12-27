# Milestones

The whole arc, kept minimal on purpose. Run it with `pi-ralph docs/milestones.md`; see `pi-ralph guide` for the format.
Each goal is planned only when it is next, against the code as it is by then. Boxes marked `- [!]` are yours.

Every plan follows `docs/design.md`: make room first, name what each task replaces, and consolidate before finishing.

## Validate: reproduce the existing design

### 01 — See an SDF
The thinnest path through the whole system: AST, scalar graph, TypeScript evaluator, canvas, pan and zoom.
Also sets up `tools/check`: types, tests, dependency direction and unused exports.
**Done when** two overlapping circles are in the browser, the overlap is red, and dragging one updates it.

- [x] Done → [01-see-an-sdf.md](../vibes/01-see-an-sdf.md)
  <!-- ralph: base=2b843ac3c54b5b6304b8d17d0b636ad7787b1eb3 -->

### Look at the circles
- [x] Drag one, zoom and pan. Is the red overlap exactly where the circles cross, and does it feel immediate?

### 02 — See the baseline gears
Involute teeth and polar repeat. Both gears, undeformed, from a design JSON file.
**Done when** FreeCAD's own outline points lie on our boundary within 0.005 mm.
**Unknown:** how closely FreeCAD's fitted curves follow a true involute.

- [!] Done
  BLOCKED: Should the gears replace the draggable circles in the app, with the milestone 01 acceptance test rewritten to check overlap, pan and zoom on the gears (dropping the drag check), or should the circles stay available as a second design file so that test keeps its current checks? I recommend replacing them, since `docs/design.md` says to replace rather than add beside.

### Look at the gears
- [!] Zoom in on a few teeth of each gear. Do the flanks, tips and roots match the FreeCAD design?

### 03 — Scrub the mechanism
Elliptical wave generator, flexed tooth placement, angle scrubber, and a zoomed view that follows one tooth.
**Done when** you can scrub a full revolution and find the overlap, and the estimate in `baseline.md` is confirmed or corrected.
**Unknown:** how to express arc-length placement in scalar operations. A short sine series is the likely answer.

- [ ] Done

### Look at the mechanism
- [!] Scrub a full revolution, then follow one tooth at high zoom. Does the motion look right, and is the overlap where `baseline.md` says?

### 04 — GLSL backend
Generate GLSL from the scalar graph.
**Done when** it matches TypeScript within a stated tolerance on the same points, and full-screen scrubbing is smooth.
**Unknown:** 32-bit precision at high zoom.

- [ ] Done

## Design: make a new spline

### 05 — Measure
Gap, overlap, tangency and sliding for a tooth pair, against angle. Plotted in the app, printed by a command-line tool.
**Done when** known cases (circles, a standard involute pair) give the right answers.

- [ ] Done

### Agree the vocabulary
- [!] With an agent, draft the principles file for the baseline in `docs/principles.md`: names, relations, angle ranges. 06 implements what it says.

### 06 — Principles
A file of principles, evaluated into residuals and drawn on the geometry.
**Done when** an agent can read a failure, change a parameter and see the residual improve, without a screenshot.
The vocabulary is `docs/principles.md`.

- [ ] Done

### Try a principle
- [!] Break one on purpose. Do the drawing and the numbers explain what is wrong?

### 07 — Derive the mating tooth
Sweep one tooth through its motion. What it never touches is the largest mate that cannot overlap. Offset it for clearance.
**Done when** the sweep of the baseline flexspline gives a circular spline that measures zero overlap.
**Unknown:** sweeping is a minimum over many angles, and may be too slow to run live. Spike first.

- [ ] Done

### 08 — A new spline
Human and agent, using 05-07.
**Done when** a design meets its principles and beats the baseline on the same measurements.

- [!] Yours to lead. Tick it when a design is chosen.

## Make it

### 09 — DXF export
Trace the boundary, fit lines and arcs, check each against the SDF, and split those outside tolerance. Keep corners sharp.
**Done when** the baseline opens in FreeCAD as a closed profile within tolerance. Needs only 02, so it can move earlier.

- [ ] Done

## Later

Text syntax for the AST. A direct graphics IR backend. Tooth bending, cup coning and load.
