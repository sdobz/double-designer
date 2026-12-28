# Architecture

How the system fits together. For how to write and change the code, see [design.md](design.md).

    design (JSON) -> geometry AST -> scalar graph -> backend -> pixels, numbers, DXF

## Geometry is an SDF AST

The AST is the only source of truth for shape. It is plain serializable data, built by TypeScript functions.
A text parser can be added later without changing anything downstream.
Negative is inside, zero is the boundary, positive is outside. Units are mm and radians.

Two levels:

- **Geometry AST**: what a designer says. Circle, involute flank, union, offset, rotate, place along curve.
- **Scalar graph**: what a machine runs. A DAG of about 20 operations: `add`, `mul`, `sqrt`, `min`, `atan2`, `floor`...
  with inputs `x`, `y` and named parameters.

Each geometry node is lowered to the scalar graph once. Backends only see scalar operations, so:

- a new shape needs no backend work, and a new backend needs no shape work;
- backends cannot disagree about what a shape is, only about rounding;
- derivatives can be generated from the graph, giving normals (d/dx, d/dy) and boundary motion (d/dangle).

Mechanism angle and design values are parameters, not baked constants. Scrubbing never rebuilds or recompiles.

## Backends

1. **TypeScript**: first, and the reference. Used for the first renderer, tests, measurement and export.
2. **GLSL**: generated, never handwritten shape code. Used for display only.
3. **Later**: a direct graphics IR. Browsers accept only GLSL (WebGL) or WGSL (WebGPU), so SPIR-V needs a native host.
   In the browser, the ways around shader source are WebAssembly on the CPU, or one fixed shader that interprets
   the scalar graph as bytecode.

## Distance quality

Every node keeps the zero boundary correct. Not every node keeps distances correct: `min`/`max` and bent space do not.
Nodes state whether they are exact, and measurements must not trust a distance from an inexact one.

## Mechanism model

First model: teeth are rigid, and sit on an inextensible pitch curve by arc length, normal to the curve. 2D only.
It ignores tooth bending, cup coning and load. The model is an AST plus a function from (design, angle) to its parameters, so it can be
replaced. The maths is in [mechanism.md](mechanism.md).

## App

Preact, signals, Vite and strict TypeScript. The angle signal feeds the renderer directly, without re-rendering the UI.

- `src/sdf` and `src/mechanism` never import UI code. The same code runs headless for tests and agents.

## Principles

A design principle is data: a relation, the shapes involved, the range of angles it covers, and a tolerance.

| Principle | Meaning |
|---|---|
| tangent | both SDFs are 0 at a point, normals opposed |
| gap `g` | smallest distance between the boundaries is `g` |
| sliding | at contact, relative velocity along the normal is 0 and along the tangent is not |

Evaluating one returns a residual in mm, or mm per radian for velocity, and where it is worst. People see it drawn. Agents read the numbers.
