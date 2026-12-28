# Record: docs/milestones.md

## Task: 01-see-an-sdf

### Planned: vibes/01-see-an-sdf.md
The acceptance test is written first and drives the real app in Chromium. The SDF core, renderer and app are then built in small tasks against docs/interfaces.md, with each disc's position and radius as parameters, so dragging never recompiles. tools/check comes in once the SDF core has tests, and the last task adds the acceptance test to it so later milestones keep running it.

### Review: accept
The real app in Chromium shows two overlapping circles with a red overlap that updates on drag, and the acceptance test checks this on actual canvas pixels. The one edit to that test fixed a genuine bug without weakening it; only a stale comment about a cast in src/sdf/geometry.ts remains, which doesn't justify a fix round.

## Task: 02-see-the-baseline-gears

### Not planned: Should the gears replace the draggable circles in the app, with the milestone 01 acceptance test rewritten to check overlap, pan and zoom on the gears (dropping the drag check), or should the circles stay available as a second design file so that test keeps its current checks? I recommend replacing them, since `docs/design.md` says to replace rather than add beside.

### Planned: vibes/02-see-the-baseline-gears.md
Sample FreeCAD's own outlines into a JSON file first, then write an acceptance test that checks the app's real gear fields against those points and switches demos in the browser. An involute tooth has an exact, simple distance formula, so the gears need only a few new scalar operations and geometry nodes, a parsed design file and one registry entry.

### Review: fix
The geometry meets the 0.005 mm bar and both demos switch, but the committed outline data was edited by hand. The documented tools/extract-outlines.py still emits the r=37 circle, so regenerating the reference points would fail the acceptance test.

## Task: 01b-shell-and-demo-registry

### Planned: vibes/01b-shell-and-demo-registry.md
Move the circles out of the viewport behind a small Shape interface first, then build typed needs and a layout reducer as pure, tested modules, and wire them into a shell checked in real Chromium. The layout stores at most one collapsed column, so both can never be collapsed.

### Review: accept
Every 'Done when' condition is covered by a real browser, unit or type test that passes. The extra window-size and coordinate offsets in the milestone 01 test follow from the new layout and leave its assertions unchanged.

## Task: 03-scrub-the-mechanism

### Planned: vibes/03-scrub-the-mechanism.md
The docs already settle the maths (a three-term sine series for arc-length placement), so the plan writes a failing browser acceptance test, makes room in the painter and viewport, then builds the flexed shapes, overlap tool, demo and scrubber. The measured overlap table replaces the unverified estimate in baseline.md, and the acceptance test checks that table against the tool's output.

### Review: accept
A full revolution can be scrubbed in the real app with the overlap visible in the Tooth view, and baseline.md's estimate is replaced by a measured, test-compared table that confirms or corrects each row. The visual judgement is already left to the human item that follows.

## Task: 04-glsl-backend

### Not planned: May the maximum zoom drop from 100,000 to 10,000 px/mm (1 µm = 10 px), with a stated GLSL tolerance of 0.0001 mm? The alternative is to keep 100,000 px/mm and fall back to the slow TypeScript painter above 10,000, which means keeping two paint paths. I recommend the cap. Once you answer, planning needs to be run again, because no checklist exists yet.
