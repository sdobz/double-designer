# Manufacturing workflow

Milestone 04b gave us a proposed tooth. Next, the software has to help build and understand real reducers.

The loop: configure, export, build, drive, compare with a simulation, and change the configuration. The long-term goal is a digital double:
a simulation close enough to the prototype that we can trust it before cutting metal.

Each machine is an **assembly** with its own simulator. There is no general simulator that assembles itself from descriptions: assemblies share
code, not data. The actuator is the first one.

## Words

| Word | Meaning | In the actuator |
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
- **A part may have several pieces.** The cup, ring and wave generator of a reducer depend on each other, so they are one part. Pieces matter for
  export.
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

### The interfaces

```ts
interface Control { start(settings): Promise<Reading>; step(command, seconds): Promise<Reading>; stop(): Promise<void> }
interface Configuration { name: string; fields: Fields }
interface Inputs { experiment: Configuration; parts: Record<string, Configuration>; control: Configuration; values: Fields }
```

- **`readInputs`** reads a procedure and every file it names into `Inputs`. `fillIn` checks them against the experiment, and `runTrial` runs the steps
  on a `Control`.
- **A trial keeps its `Inputs`,** not links to files that may change, and the git commit, because variants are code. `changed` says whether `src/` or `tools/`
  had uncommitted changes.
- **Hardware says what is fitted,** and a procedure that names other parts is refused.
- **A trial fits a study** if it has the channels *and phases* the study needs. A phase is a labelled stretch of a trial, such as `raising`,
  `lowering` or `holding`. Channels alone aren't enough: friction from a weight needs the same angles passed in both directions.
- **Trials can be compared** if they are of the same experiment. Whatever differs between their inputs is what is being compared. If that is more than
  one thing, the study warns that the cause isn't clear. Another configuration of a part counts as one thing.
- **Studies build on studies.** Is A better than B takes two groups of trials, and a study that gives a number. A and B can be two teeth, two sets
  of gains, or prototype and simulation.
- **Planned and actual are kept apart.** The inputs say which limits to use. The signals say what was measured, such as temperature.

The channels are time, setpoint, motor position, actuator position, motor current, supply current, supply voltage, motor
temperature and drive temperature.

Decided:

- **The viewer** belongs to neither part nor study. A variant supplies shapes, a study adds motion and overlays, the viewer shows them.
- **Export** goes configuration → piece → profile → file. Clicking a path in the flexed view would select deformed geometry. Selection can
  come later, as a tool for measuring.
- **"Fixed" and "variable"** aren't kinds of parameter. A study says which ones it varies.
- **Flat files, kept apart,** in [`lab/`](../lab/README.md), with a folder per assembly. Nothing there imports code, so it can move to its own repo.
- **Files are Markdown** with the values in YAML frontmatter, so the reasons sit beside them.
- **Nothing hard-coded** that is a simple variable someone may want to change.
- **`src/lab` still knows an actuator:** its channels, its command (a speed), its limits and the friction study. Split them out when a second assembly
  needs something else. Running the motor alone is the likely first.

## The prototype

A printed reducer with the involute tooth. It was drawn in `Attempt.FCStd` and is driven by a CubeMars RI50 KV100 through an ODrive Micro.

| Piece | Is one with | Attached to |
|---|---|---|
| **Cup** | a tube with two flanges. The top flange has the teeth outside and the wave generator's outer race inside | the frame, by its bottom flange |
| **Wave generator** | the inner race, bearing seats, and a boss that the motor's rotor is pressed onto | |
| **Ring gear** | teeth on the inside | the output face |

- **The ratio is 37:1, not 36:1.** The cup stands still and the ring turns, so it is the ring's teeth over the difference: 74 / 2.
- **Wave generator path:** the centreline of the 6 mm balls. It is the flexspline's flexed inside, moved in by half the 8 mm bearing
  thickness: 30.33 mm by 28.31 mm for the printed one. The two parts' races are offsets of the same curve.
- **The outer race is part of the cup,** so there is more material under the teeth than the wall in our model. If the race adds 1 mm, the
  baseline's bending strain is about 0.3%, not 0.18%.

### What the test rig measures

The rig holds a known eccentric weight, so its torque is known at every angle: greatest when horizontal, 0 when vertical.

| Channel | Source | Limits |
|---|---|---|
| Actuator position | Same Sky AMT232B-V on the output, `pos_estimate` | 14 bits, 0.022°. **Accurate to only 0.2°**, so compare positions at the same angle, not across angles |
| Motor position | hall sensors, 42 steps per motor turn | 0.23° at the output. The drive's onboard encoder has 4096 steps, if a magnet can face it |
| Motor current | `foc.Iq_measured` | times 0.0827 N·m/A gives motor torque |
| Supply current | `ibus` | calculated by the drive, not measured. Times `vbus_voltage` gives power |
| Motor temperature | thermistor beside the coils | gives room temperature before a cold start |

The first two currents answer different questions, and the drive reports both, so a trial records both.

### What the one recorded trial shows

`runs/20260318-155025` in the `strain-wave-odrive` repo is a torque ramp against the weight:

- **It sticks and slips.** The output stood still for over a second while the commanded torque rose, then jumped several degrees.
- **The result can't be used as a torque.** It reports 0.964 N·m, which is what was *commanded*. The 8 A limit allows 0.66 N·m. Neither the
  current nor the voltage was recorded.
- It sampled about 70 times a second, which is enough for slow ramps but not for tuning.

