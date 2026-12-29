The user interface of this program is derived from both code editors, CAD, and notebooks.

The UI is a series of columns, each of which is a workspace, or **workbench**.
Workspaces contain panels, and panels contain arbitrary content.
Each panel is a tool for the user to enact their intent, and is a logical group of behavior.

Workspaces are largely independent and tend to entirely encapsulate child contexts.

## Workbenches

You put one thing on a workbench, and it has the tools for working on that thing. A bench with unrelated tools is cluttered, so:

- **A bench is named for a job,** and says what goes on it. If its name needs an "and", it is two benches.
- **Every tool on it works on what is on the bench.** A tool that would work on something else belongs on another bench, and gets a link.
- **There is no general bench** for details, properties or inspecting. What you click decides which bench opens.
- **The same thing can be on two benches.** A configuration is tuned on its own bench and seen working in the assembly's. They show the same
  draft, so a change on one appears on the other at once.
- **Depth is not navigation.** Choosing between variants or configurations is a dropdown where it is used, not another column.

For a worked example, with the planned outline below:

1. The user opens the app. The Assemblies bench fills the screen.
2. They choose the actuator. Its bench opens, and Assemblies collapses to a strip. The parts, control and experiment are dropdowns, with the
   assembly in view.
3. They switch the reducer from involute to half path. The view changes in place.
4. They choose "Tune" beside the reducer. The Configuration bench opens to the right, with its tooth in view and a slider for each value.
5. They make the wall thicker. The assembly's view changes with it, and marks the reducer as edited.
6. They press Run on the Assembly bench. A trial joins its list, with its friction.
7. They tick that trial and an older one, and choose "Compare". The Trials bench opens, and the Configuration bench collapses to a strip with its work intact.
8. They expand the Configuration bench again and carry on.

Principles:

1. One intent per panel.
2. Deeper goes right: a child workspace opens beside its parent.
3. Sideways replaces: picking a sibling item reuses the child workspaces.
4. Make room by collapsing, not closing.
5. Close only what has lost its meaning, and never lose work doing it.
6. Context flows down. Siblings don't reach into each other.
7. The keyboard can do everything.
8. Add a mechanism only when a real scenario needs it.

## One application

There is one entrypoint. A **study** is something opened to look at, move and measure. It has a name
and describes its scene, views and sliders. The Design Selection workspace lists the studies.

- Studies import application types. The application never imports a study, except for the list in `src/studies.ts`.
- The shell has no special cases for particular studies.
- A failure in one workspace is shown there, and leaves the others working.
- A study ends: it is promoted, deleted, or deliberately kept as a reference.

## Describing the UI

The navigation graph is written in this notation, and changes to it are described as `add`, `change`, `move` or `remove`.
Update the outline below before writing code that changes it.

```
workspace Name            a column
  child of  Parent        sits to the parent's right; the one root has none
  opens on  <user action>
  needs     x             from an ancestor, or the workspace can't exist
  provides  y             visible to this workspace and its descendants
  panel Name: intent
    needs     x           required
    wants     z           optional; the panel adapts without it
    provides  y           visible to the whole workspace and its descendants
    does      actions
```

As with React context, a need resolves to the nearest provider. State belongs to the nearest workspace that contains
everyone who uses it.

A feature starts as a **want** (one sentence), is declared in this notation, then typed, then built with an acceptance test.
Each step may send you back to revise the one before.

### Rules for every workspace

A workspace states only its exceptions.

1. It exists if the user opened it and its needs are met.
2. Opening a child leaves it and its parent expanded, and collapses the rest. The root collapses even when it is the parent.
3. Expanding or collapsing by hand collapses nothing else. At least one workspace stays expanded.
4. Picking a sibling item rebinds existing children, and expands the picked one if it was collapsed. Nothing else collapses.
   Those whose needs are no longer met close.
5. Edits are saved as they are made, or held until the user explicitly discards them.

### Needs are typed

Let the compiler check as much as it can. What it can't check is checked once, at mount:

1. A panel or workspace declares its needs as a list of typed context keys.
2. The mount step gathers them from context.
3. It asserts that every required one is present, and otherwise throws an error naming the panel and the missing keys.
4. It builds a structure whose required fields are not optional (`wants` fields are), and passes that to the component.

Components receive only that structure. They don't read context themselves, re-check it, or fall back to defaults.

The type of the structure is derived from the list of needs, so the two cannot drift apart.

Rules 1 and 4 above are not failures: the shell checks needs to decide whether a workspace exists, and closes it when they
go away. Mounting something whose required needs are unmet is a bug, and fails loudly.

## Current outline

What is built today. The planned outline replaces it, one milestone at a time. Its names and signatures are in
[workbench-interfaces.md](workbench-interfaces.md).

