# Implementation Strategy

## Technology Stack

### Language

TypeScript with strict type checking.

Prefer explicit types, discriminated unions, and pure functions.

Avoid `any` and implicit type coercion.

Use branded types or lightweight wrappers for units where
appropriate.

### Runtime and Build

- Browser-native application.
- Vite for development server, hot reload, and production builds.
- TypeScript compilation through the Vite toolchain.
- ES modules.
- Local-first operation.
- No application backend or database initially.

Use the sibling projects as the reference for repository
structure, package management, formatting, and development
conventions.

Do not introduce a framework unless an implementation need
demonstrates its value.

### UI

Use ordinary HTML and CSS.

Adopt the React state-to-representation mental model without
requiring React itself.

Prefer declarative rendering and explicit state transitions.

Keep UI components separate from geometry and analysis code.

### State Management

Use a single authoritative application state.

Organize state into:

- Persistent State - survives application reload
- Navigation State - state derived from how a user navigates through a program. stored in the url, survivies a reload
- Flash State - state derived from how a user operates the program. ephemeral, does not survive reloads

State does NOT need to be named as such, instead have a clear intention about the lifecycle of a data structure

Do not mix state lifecycles in the same data structure

Implement immutable state transitions.

Derive geometry, numerical results, and rendering inputs from
state using pure functions.

Do not independently mutate derived representations.

Use memoization or caching only as an optimization. Cached
results must remain reproducible from their inputs.

### Data Persistence

Use JSON for serialized design definitions and configuration.

Design files should be independent of analysis pages.

Keep transient presentation state separate from persistent
design parameters.

Use versioned data formats when the schema evolves.

## Application Organization

Suggested structure:

    src/
      app/
        state/
        pages/
        components/

      geometry/
        types.ts
        primitives/
        curves/
        profiles/
        transforms/
        boolean/

      sdf/
        primitives/
        composition/
        raster/
        evaluation/

      analysis/
        interference/
        kinematics/
        contact/

      rendering/
        canvas/
        svg/
        webgl/

      cad/
        freecad/
        dxf/

      core/
        units/
        math/
        utilities/

    designs/
      baseline.json

    analyses/
      geometry.md
      kinematics.md
      interference.md

    tests/

    public/

## Geometry Intermediate Representation

Implement a small typed, serializable geometry IR.

Initial geometry types:

- Point.
- Vector.
- Circle.
- Ellipse.
- Parametric curve.
- Polyline.
- Closed profile.
- Open path.
- Composite geometry.
- Geometric transformation.

Geometry definitions must not depend on Canvas, SVG, WebGL,
or FreeCAD.

Use discriminated unions for geometry types.

Prefer analytic evaluation where available.

Support explicit transformations, including translation,
rotation, scaling, and coordinate-system changes.

Keep curves and paths distinct from closed regions.

A path must not be assumed to represent a filled shape.

## Signed Distance Fields

SDF is a first-class geometry evaluation strategy.

Use the convention:

- Negative: inside.
- Zero: boundary.
- Positive: outside.

Implement analytic distance functions for basic primitives.

Implement Boolean operations:

- Union: min(a, b).
- Intersection: max(a, b).
- Difference: max(a, -b).

Distinguish signed implicit fields from exact Euclidean
signed distance fields. Boolean composition does not
necessarily preserve exact distance magnitudes.

Support transformations and coordinate evaluation.

## Rasterization

Implement a configurable 2D rasterizer.

The rasterizer evaluates geometry at sample locations and
stores floating-point signed distance values.

Define:

- World-space bounds.
- Spatial sampling interval.
- Raster dimensions.
- Coordinate-to-pixel mapping.
- Distance-field storage.

Do not reduce the raster to a binary occupancy bitmap.

Support uncertainty classification near boundaries.

For exact SDFs sampled at pixel centers, use the sampling
interval to establish conservative spatial bounds.

Where distance exactness is unavailable, expose the
limitations rather than claiming equivalent guarantees.

Support refinement of uncertain or interesting regions.

Begin with a CPU reference implementation.

GPU acceleration can be added later without changing the
geometry definitions or analysis interfaces.

## Rendering

Begin with Canvas or SVG for 2D visualization.

Use a consistent world coordinate system.

Implement:

- Pan.
- Zoom.
- Viewport transformation.
- Geometry rendering.
- Debug visualization.
- Distance-field visualization.

Treat rendering as a pure consequence of application state
and derived geometry.

Introduce WebGL/GLSL for interactive SDF visualization when
useful.

Do not make GPU rendering the authoritative source of
numerical analysis results.

## Animation

Represent animation time or mechanism angle as an explicit
input to geometry evaluation.

A mechanism should be renderable at any arbitrary time or
angle, independently of previous frames.

Use requestAnimationFrame only to advance the animation input.

The resulting geometry must be reproducible from the
mechanism definition and the selected time.

## Analysis Pages

Use Markdown files as the primary authoring format for
engineering investigations.

Prefer a small build-time Markdown processor with custom
directives and typed code blocks.

Do not implement a general-purpose notebook runtime.

Each analysis page should define:

- Title and description.
- Required design inputs.
- Analysis parameters.
- Explanatory Markdown.
- Typed computation cells.
- Visualization directives.

Code blocks should be compiled into ordinary TypeScript
modules or functions at build time.

Cells should have explicit inputs and outputs.

Avoid arbitrary browser-side evaluation of Markdown code.

The build process should produce ordinary application modules
that can be inspected, tested, and type-checked.

Investigations should reuse shared geometry and analysis
functions rather than duplicating implementations.

## CAD Integration

### FreeCAD

Generate FreeCAD Python macros.

The macros should create native FreeCAD geometry from
serialized geometry definitions.

Initial supported outputs:

1. Closed 2D profiles suitable for extrusion.
2. Open 2D paths suitable for sweeps.
3. Elliptical bearing paths.
4. Named geometry objects.

Use Sketcher geometry where appropriate.

Validate wire closure and geometric continuity before export.

Keep the FreeCAD adapter independent of the main application.

### DXF

Provide DXF as a secondary interchange format.

Prefer native arcs, circles, and supported curve entities
where possible.

Document any spline or polyline approximations.

## Testing

Establish analytical unit tests for mathematical primitives.

Test:

- Curve evaluation.
- Involute properties.
- Transformations.
- Coordinate conversions.
- SDF signs.
- Boolean composition.
- Rasterization.
- Distance bounds.
- Profile closure.
- CAD export geometry.

Test numerical convergence as resolution increases.

Maintain a CPU reference implementation for comparisons
against any future GPU implementation.

## Dependency Policy

Start with:

- TypeScript.
- Vite.
- A test runner such as Vitest.

Avoid additional dependencies until a concrete requirement
justifies them.

Do not introduce a state-management framework, geometry
kernel, physics engine, database, or 3D rendering library
prematurely.

Reevaluate these decisions as the application grows.