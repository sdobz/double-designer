# Implementation Milestones

## Execution Protocol

Each milestone is an independent implementation assignment.

For every milestone:

1. Inspect the existing repository and relevant conventions.
2. Read ARCHITECTURE.md and IMPLEMENTATION.md.
3. Identify the exact scope of the milestone.
4. Produce a short implementation plan.
5. Implement the required functionality.
6. Add or update automated tests.
7. Run the relevant tests and build.
8. Inspect the result in the browser where applicable.
9. Report files changed, decisions made, tests performed,
   known limitations, and outstanding issues.
10. Stop for review.

Do not silently expand scope or begin the next milestone.

Preserve existing functionality.

Prefer replacing or refactoring existing implementations
over adding parallel implementations.

Do not weaken types or tests to make a milestone pass.

Each milestone should leave the project in a working state.

---

## 01 — Development Environment

Establish the development environment using conventions
from sibling projects.

Deliverables:

- Repository structure.
- TypeScript configuration.
- Build tooling.
- Development scripts.
- Formatting conventions.
- Test tooling.
- Documentation of development commands.

Acceptance criteria:

- Development environment starts successfully.
- TypeScript compilation works.
- Tests can be executed.
- Production build succeeds.
- Dependencies and configuration are documented.

## 02 — Browser Framework

Create the initial browser application.

Deliverables:

- Application entry point.
- HTML and CSS shell.
- Navigation between root and analysis pages.
- Basic page layout.
- Vite development server and hot reload.

Acceptance criteria:

- Application opens in the browser.
- Navigation works.
- Hot reload works.
- Application builds for production.
- No unnecessary framework dependencies are introduced.

## 03 — State Flow

Implement the application's state architecture.

Deliverables:

- Typed application state.
- Design state.
- Analysis state.
- Presentation state.
- Immutable state transitions.
- Derived-state computation.
- Declarative rendering.

Acceptance criteria:

- User interaction produces explicit state transitions.
- Rendering is derived from current state.
- No imperative scene mutation is required.
- Derived data is not stored as an independent source of truth.
- State transitions have automated tests.

## 04 — Geometry IR

Implement the initial geometry representation.

Deliverables:

- Point and vector types.
- Circle and ellipse.
- Parametric curves.
- Polyline.
- Closed profile.
- Open path.
- Transformations.
- Geometry serialization.

Acceptance criteria:

- Geometry definitions are independent of rendering.
- Geometry can be serialized and reconstructed.
- Transformations are deterministic.
- Types prevent invalid geometry variants.
- Mathematical operations have automated tests.

## 05 — Basic Rendering

Implement the 2D geometry viewer.

Deliverables:

- Coordinate system.
- Canvas or SVG renderer.
- Viewport transformation.
- Pan and zoom.
- Circle and ellipse rendering.
- Polyline and parametric curve rendering.
- Geometry debugging visualization.

Acceptance criteria:

- Geometry is rendered entirely from application state.
- Zoom and pan do not mutate underlying geometry.
- Changing geometry parameters updates the representation.
- Rendering works with serialized geometry definitions.

## 06 — Animation

Implement deterministic geometry animation.

Deliverables:

- Explicit animation time or angular position.
- Time-dependent geometry transformations.
- Animation controls.
- Time scrubbing.
- Play/pause.
- Arbitrary frame evaluation.

Acceptance criteria:

- Geometry can be evaluated at any specified time.
- Previous frames do not influence current geometry.
- Animation uses the same state-driven rendering pipeline.
- Paused animation can be inspected at arbitrary positions.

## 07 — Involute Gear Generation

Implement a parameterized involute gear.

Deliverables:

- Analytical involute curve.
- Base-circle handling.
- Tooth profile construction.
- Tooth replication.
- Closed gear profile.
- Parameterized gear definition.

Acceptance criteria:

- Gear profile is generated from parameters.
- Tooth count and module are configurable.
- Involute properties are covered by analytical tests.
- Profile closure is validated.
- Geometry is independent of the rendering implementation.

## 08 — CAD Export

Implement FreeCAD-native geometry export.

Deliverables:

- FreeCAD Python macro generation.
- Closed profile export.
- Open path export.
- Ellipse path export.
- Optional DXF export.

Acceptance criteria:

- Generated macro opens successfully in FreeCAD.
- Closed profiles produce valid Sketcher geometry.
- Profiles can be extruded.
- Open paths can be used as sweep paths.
- Exported geometry agrees with the source geometry
  within a documented tolerance.

## 09 — SDF Engine

