# Milestones

The whole arc, kept minimal on purpose. When a milestone is next, it is expanded into a `pi-ralph` checklist at
`vibes/NN-name.md` (see `pi-ralph guide`), using what the previous ones taught us. Do not expand further ahead than that.

Every checklist has the same outline, so that code gets reshaped rather than only added to (see `docs/design.md`):

1. **Make room.** Read the code this milestone touches. If the change has no clean place to go, refactor first, with no change
   in behaviour. Skip it if nothing needs moving, and say so.
2. **Build**, one artifact per task. Each task names what it replaces, as well as what it creates.
3. **Consolidate.** Delete what was superseded, merge duplicates, inline abstractions with one user, and bring the docs in line
   with the code. No new features. The commit lists what was removed.
4. **Human review**, in the browser where there is something to see.

## Validate: reproduce the existing design

### 01 — See an SDF
The thinnest path through the whole system: AST, scalar graph, TypeScript evaluator, canvas, pan and zoom.
Also sets up `tools/check`: types, tests, dependency direction and unused exports.
**Done when** two overlapping circles are in the browser, the overlap is red, and dragging one updates it.

### 02 — See the baseline gears
Involute teeth and polar repeat. Both gears, undeformed, from a design JSON file.
**Done when** FreeCAD's own outline points lie on our boundary within 0.005 mm.
**Unknown:** how closely FreeCAD's fitted curves follow a true involute.

### 03 — Scrub the mechanism
Elliptical wave generator, flexed tooth placement, angle scrubber, and a zoomed view that follows one tooth.
**Done when** you can scrub a full revolution and find the overlap, and the estimate in `baseline.md` is confirmed or corrected.
**Unknown:** how to express arc-length placement in scalar operations. A short sine series is the likely answer.

### 04 — GLSL backend
Generate GLSL from the scalar graph.
**Done when** it matches TypeScript within a stated tolerance on the same points, and full-screen scrubbing is smooth.
**Unknown:** 32-bit precision at high zoom.

## Design: make a new spline

### 05 — Measure
Gap, overlap, tangency and sliding for a tooth pair, against angle. Plotted in the app, printed by a command-line tool.
**Done when** known cases (circles, a standard involute pair) give the right answers.

### 06 — Principles
A file of principles, evaluated into residuals and drawn on the geometry.
**Done when** an agent can read a failure, change a parameter and see the residual improve, without a screenshot.
**Unknown:** the vocabulary. Draft it with a human, against the baseline, before writing code.

### 07 — Derive the mating tooth
Sweep one tooth through its motion. What it never touches is the largest mate that cannot overlap. Offset it for clearance.
**Done when** the sweep of the baseline flexspline gives a circular spline that measures zero overlap.
**Unknown:** sweeping is a minimum over many angles, and may be too slow to run live. Spike first.

### 08 — A new spline
Human and agent, using 05-07.
**Done when** a design meets its principles and beats the baseline on the same measurements.

## Make it

### 09 — DXF export
Trace the boundary, fit lines and arcs, check each against the SDF, and split those outside tolerance. Keep corners sharp.
**Done when** the baseline opens in FreeCAD as a closed profile within tolerance. Needs only 02, so it can move earlier.

## Later

Text syntax for the AST. A direct graphics IR backend. Tooth bending, cup coning and load.
