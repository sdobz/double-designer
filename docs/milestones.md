# Milestones

The whole arc, kept minimal on purpose. Run it with `pi-ralph docs/milestones.md`; see `pi-ralph guide` for the format.
Each goal is planned only when it is next, against the code as it is by then. Boxes marked `- [!]` are yours.

Every plan follows `docs/design.md`: make room first, name what each task replaces, and consolidate before finishing.
UI work follows `docs/ui.md`: a milestone that changes workspaces or panels updates its outline first.

## Validate: reproduce the existing design

### 01 — See an SDF
The thinnest path through the whole system: AST, scalar graph, TypeScript evaluator, canvas, pan and zoom.
Also sets up `tools/check`: types, tests, dependency direction and unused exports.
**Done when** two overlapping circles are in the browser, the overlap is red, and dragging one updates it.

- [x] Done → [01-see-an-sdf.md](../vibes/01-see-an-sdf.md)
  <!-- ralph: base=2b843ac3c54b5b6304b8d17d0b636ad7787b1eb3 -->

### Look at the circles
- [x] Drag one, zoom and pan. Is the red overlap exactly where the circles cross, and does it feel immediate?

### 01b — Shell and demo registry
The workspace shell from `docs/ui.md`: Design Selection, a demo registry, and the circles as its first demo.
Panel and workspace needs are typed and gathered at mount, as in `docs/ui.md` § Needs are typed.
**Done when** all of these hold:
- on load only Design Selection shows, filling the screen;
- choosing the circles opens them in a workspace to the right, and Design Selection collapses to a narrow column;
- expanding it again splits the screen 50-50, and either workspace can be collapsed by hand, but never both;
- these controls work from the keyboard;
- a test shows that mounting with a missing need throws an error naming the panel and the key;
- the type check rejects a component being given a structure without a required field;
- the milestone 01 test passes, changed only to choose the circles first.

Not yet: property panes, restoring from the URL, hotkey overlays, a second demo.

- [x] Done → [01b-shell-and-demo-registry.md](../vibes/01b-shell-and-demo-registry.md)
  <!-- ralph: base=27058bf0bae4c4c7c70347e731c1cc16fc4f9022 -->

### Look at the shell
- [x] Open the circles, then expand and collapse both columns. Does the space go where you expect?

### 02 — See the baseline gears
Involute teeth and polar repeat. Both gears, undeformed, from a design JSON file.
The gears are a second demo. The circles stay, with their drag check.
**Done when** FreeCAD's own outline points lie on our boundary within 0.005 mm, and you can switch between the two demos.
**Unknown:** how closely FreeCAD's fitted curves follow a true involute.

- [x] Done → [02-see-the-baseline-gears.md](../vibes/02-see-the-baseline-gears.md)
  <!-- ralph: base=264bcce97ce3d8212a1b6e6bfdd3ff058dbe6b36 fixed=1 -->

### Look at the gears
- [x] Zoom in on a few teeth of each gear. Do the flanks, tips and roots match the FreeCAD design?

### 03 — Scrub the mechanism
Elliptical wave generator, flexed tooth placement, angle scrubber, and a zoomed view that follows one tooth.
**Done when** you can scrub a full revolution and find the overlap, and the estimate in `baseline.md` is confirmed or corrected.
**Unknown:** how to express arc-length placement in scalar operations. A short sine series is the likely answer.

- [x] Done → [03-scrub-the-mechanism.md](../vibes/03-scrub-the-mechanism.md)
  <!-- ralph: base=8e3892e1892bbb502db464ba44a11e5742146020 -->

### Look at the mechanism
- [x] Scrub a full revolution, then follow one tooth at high zoom. Does the motion look right, and is the overlap where `baseline.md` says?

### 04 — GLSL backend
Generate GLSL from the scalar graph.
**Done when** it is within 0.001 mm of TypeScript on the same points, and full-screen scrubbing is smooth.
The zoom stops at 10,000 px/mm. The machine shop's finest measurement is 0.001 inch (0.0254 mm).