Implement signed distance field evaluation.

Deliverables:

- Circle SDF.
- Ellipse SDF.
- Additional supported primitive SDFs.
- Translation and rotation.
- Union, intersection, and difference.
- Floating-point rasterization.
- Distance-field visualization.

Acceptance criteria:

- Sign convention is consistent.
- Boolean operations produce expected regions.
- Rasterization supports configurable resolution.
- Numerical results can be inspected.
- Uncertain boundary regions can be identified.
- Tests cover analytical and numerical behavior.
- Limitations of composed distance fields are documented.

## 10 — Interference Analysis

Implement the first reusable engineering analysis.

Deliverables:

- Two-geometry intersection.
- Interference visualization.
- Overlap classification.
- Approximate overlap area.
- Intersection centroid.
- Minimum separation measurements.
- Resolution and uncertainty reporting.

Acceptance criteria:

- Analysis works independently of the UI.
- Analysis accepts geometry definitions as inputs.
- Results are reproducible.
- Sampling resolution is explicit.
- Uncertain results are reported rather than silently
  classified as definitive.
- Results are covered by analytical test cases.

## 11 — Analysis Page Framework

Implement Markdown-driven engineering pages.

Deliverables:

- Markdown parsing.
- Page metadata.
- Typed code block extraction.
- Build-time compilation.
- Visualization directives.
- Analysis parameter controls.
- Reusable computation cells.

Acceptance criteria:

- Analysis pages are authored in Markdown.
- Code cells compile into ordinary TypeScript modules.
- Cells have explicit inputs and outputs.
- Pages can reuse the same analysis functions.
- Designs can be loaded into multiple analysis pages.
- No general-purpose notebook runtime is required.

## 12 — Strain Wave Gear Reconstruction

Reconstruct the existing gear design.

Deliverables:

- Circular spline definition.
- Flexspline definition.
- Elliptical wave generator.
- Existing involute tooth profiles.
- Existing flexspline deformation approximation.
- Component transformations.
- Complete mechanism visualization.

Acceptance criteria:

- Existing design parameters are represented explicitly.
- Geometry matches the original design within a
  documented tolerance.
- Components can be inspected independently.
- Arbitrary mechanism positions can be evaluated.
- The existing FreeCAD design can be used as a reference.

## 13 — Full-Cycle Interference Analysis

Apply the interference analysis to the reconstructed gear.

Deliverables:

- Angular sampling over a complete revolution.
- Clearance measurements.
- Interference measurements.
- Interference visualization.
- Clearance-versus-angle plot.
- Identification of worst-case angular positions.

Acceptance criteria:

- Results are deterministic.
- Angular resolution is configurable.
- Spatial resolution is configurable.
- Worst-case positions can be inspected visually.
- Results include numerical precision and uncertainty
  information.
- Baseline results can be saved and reproduced.

## 14 — Alternative Geometry Exploration

Introduce alternative wave generator and tooth profiles.

Deliverables:

- Alternative wave generator descriptions.
- Superellipse support.
- Parametric or periodic spline support.
- Alternative tooth profile definitions.
- Design comparison.
- Shared analysis workflows.

Acceptance criteria:

- Alternative designs use the same geometry IR.
- Existing analyses work without design-specific duplication.
- Multiple designs can be compared using identical metrics.
- Differences are visualized and quantified.

## 15 — Contact Analysis

Investigate tooth contact behavior.

Deliverables:

- Contact candidate detection.
- Contact location visualization.
- Contact migration over angular position.
- Sliding velocity estimates.
- Contact geometry metrics.

Acceptance criteria:

- Contact candidates are distinguished from actual
  mechanically loaded contact.
- Geometric assumptions are documented.
- Numerical limitations are documented.
- Results can be compared between designs.

## 16 — Advanced Mechanical Analysis

Investigate mechanical behavior beyond geometry.

Potential deliverables:

- Elastic flexspline deformation.
- Contact force estimation.
- Stress analysis.
- Friction estimation.
- Lubrication and operating-condition modeling.

Acceptance criteria:

- Physical assumptions are explicit.
- Material properties and boundary conditions are modeled.
- Results are validated against suitable analytical,
  experimental, or established numerical references.
- Geometric approximations are not presented as
  physically validated predictions.

---

# Completion Policy

A milestone is complete only when:

- Its acceptance criteria are met.
- Relevant automated tests pass.
- The application builds successfully.
- Documentation reflects the implementation.
- Known limitations are reported.
- A review has been performed.

Do not treat the existence of code as evidence of correctness.