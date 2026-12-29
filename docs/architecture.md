# Architecture

How the system fits together. For how to write and change the code, see [design.md](design.md).

    configuration (Markdown) -> shapes -> scalar graph -> JavaScript or GLSL -> numbers, pixels, DXF

## Folders

| Folder | Knows about |
|---|---|
| `src/assemblies/<name>` | one assembly each. The actuator has its simulation, channels and friction study, and a folder for its reducer |
| `src/workspace` | the application around a study: columns, panels, sliders |
| `src/viewer` | looking at a scene: camera, drawing, dragging |
| `src/sdf` | shapes, the scalar graph, and what it compiles to |
| `src/lab` | experiments on any assembly: configurations, procedures, running trials, and comparing them. It reads the text of the files in `lab/`, but never the disk |

Assemblies use the other four, and those never import an assembly: they are the program, and an assembly is what it is used on. See
[assemblies.md](assemblies.md). What only one assembly needs stays in its folder: a tooth is part of the
strain wave, even though it is geometry. When a second assembly needs it, it moves to `src/sdf`.

## Geometry is signed distance

Negative is inside, zero is the boundary, positive is outside. Units are mm and radians. Two levels:

- **Shapes**: what a designer says. Circle, tooth, union, rotate, place along a curve. A shape is anything that can write its distance as
  scalar operations, so any study can define its own.
- **Scalar graph**: what a machine runs. A DAG of about 20 operations: `add`, `mul`, `sqrt`, `min`, `atan2`, `floor`...
  with inputs `x`, `y` and named parameters. It is plain serializable data.

Each shape is lowered to the scalar graph once. Backends only see scalar operations, so:

- a new shape needs no backend work, and a new backend needs no shape work;
- backends cannot disagree about what a shape is, only about rounding;
- derivatives can be generated from the graph, giving normals (d/dx, d/dy) and boundary motion (d/dangle).

Mechanism angle and design values are parameters, not baked constants. Scrubbing never rebuilds or recompiles.

## Backends

1. **JavaScript**: the reference, in 64 bits. Used for tests, measurement, picking and export.
2. **GLSL**: generated, never handwritten shape code. Used for display only. An acceptance test holds it to the reference.
3. **Later**: a direct graphics IR. Browsers accept only GLSL (WebGL) or WGSL (WebGPU), so SPIR-V needs a native host.
   In the browser, the ways around shader source are WebAssembly on the CPU, or one fixed shader that interprets
   the scalar graph as bytecode.

## Distance quality

Every shape keeps the zero boundary correct. Not every shape keeps distances correct: `min`/`max` and bent space do not.
Measurements must not trust the size of a distance from an inexact one.

## Mechanism model

First model: teeth are rigid, and sit on an inextensible pitch curve by arc length, normal to the curve. 2D only.
It ignores tooth bending, cup coning and load. The model is a shape plus a function from (design, angle) to its parameters, so it can be
replaced. The maths is in [mechanism.md](mechanism.md).

## App

Preact, signals, Vite and strict TypeScript. The angle signal feeds the renderer directly, without re-rendering the UI.

- `src/sdf`, and everything in `src/assemblies/actuator` except `reducer/studies.ts`, has no UI code. The same code runs headless for tests and agents.

## Principles

A design principle is data: a relation, the shapes involved, the range of angles it covers, and a tolerance.

| Principle | Meaning |
|---|---|
| tangent | both SDFs are 0 at a point, normals opposed |
| gap `g` | smallest distance between the boundaries is `g` |
| sliding | at contact, relative velocity along the normal is 0 and along the tangent is not |

Evaluating one returns a residual in mm, or mm per radian for velocity, and where it is worst. People see it drawn. Agents read the numbers.
