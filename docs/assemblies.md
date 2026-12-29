# Assemblies

This repo holds two things, and they must not be confused:

1. **A program for creating digital doubles:** simulating a machine, measuring the real one, and using each to improve the other. It knows about
   assemblies, parts, configurations and trials. It doesn't know what a tooth, a motor or friction is.
2. **A digital double of one machine, the actuator.** It is the first case, and what the program is developed against. Its files are data where they
   can be, but a new kind of machine always needs code: shapes, physics and studies can't be described by data alone.

There is no general simulator that builds itself from descriptions. An assembly is the scope of one simulator, and assemblies share code, not data.

| | The program | The actuator |
|---|---|---|
| Code | everything else in `src/`; `tools/` | `src/assemblies/actuator`, with a folder for each part that has code of its own; `tools/actuator`, for its hardware and studies |
| Data | the layout of `lab/<assembly>/` | `lab/actuator/` |
| Docs | this, [ui.md](ui.md), [architecture.md](architecture.md), [design.md](design.md), [interfaces.md](interfaces.md) | [manufacturing-workflow.md](manufacturing-workflow.md), [friction.md](friction.md), [mechanism.md](mechanism.md), [reducer-interfaces.md](reducer-interfaces.md), [flex-spline-geometry.md](flex-spline-geometry.md), [baseline.md](baseline.md), [test-stand.md](test-stand.md), [shop-day.md](shop-day.md) |

**The test:** would the sentence, name or line still be true of a grinder? If not, it belongs to the actuator. `tools/check` refuses an import from the
program's folders into an assembly's.

## Words

| Word | Meaning | For example, in the actuator |
|---|---|---|
| **Assembly** | The machine: its parts, what goes in and what comes out. Also the scope of one simulator | motor, drive and reducer |
| **Part** | Something that can be swapped on its own | the reducer |
| **Variant** | One way to implement a part or the control, in code | involute, half path |
| **Configuration** | The values that characterize a variant, with the reasons for them | [involute-printed.md](../lab/actuator/parts/reducer/involute-printed.md), [half-path-swap.md](../lab/actuator/parts/reducer/half-path-swap.md) |
| **Control** | How an assembly is operated and read. Its variants are the simulation and the hardware | [abs-greased.md](../lab/actuator/control/abs-greased.md), [involute-1.md](../lab/actuator/control/involute-1.md) |
| **Experiment** | A setup and its steps, the parameters it leaves open, and the channels it needs | slow raise and lower, with a weight |
| **Procedure** | Those parameters filled in, with a configuration for every part and for the control | 10°/s, clamped at 10 inches, half path, simulated |
| **Trial** | One execution of a procedure: the data, and a copy of every input | `lab/actuator/trials/half-path-simulated` |
| **Study** | A question about trials or configurations, answered in code | friction loss; is A better than B; does it overlap |
| **Conclusion** | What a study found. Derived, so it isn't kept | |

    Experiment + values + parts + control = Procedure
    Procedure, executed                   = Trial
    Study(trials or configurations)       = Conclusion

- **Different code is a new variant. Different numbers are a new configuration.** Versions of either are git's job.
- **A part may have several pieces,** if they depend on each other too much to be swapped alone.
- **The control is not a part,** although it is configured and tuned the same way. Parts are what a simulation and a prototype have in common. The
  control is what differs between them.
- **An experiment only sees the control.** It can't tell a simulation from a prototype.

### Where a value goes

| Value | Goes in | Because |
|---|---|---|
| Teeth, wall, clearance, torque constant, gains, limits | the part's configuration | it describes what we make, buy or set |
| Friction, tooth stiffness, drag, inertia | the simulated control's configuration | it is what we believe about the whole assembly |
| Encoder zero and direction, what is fitted, build notes | the hardware control's configuration | it describes one build |
| Weight, balance point, clamp, speed, passes | the procedure | the experiment asks for it |

**The simulated control belongs to its assembly.** Its guesses are fitted to the parts working together, so they mean nothing without them, and there
is no simulation apart from particular parts. This keeps the two halves of the loop apart:

- **Fitting** changes the control's configuration, until the simulation agrees with the prototype.
- **Improving** changes a part's configuration, to decide what to build next.

A digital double is then two procedures that differ only in their control. Fit on some trials, and test on others.

### What each side supplies

| | The program supplies | An assembly supplies |
|---|---|---|
| **Parts** | reading configurations, choosing and tuning them | the list of parts, and a variant's code: its values, shapes and checks |
| **Control** | choosing between simulation and hardware, and what is fitted | the commands, the channels, the simulation, and the link to the hardware |
| **Experiments** | the parameters, the order of the steps, and running them | what a step commands, when it is done, and when it isn't safe to go on |
| **Trials** | recording samples with a copy of every input, and what differs between two | the channels in a sample |
| **Studies** | comparing the numbers they give, and where they are shown | the studies |

In code, the right-hand column is the `Assembly` interface of [interfaces.md](interfaces.md) § Lab. What the workbenches need from it, such as views, checks and
plots, joins it when they are built.

### Rules

- **A trial keeps its inputs,** not links to files that may change, and the git commit, because variants are code. `changed` says whether `src/` or `tools/`
  had uncommitted changes.
- **Hardware says what is fitted,** and a procedure that names other parts is refused.
- **A trial fits a study** if it has the channels *and phases* the study needs. A phase is a labelled stretch of a trial.
- **Trials can be compared** if they are of the same experiment. Whatever differs between their inputs is what is being compared. If that is more than
  one thing, the study warns that the cause isn't clear. Another configuration of a part counts as one thing.
- **Studies build on studies.** Is A better than B takes two groups of trials, and a study that gives a number. A and B can be two reducers, two sets
  of gains, or prototype and simulation.
- **Planned and actual are kept apart.** The inputs say which limits to use. The signals say what was measured, such as temperature.
- **The viewer** belongs to neither part nor study. A variant supplies shapes, a study adds motion and overlays, the viewer shows them.
- **"Fixed" and "variable"** aren't kinds of parameter. A study says which ones it varies.
- **Flat files, kept apart,** in [`lab/`](../lab/README.md), with a folder per assembly. Nothing there imports code, so it can move to its own repo.
- **Files are Markdown** with the values in YAML frontmatter, so the reasons sit beside them.
- **Nothing hard-coded** that is a simple variable someone may want to change.
