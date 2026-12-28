The user interface of this program is derived from both code editors, CAD, and notebooks.

The UI is a series of columns, each of which is a workspace.
Workspaces contain panels, and panels contain arbitrary content.
Each panel is a tool for the user to enact their intent, and is a logical group of behavior.

Workspaces are largely independent and tend to entirely encapsulate child contexts.

For a worked example:

1. The user opens this codebase. They see the "Design Selection" workspace, as a "single column" occupying their whole screen
2. The user selects the "Circles" button, which opens the "Circles" workspace with the two circles open. The Design Selection workspace collapses into a narrow fixed width vertical column on the left.
3. The user interacts with the study.
4. The user expands the Design Selection workspace, making a 50-50 split.
5. The user selects a different study. The study workspace immediately switches.
6. The user opens a property pane in the study. A property tuning workspace opens, the Design selection workspace collapses.
7. The user tunes the properties and sees live updates.
8. The user expands the design selection workspace, and collapses the property tuning workspace
9. The user selects a different study. The property pane is no longer contextually relevant, so it closes.

Derived principles:

1. One intent per panel.
2. Deeper goes right: a child workspace opens beside its parent.
3. Sideways replaces: picking a sibling item reuses the child workspaces.
4. Make room by collapsing, not closing.
5. Close only what has lost its meaning, and never lose work doing it.
6. Context flows down. Siblings don't reach into each other.
7. The keyboard can do everything.
8. Add a mechanism only when a real scenario needs it.

## One application

There is one entrypoint. Experiments are ordinary content: a **study** is a subject opened to look at, move and measure. It has a name
and describes its scene, views and sliders. The Design Selection workspace lists the studies.

- Studies import application types. The application never imports a study, except for the list in `src/studies.ts`.
- The shell has no special cases for particular studies.
- A failure in one workspace is shown there, and leaves the others working.
- An experiment ends: it is promoted, deleted, or deliberately kept as a reference.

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

## Open

- A view that fails to draw says so, and the rest keeps working. A study that fails to open is not contained yet.

- How several children of one workspace share the screen. To start: the others collapse to strips, in the order opened.
- Whether a collapsed workspace ever needs a richer summary, for controls an open child depends on.
- `design.md` puts selection in the URL. Decide whether that means the chosen study only, or highlighted objects too.
