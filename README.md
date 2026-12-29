# strain-wave

A program for creating digital doubles, and the first one made with it: an actuator with a strain wave reducer. A digital double is a simulation and a
prototype of the same machine, each used to improve the other. [docs/assemblies.md](docs/assemblies.md) says which is which, and defines the words.

**The program**

- [docs/assemblies.md](docs/assemblies.md): assemblies, parts, configurations, experiments and trials
- [docs/ui.md](docs/ui.md): the workbenches
- [docs/workbench-interfaces.md](docs/workbench-interfaces.md): names and signatures of the workbenches still to be built
- [docs/architecture.md](docs/architecture.md): how it fits together, the folders, and why
- [docs/design.md](docs/design.md): code patterns, and rules for changing code
- [docs/interfaces.md](docs/interfaces.md): names, signatures and data shapes, and the tooling
- [docs/milestones.md](docs/milestones.md): the development arc

**The actuator**

- [docs/manufacturing-workflow.md](docs/manufacturing-workflow.md): the prototype, and the loop of building real reducers
- [docs/baseline.md](docs/baseline.md): the existing reducer we validate against
- [docs/mechanism.md](docs/mechanism.md): the maths of the strain wave
- [docs/reducer-interfaces.md](docs/reducer-interfaces.md): names, signatures and data shapes of the reducer
- [docs/flex-spline-geometry.md](docs/flex-spline-geometry.md): what a new tooth and cup must do, and the proposed shape
- [docs/friction.md](docs/friction.md): how the simulation and the study work out a reducer's friction
- [docs/test-stand.md](docs/test-stand.md) and [docs/shop-day.md](docs/shop-day.md): measuring the prototype
- [lab/](lab/README.md): its parts, controls, experiments, procedures and trials, kept as flat files

## Run it

```bash
nix develop -c npm ci
nix develop -c npm run dev
```

`tools/check` typechecks and runs the unit, acceptance and lint steps. In the browser: drag a circle to move it, drag the background to pan, and scroll to zoom.

## Trials

A trial runs a procedure on the assembly and writes a folder, which is never overwritten: delete the folder to run it again.

```bash
nix develop -c node tools/run-trial.ts lab/actuator/procedures/involute-simulated.md lab/actuator/trials/involute-simulated
```

The study compares trials and prints a conclusion to standard output:

```bash
nix develop -c node tools/actuator/compare-friction.ts --a lab/actuator/trials/half-path-simulated --b lab/actuator/trials/involute-simulated
```
