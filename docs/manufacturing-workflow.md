# Manufacturing workflow

Milestone 04b gave us a proposed tooth. Next, the software has to help build and understand real reducers.

The loop: configure, export, build, drive, compare with a simulation, and change the configuration. The long-term goal is a digital double:
a simulation close enough to the prototype that we can trust it before cutting metal.

The code should be **organized** like a design tool, with clean boundaries, without the browser becoming a general design tool. Things are
specific to one reducer for now, and composed later.

## Words

| Word | Meaning | Here |
|---|---|---|
| **Machine** | The boundary: what goes in, what comes out, and nothing about how | an actuator: motor, drive and reducer |
| **Control** | The part of a machine that turns a setpoint into motor current | the ODrive Micro, and its gains |
| **Design** | One way to implement a machine. Declares its parameters and parts | involute strain wave; half-path strain wave |
| **Configuration** | One set of values for a design's parameters, with the reasons for them | [involute-printed.md](../lab/configurations/involute-printed.md), [half-path-swap.md](../lab/configurations/half-path-swap.md) |
| **Part** | A piece of a design that can be made, with an undeformed profile | flexspline, ring, wave generator |
| **Prototype** | A physical instance of a configuration that can be driven, with what it's made of and what it measures | the printed reducer |
| **Simulation** | A digital instance of a configuration that can be driven the same way | to be built |
| **Experiment** | An abstract test method: the steps, the parameters it leaves open, what it needs from a machine, and what it records | slow raise and lower |
| **Procedure** | An experiment with every parameter filled in, including which prototype or simulation it is for | 10°/s, clamped at 10 inches, the simulated involute reducer |
| **Trial** | One execution of a procedure, and the data it recorded | `runs/20260318-155025` |
| **Fixture** | What a machine is tested with | the tube and slug of [test-stand.md](test-stand.md) |
| **Assumptions** | What a simulation has to guess. Simulations that are compared share them | greased ABS |
| **Study** | A question with declared inputs, and the views or numbers that answer it | friction loss; is A better than B; does it overlap |
| **Conclusion** | What a study found, and exactly which inputs it used | |

Collecting data and drawing conclusions are separate. Experiments don't know which studies will use their trials, and studies don't know
which experiment made them:

    Experiment + parameters + prototype or simulation = Procedure
    Procedure, executed                               = Trial
    Study + trials or configurations                  = Conclusion

### The interfaces

```ts
interface Experiment { parameters: Parameter[]; needs: Channel[]; records: Channel[]; phases: Phase[] }
interface Procedure  { experiment: Experiment; values: Values; subject: Prototype | Simulation }
interface Trial      { procedure: Procedure; conditions: Conditions; signals: Signal[] }
interface Study      { needs: Needs; answer(input: Input): Conclusion }
```

- **A subject fits an experiment** if it has the channels the experiment needs.
- **A trial fits a study** if it has the channels *and phases* the study needs. A phase is a labelled stretch of a trial, such as `raising`,
  `lowering` or `holding`. Channels alone aren't enough: friction from a weight needs the same angles passed in both directions.
- **Friction loss** needs motor current, position, and `raising` and `lowering`. Any experiment that records those will do.
- **Is A better than B** takes two groups of trials and another study that gives a number, such as friction loss. So studies build on studies,
  and A and B can be anything: two teeth, two sets of gains, or prototype and simulation.
- **Studies of geometry,** such as overlap, need a configuration instead of trials. All the studies in the app today are of this kind.
- **Planned and actual are kept apart.** The procedure says which weight to use. The trial keeps a copy of its procedure, and records what was
  measured, such as temperature and the drive's settings.

The machine's channels are time, setpoint, motor position, actuator position, motor current, supply current, supply voltage, motor
temperature and drive temperature.

Decided:

- **The viewer** belongs to neither design nor study. A design supplies parts, a study adds motion and overlays, the viewer shows them.
- **Export** goes configuration → part → profile → file. Clicking a path in the flexed view would select deformed geometry. Selection can
  come later, as a tool for measuring.
- **"Fixed" and "variable"** aren't kinds of parameter. A study says which ones it varies.
- **One kind of trial,** whether from a prototype or a simulation, with the source recorded.
- **Flat files, kept apart.** Machines, configurations, prototypes, experiments, procedures, trials and conclusions live in [`lab/`](../lab/README.md).
  Nothing there imports code, so it can move to its own repo.
- **Configurations are Markdown** with the parameters in YAML frontmatter, so the reasons sit beside the values.
- **Nothing hard-coded** that is a simple variable someone may want to change.
- **Circles stays,** as the smallest design to try each abstraction on.

## The prototype

A printed reducer with the involute tooth. It was drawn in `Attempt.FCStd` and is driven by a CubeMars RI50 KV100 through an ODrive Micro.

| Part | Is one piece with | Attached to |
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
| **Slow raise and lower** | raising, lowering | weight, speed, range of angles, passes |
| Torque ramp | raising | weight, ramp rate. Measures breaking loose, not friction while moving |
| Step response | holding, moving | weight, step size, gains |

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
[half-path-swap.md](../lab/configurations/half-path-swap.md).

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

**Done when** `lab/` has a file for the machine, the prototype and both configurations, the app reads the configurations, and Circles goes
through the same types.

- The application's code stays in `src/`. Designs are code there; everything that describes one case is in `lab/`.
- The existing trial format is kept: `metadata.json`, `signals.jsonl` and a snapshot of the drive's settings.

## 2. Baseline trials

The motor alone and the weight ramp on the involute prototype, before it is taken apart.

**Done when** `lab/` holds both experiments, their procedures and at least three trials of each, and a study concludes the friction loss with
its spread.

- Record every channel above, and stop when the current limit is reached instead of commanding past it.
- One runner drives simulations and prototypes through the same `ControlDriver`. For the prototype that is a small Python bridge in `tools/`.
  `strain-wave-odrive` stays as it is.
- [shop-day.md](shop-day.md) is the plan for the day.
- Weight, angles, plastic and print settings are guesses in `lab/` until then.

## 3. Configurations

Open, edit and save configurations in the app.

**Done when** a configuration can be opened, copied, edited and saved as Markdown, and studies open on the one that is chosen.

- Size, ring rim, bearing thickness, root clearance and which part is fixed become parameters. The app shows the wrong ratio until then.
- A number field beside each slider, which may go beyond the slider's range.
- The editor is generated from the parameters a design declares, with room for bespoke panels.
- A study declares what it needs from a design, as panels do now.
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

Step responses, on the prototype and on a simulation. The simulation is one code file for now, whose components declare design parameters, runtime inputs and effects.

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

Composing machines, designs and simulations. Backlash. Combined handles. Moving `lab/` out. A node-based editor, with shapes stored as data. A scene graph. Selecting and tracing paths in the viewer.
