# Milestones

The whole arc, kept minimal on purpose. Run it with `pi-ralph docs/milestones.md`; see `pi-ralph guide` for the format.
Each goal is planned only when it is next, against the code as it is by then. 08b to 08d are an exception: they were planned
together, because they share their interfaces. Boxes marked `- [!]` are yours.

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
Its shapes and studies live in `src/assemblies/actuator/reducer`. Views and wave generator angle are as in Strain wave.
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

- [x] Done → [04b-half-path-tooth.md](../vibes/04b-half-path-tooth.md)

### Look at the half-path tooth
- [x] Scrub it next to the baseline, then change the displacement and where contact ends. Do the flanks stay close without red?

## Measure: friction, simulated and real

Four milestones that end with a simulated comparison of the two teeth, and everything ready for a shop day. The words are defined in
[assemblies.md](assemblies.md), and the maths in [friction.md](friction.md). A working prototype of all four is on the
branch `prototype/friction`. Nothing here changes the app in the browser.

The plans in `vibes/` use the words and folders from before the lab was reorganized around assemblies, parts and controls, and `src/strain-wave` became
`src/assemblies/actuator`.

### 05 — The lab
The assembly, its parts, controls, experiments and procedures as Markdown files in `lab/`. Code that reads them, runs a procedure on
any `Control`, and holds two studies: friction loss, and whether A is lower than B.
**Done when** all of these hold:
- every procedure in `lab/` fills in its experiment, and every link in the files leads somewhere;
- a wrong or missing value is refused with a message that names it;
- a trial on a stand-in assembly with known friction gives that friction back;
- a trial that gets stuck, hot or disconnected stops the machine and says why.

- [ ] Done → [05-the-lab.md](../vibes/05-the-lab.md)
  <!-- ralph: base=fa0d0f3a6c688c2d40a3aa20f911fc8f13a3522a -->

### 06 — Tooth friction
What the teeth of either design cost the motor, by load, from their geometry, an assumed stiffness and an assumed friction coefficient.
**Done when** a tool prints the loss of both configurations from 0 to 10 N·m, `friction.md` holds that table, and the contact depth agrees with the
overlap measured for `baseline.md` within 0.005 mm.

- [ ] Done → [06-tooth-friction.md](../vibes/06-tooth-friction.md)

### 07 — Simulated trials
A simulated actuator behind `Control`, a tool that runs a procedure into a trial, and a tool that compares trials.
**Done when** `lab/` holds a trial of each simulated reducer which can be regenerated exactly, and the study finds
the friction that the simulation was given within 0.005 N·m.

- [ ] Done → [07-simulated-trials.md](../vibes/07-simulated-trials.md)

### Read the first conclusion
- [!] Run the comparison in `README.md` § Trials, then read `friction.md` § Teeth. The order of the two teeth depends on a guessed stiffness. Is the
  model still worth taking to the shop?

### 08 — Drive the prototype
The same runner on the real actuator, through a Python bridge to the ODrive that enforces its own limits. Tested against a stand-in drive only.
**Done when** all of these hold:
- the runner and the study work through the bridge without changes, on the stand-in;
- the motor is switched off after any error, limit, lost connection or hang, and the drive's settings are put back when the bridge stops it;
- it refuses to start unless the weight hangs;
- `shop-day.md` says how to measure, set up, run and compare.

- [ ] Done → [08-drive-the-prototype.md](../vibes/08-drive-the-prototype.md)

## Work on it: the workbenches

The words and the outline are in [ui.md](ui.md) § Workbenches and § Planned outline. `lab/` stays read only.

### 08b — The Assembly and Configuration benches
Assemblies replaces Design Selection, and lists the actuator and Circles. Choose configurations from `lab/` on the Assembly bench, and tune a reducer on the Configuration bench.
**Done when** all of these hold:
- the actuator's parts and control are dropdowns, filled from the files in `lab/actuator`;
- switching the reducer between involute and half path changes the view without opening a column;
- a value changed on the Configuration bench changes the Assembly bench's view at once, is marked as edited, and survives a reload and collapsing;
- discarding the draft brings back the values in the file;
- everything the Gears, Strain wave and Half-path tooth studies show can still be reached, and those studies are gone;
- Circles works as before, without panels for experiments;
- the benches are the program's: nothing in `src/workspace` names a part, variant or value of the actuator, which `src/assemblies/actuator` supplies;
- it all works from the keyboard.

The layout holds two columns today, so make room for more first. The starting values of the half-path study become a configuration in `lab/`.

- [ ] Done → [08b-assembly-and-configuration-benches.md](../vibes/08b-assembly-and-configuration-benches.md)

### Look at the benches
- [!] Swap the reducer, then tune its wall with both benches open. Does each bench have one job? Is anything on it that you never reach for?

### 08c — The Trials bench
List the trials in `lab/` on the Assembly bench, and open one or several on the Trials bench.
**Done when** the two simulated trials can be plotted over each other, the bench shows the same losses as `tools/actuator/compare-friction.ts` and names the reducer as the
only difference, and one trial's inputs can be put back on the Assembly bench.

- [ ] Done → [08c-trials-bench.md](../vibes/08c-trials-bench.md)

### 08d — Run it in the browser
Choose an experiment or a procedure, change its values, and run it on the simulated control. The Configuration bench takes the motor, drive and control too.
**Done when** all of these hold:
- a procedure run in the browser gives the same signals as `tools/run-trial.ts`;
- a run with a tuned reducer or friction shows up as edited in the trial, and the Trials bench names the value that changed;
- the page stays responsive during a run, which can be stopped;
- trials run in the browser survive a reload, and can be deleted;
- choosing hardware explains how to run it from the command line instead.

- [ ] Done → [08d-run-in-the-browser.md](../vibes/08d-run-in-the-browser.md)

### Use it for a real question
- [!] Find a wall and clearance that lose less than `half-path-swap`, without leaving the app. Where did you have to go looking for something?

## At the shop

### Shop day
- [!] Follow `docs/shop-day.md`. Does the measured weight agree with the simulation, and how far off is the friction?

## Make it

### 09 — DXF export
Trace the boundary, fit lines and arcs, check each against the SDF, and split those outside tolerance. Keep corners sharp.
**Done when** the baseline opens in FreeCAD as a closed profile within tolerance. Needs only 02, so it can move earlier.

- [ ] Done

## Later

Saving configurations, procedures and trials from the app into `lab/`. Running hardware from the app. A Fitting bench. Generating URDF. Text syntax for the AST. A direct graphics IR backend. Tooth bending, cup coning and load.