- [x] Done, without a checklist, together with organizing the code by feature. See `docs/interfaces.md` § GLSL.

### Look at the GLSL
- [x] On your own graphics card, scrub the strain wave full screen, then zoom all the way in on a tooth's edge. Is it smooth, and is the edge clean?

## Design: make a new spline

### 04b — Half-path tooth study
A new study, "Half-path tooth", beside the baseline: the tooth proposed in [flex-spline-geometry.md](flex-spline-geometry.md)
§ Proposed tooth. It is not an involute. Both flanks come from the tooth's path, so the ring needs no sweeping yet.
Its shapes and studies live in `src/strain-wave`. Views and wave generator angle are as in Strain wave.
Sliders, with their starting values:

- teeth, 72: even numbers from 60 to 120. The pitch diameter stays 72 mm, so the module follows;
- displacement `w / m`, 0.75;
- where contact ends, 45° of arc;
- engagement, 1.2 modules;
- clearance per side, 0.03 mm;
- wall under the teeth, 0.8 mm;
- grinding wheel tip radius, 0.3 mm: no hollow in the flexspline is tighter.

The study also shows, as numbers: reduction, module, displacement in mm, smallest flank angle, and bending strain.
**Done when** all of these hold:
- every slider changes the picture or a number live, without recompiling;
- the numbers match `flex-spline-geometry.md`. The flank angle comes from the true motion, so it may be 2.5° off the simple formula;
- a command-line tool prints the largest overlap from 0 to 90° for given parameters. The starting values, or better ones that replace
  them, give none with at most 0.05 mm of clearance per side;
- GLSL and JavaScript agree on the new shapes, as for every study;
- Gears and Strain wave are unchanged.
The unknowns are settled by a prototype on the branch `prototype/half-path`: see `flex-spline-geometry.md` § Construction.

- [ ] Done → [04b-half-path-tooth.md](../vibes/04b-half-path-tooth.md)

### Look at the half-path tooth
- [!] Scrub it next to the baseline, then change the displacement and where contact ends. Do the flanks stay close without red?

### 05 — Measure
Gap, overlap, tangency and sliding for a tooth pair, against angle. Plotted in the app, printed by a command-line tool.
**Done when** known cases (circles, a standard involute pair) give the right answers.

- [ ] Done

### Agree the vocabulary
- [!] With an agent, draft the principles file for the baseline in `docs/principles.md`: names, relations, angle ranges. Start from
  `docs/flex-spline-geometry.md` § Principles. 06 implements what it says.

### 06 — Principles
A file of principles, evaluated into residuals and drawn on the geometry.
**Done when** an agent can read a failure, change a parameter and see the residual improve, without a screenshot.
The vocabulary is `docs/principles.md`.

- [ ] Done

### Try a principle
- [!] Break one on purpose. Do the drawing and the numbers explain what is wrong?

### 07 — Derive the mating tooth
Sweep one tooth through its motion. What it never touches is the largest mate that cannot overlap. Offset it for clearance.
**Done when** the sweeps of the baseline flexspline and of the half-path tooth each give a ring that measures zero overlap.
**Unknown:** sweeping is a minimum over many angles, and may be too slow to run live. Spike first.

- [ ] Done

### 08 — A new spline
Human and agent, using 05-07 and starting from the half-path tooth. `docs/flex-spline-geometry.md` § Open lists what to decide.
**Done when** a design meets its principles and beats the baseline on the same measurements.

- [!] Yours to lead. Tick it when a design is chosen.

## Make it

### 09 — DXF export
Trace the boundary, fit lines and arcs, check each against the SDF, and split those outside tolerance. Keep corners sharp.
**Done when** the baseline opens in FreeCAD as a closed profile within tolerance. Needs only 02, so it can move earlier.

- [ ] Done

## Later

Text syntax for the AST. A direct graphics IR backend. Tooth bending, cup coning and load.