```
workspace Studies                     the root, titled "Design Selection"
  panel StudyList: choose what to work on
    needs    studies, openStudy        from the shell
    provides study
    does     open study

workspace Study
  child of  Studies
  opens on  open study
  needs     study                     its name is the title
  provides  scene, readouts
  panel View: see and manipulate the scene      one per view of the study
    needs    scene, view
    does     pan, zoom, drag where the scene allows
  panel Slider: choose one value                one per slider of the study
    needs    slider
    does     set value
  panel Readouts: see what the sliders add up to    only if the study has readouts
    needs    readouts
```

Views sit side by side, with the sliders under them, in columns if they fit, and the readouts at the bottom. Each slider shows its label. A view may follow a moving point.

Studies: `Circles`, `Gears`, `Strain wave`, `Half-path tooth`. Strain wave has a second view, "Tooth", that follows one tooth, and a slider for the wave
generator's angle. Half-path tooth is the same, with a slider for
each parameter of the tooth, and readouts. Only in Circles is there something to drag; elsewhere every drag pans. If a view can't draw, it says why in its place.

## Planned outline

```
workspace Assemblies                  the root: choose what to work on
  panel AssemblyList
    needs    assemblies, openAssembly
    provides assembly
    does     open assembly

workspace Assembly                    put a machine together, and run it
  child of  Assemblies
  opens on  open assembly
  needs     assembly
  provides  selection                 a configuration for every part and for the control, with their drafts
            experiment, values, trials
  panel Parts: choose what it is made of      one dropdown per part, and one for the control
    does     choose configuration, discard draft, tune
  panel View: see it assembled                the views the assembly supplies
    needs    selection
  panel Experiment: say what to do with it    only if the assembly has experiments
    needs    selection
    does     choose experiment, load a procedure, change value, run
  panel Trials: choose results                only if the assembly has experiments
    needs    trials
    does     tick, open, compare

workspace Configuration               tune one configuration, of a part or of the control
  child of  Assembly
  opens on  tune, beside a part or the control
  needs     selection, part           which part, or the control
  provides  configuration             the draft that the Assembly bench shows
  panel Values: change it                     a slider or number for each value its variant declares, with a number field where it has no range
  panel Why: remember the reasons             the text of the file, which also says what is a guess
  panel View: see its shape                   only if the variant supplies one
    needs    configuration
  panel Checks: is it any good                only if the variant supplies studies of a configuration
    needs    configuration

workspace Trials                      find out what happened, and why results differ
  child of  Assembly
  opens on  open or compare trials
  needs     chosenTrials              one or more
  panel Plots: see what happened              the plots the assembly supplies, overlaid
  panel Study: what does it mean              one per study that the trials fit
  panel Inputs: what went in                  every value of one trial, or only what differs between several
    does     use these inputs on the Assembly bench
```

- **The outline is the program's,** so it names nothing from the actuator. What the actuator supplies:

  | Panel | From the actuator |
  |---|---|
  | View, on the Assembly bench | the strain wave in motion, whole or following one tooth |
  | View, for a reducer | its teeth, with the wave generator to scrub |
  | Checks, for a reducer | overlap, gap and strain |
  | Plots | position over time, and current against position |
  | Study | friction loss |

- **Parts and the control share the Configuration bench,** because tuning is the same job with the same tools. The control is still not a part: see
  [assemblies.md](assemblies.md) § Words.
- **The Assembly bench is a procedure,** laid out to work on. A saved procedure fills it in, and Run makes a trial of what it shows.
- **A bench shows only the panels that apply.** Circles is an assembly of two discs with nothing to run.
- **Each bench opens once.** Tuning another part puts it on the same Configuration bench. The rules for every workspace already say what collapses.
- **Drafts and trials are kept in the browser** and survive a reload. `lab/` is read only. Saving to it comes later: deliberate, with a name and a reason, and
  never over an existing file.
- **Hardware is run from the command line** for now, so Run is only for the simulated control. Trials saved in `lab/` are listed with the rest.
- **A Fitting bench may come later:** a simulated control on the bench, with a prototype's trials to match. It is a different job from tuning by hand.
- **URDF would be generated** from the selection, for a 3D view or for robotics tools. It is one per combination of configurations, because sizes and masses
  come from their values. It describes rigid bodies and joints, so it can't replace the assembly.

## Open

- A view that fails to draw says so, and the rest keeps working. A study that fails to open is not contained yet.

- Whether several workbenches collapsed to strips become clutter themselves, and when to put one away.
- Whether a collapsed workspace ever needs a richer summary, for controls an open child depends on.
- `design.md` puts selection in the URL. Decide whether that means only the assembly and its configurations, or the open workbenches too.
