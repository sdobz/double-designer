At this point milestone 4b is complete and we have a new proposed tooth geometry.
Next step is to make the software useful for my next prototype.

## Desired workflow

Here is the workflow I want:
1. Choose fixed parameters (size, reduction ratio)
2. Use studies to iteratively fit variable parameters (interference, angles, displacement)
3. Export undeformed profiles

## Design Management

Right now the Design is ephemeral, and tied to the study

Facts:
- Each study requires a set of parameters
- Each study is a workspace
- Many studies can use the same parameters
- A "needs" system exists
- There is a heirarchy of columns

From this I want to derive a new top level "Design" semantic
- [ ] Add a workspace called... design manager.
It allows the administration of designs in the abstract, creating copying exporting importing etc.

For each design we need a design editor. This could be either bespoke per design, or derived from the parameters.
Likely it will be a combination of both: there are a selection of panels, similar to how a study has a selection of sliders
Each slider has parameters

- [ ] Create editors for each design

Once a design is selected we can open studies on it.
- [ ] Describe mapping/registry between studies and designs, it is not 1:1

Design decisions:
- Viewer panel - is this part of the design, or study?
    - It is semantically a visualizer of the design
    - the study can also influence it (for example, contact study)

## Parameter Iteration

Right now there are many parameters and it is difficult to understand how they impact performance

I want to start building institutional knowledge about reducer characterization which requires experiments.

I have one existing prototype, which is 3d printed from the parameters in the Attempt FreeCAD file

The desired final result is essentially:
- Describe a Design as a set of parameters
- Describe a Machine as a set of components
- Describe a Study as a set of resulting data

Simulate the study, run the prototype
Compare the results.

By honing the simulation against the machine we can create an accurate digital double.

One is clearance, which is derived from:
- manufacturing tolerance
- backlash desire
- friction desire

Another is displacement, which is derived from:
- friction desire

- [ ] Describe the prototype
- [ ] Visualize the prototype
- [ ] Simulate the prototype
- [ ] Characterize the prototype

## Export

Export issues
I need to export the strain wave design. There are a couple ways I can see
- [ ] Add export capabilities

Design decisions:
- As a workspace? Each Shape has a reasonable assumption about what it needs to export, it could be hardcoded
- As a tool? I would love to be able to have a "path selection" tool where I can click a path in the visualizer and attach a persistent selection

Potential implementation plan:
- Add a "selection point" event that Shapes can/must register
- A selection is tied to the current parameters of the Shape. For example, it would move as the strain wave deforms
- A selection is displayed in the ???? workspace
- A selection can be a view anchor
- A selection can be visualized/transformed
    - Snap to XYZ
    - Path trace

We need to choose how far to abstract in this iteration. For example, we could
- Expose a scene graph similar to most cad systems
- Leave the tool special purpose as I am next just making one strain wave prototype


## Next steps

- Refine semantics
    - Refine/unify names: Prototype, simulation, export, selection, workspace
    - Organize into features
    - Tie into existing features
- Decide layers of abstraction
    The eventual goal is to be a digital double description tool and to establish continuity between the design space and the physical world
    Right now I am not interested in the browser being a design tool, everything is too special purpose and one off to generalize
    Instead I want the code to be ORGANIZED like a design tool, with clean boundaries and good separation of concerns.
    Once the code settles we can start building firm abstractions
    This uncertainty is visible in the export tool. Should it be Design > Visualizer > Scene > Selection > Export? Or Design > Shape > Export?
- Describe simulation
    Eventually this could all be node based. For now it will just be a single code file. I would like to refine what a simulation is to this program, and describe the interface. The UI and implementation should be loosely coupled similar to the needs system. Each component requires some "design parameters" and "runtime parameters" and produces some sort of effect. Even if there isn't abstraction yet I want to see these details called out in code / types / names
- Describe studies
    What is the best way to refine parameters? I would love to see a running simulation executing a test program with a rolling average of things like friction loss, backlash, power consumption, with a weighted metric describing "performance", then backfeeding that value into the parameters