## Experiments and studies

| Experiment | Phases | Parameters |
|---|---|---|
| Motor alone | steady speeds, both ways | speeds |
| **Slow raise and lower** | raising, lowering | weight, clamp, speed, range of angles, passes |
| Torque ramp | raising | weight, ramp rate. Measures breaking loose, not friction while moving |
| Step response | holding, moving | weight, step size. The gains are the drive's configuration |

| Study | Needs |
|---|---|
| Friction loss | raising and lowering, or steady speeds |
| Smoothness: how much it sticks and slips | any slow movement |
| Tuning: which gains hold and move the weight well | step responses |
| Is A better than B | two groups of trials, and one of the studies above |

The first questions are then:

- **Is the half path better than the involute?** Is A better than B, by friction loss and by smoothness, on the same procedure with each tooth.
- **Does the simulation match?** The same comparison, with trials of the prototype and of the simulation.

**Slow raise and lower comes first.** Lowering gives back the energy that raising took, so what the motor put in over the round trip was lost. That
holds even if the motion sticks and slips, and whatever the drive's gains. The maths, and what the simulation can and can't tell us, is in
[friction.md](friction.md).

### The tooth swap

Replace the cup and ring gear, keep the wave generator, motor and drive, and print both with the same material and settings. The configuration is
[half-path-swap.md](../lab/actuator/parts/reducer/half-path-swap.md).

With displacement 1.0 `m` and a wall of 1.925 mm, the half-path flexspline fits the existing wave generator: its
inside matches the involute one within 0.001 mm, undeformed and flexed.

| | Radius inside | Flexed, major and minor | Wall under teeth | Bending strain |
|---|---|---|---|---|
| Involute, as printed | 33.325 | 34.325, 32.311 | 1.425 | 0.18% |
| Half path, to fit | 33.325 | 34.325, 32.310 | 1.925 | 0.25% |
| Half path, as proposed | 34.356 | 35.106, 33.598 | 0.8 | 0.075% |

- The wall gets thicker, because the new teeth are shallower. That makes the flexspline stiffer, so it is a second change to keep in mind.
- The proposed tooth, with less displacement, needs a new wave generator. That makes it a later experiment.
- The ring comes out at 78.6 mm across instead of 80. Its rim has to become a parameter.

Milestones 05 to 08 in [milestones.md](milestones.md) build the parts of domains 1, 2 and 5 that compare friction: the lab's files, the simulation, the
studies, and the driver for the prototype. The shop day comes after them.

## 1. Semantics

Give the code and files the words above.

**Done when** `lab/` has the actuator's parts, controls, experiment and procedures, and the app reads the configurations. The half-path study still
has its own starting values.

- The application's code stays in `src/`. Variants are code there; everything that describes one case is in `lab/`.
- A trial is `trial.json` and `signals.jsonl`.

## 2. Baseline trials

The motor alone and the weight ramp on the involute prototype, before it is taken apart.

**Done when** `lab/` holds both experiments, their procedures and at least three trials of each, and a study gives the friction loss with
its spread.

- Record every channel above, and stop when the current limit is reached instead of commanding past it.
- One runner drives simulations and prototypes through the same `Control`. For the prototype that is a small Python bridge in `tools/`.
  `strain-wave-odrive` stays as it is.
- [shop-day.md](shop-day.md) is the plan for the day.
- Weight, angles, plastic and print settings are guesses in `lab/` until then.

## 3. Configurations

Open, edit and save configurations in the app.

**Done when** a configuration can be opened, copied, edited and saved as Markdown, and studies open on the one that is chosen.

- Size, ring rim, bearing thickness, root clearance and which part is fixed become parameters. The app shows the wrong ratio until then.
- A number field beside each slider, which may go beyond the slider's range.
- The editor is generated from the parameters a variant declares, with room for bespoke panels.
- A study declares what it needs from a configuration, as panels do now.
- Combined "handles" that move several parameters at once come later. Keep the smallest set of parameters as the stored form.
- [ ] May the app write files through its development server, or should saving be a download?

## 4. Export

DXF only.

**Done when** a command and a button write these closed profiles, and FreeCAD opens them within 0.005 mm of ours:

- the ring gear's teeth;
- the flexspline's teeth, undeformed. The half-path one exists only flexed today;
- the wave generator's path, which is the centreline of the balls.

Then make the print test, print the swap, repeat the weight ramp, and conclude which tooth is better.

- [ ] Which clearances in the CAD model should be checked against these profiles?

## 5. Tuning and simulation

Step responses, on the prototype and on a simulation. The simulation stays one code file for the whole actuator.

**Done when** the simulated and recorded trials of a step with the weight can be shown together, and the difference is stated.

- First: motor, ratio, weight and friction from the baseline trials, and the drive's gains. Stiffness only if the difference needs it.
- Fit on some trials, and test on others.
- Backlash is left out for now.

## 6. Refinement

Choose the configuration of the machined version.

**Done when** a configuration is chosen, with its reasons and its simulated trial.

- Limits first, then one thing to improve, not a weighted score.
- [ ] What makes a tooth good enough? Proposed: it moves the full weight both ways without sticking, and loses no more torque than the involute.
- [ ] Material, wall and fatigue life: see [flex-spline-geometry.md](flex-spline-geometry.md) § Open. Include the race in the wall.

## Later

More assemblies. Backlash. Combined handles. Moving `lab/` out. A node-based editor, with shapes stored as data. A scene graph. Selecting and tracing paths in the viewer.
