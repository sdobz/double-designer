# Architectural Principles

## Purpose

Build a local-first, browser-based computational geometry and
mechanical analysis environment.

The initial application is strain wave gear design and analysis,
but the underlying system should be useful for exploring other
parametric mechanical systems.

The goal is not simply to generate geometry. It is to understand
how geometry is constructed, how components interact, and how
design decisions influence mechanical behavior.

The application should make engineering investigations visible,
interactive, reproducible, and inspectable.

## Core Principles

### 1. State Produces Representation

The application follows a unidirectional state model.

State is the authoritative description of the application.
Geometry, analysis results, and visualizations are derived from it.

User interaction produces new state, which produces new
representations.

Avoid imperative mutation of scenes, geometry, or rendering
surfaces as a means of maintaining application state.

Prefer deterministic functions and explicit data dependencies.

The architecture should make it easy to answer:

- What state produced this representation?
- Which parameters influence this result?
- What changes when a parameter changes?
- Can this result be reproduced?

### 2. Analytical Before Numerical

Prefer analytical solutions wherever practical.

Analytical solutions are generally cheaper to evaluate, easier
to reason about, and easier to validate than numerical
approximations.

Use numerical methods when analytical solutions are impractical.

Prefer deterministic mathematical computation over agent-based
reasoning for engineering calculations.

### 3. Geometry Is Data

Geometry should have an explicit, inspectable representation
independent of its visualization or CAD implementation.

The geometry representation should describe mathematical
objects and their relationships rather than application-specific
rendering instructions.

A single geometry definition should support multiple uses:

- Visualization.
- Transformation.
- Geometric queries.
- Analysis.
- CAD export.
- Manufacturing geometry generation.

The representation should remain serializable and reproducible.

### 4. Approximation Must Be Explicit

Distinguish exact mathematical definitions from numerical
approximations.

Every discretized calculation should have an identifiable
resolution, precision, and applicable error bound.

Approximation should not silently become authoritative truth.

Where possible, calculations should expose uncertainty and
allow refinement.

### 5. Reusable Engineering Investigations

A design describes what is being investigated.

An analysis describes how an engineering question is answered.

These should be independent.

The same design should be usable by multiple analyses.
The same analysis should be usable with multiple designs.

Analysis pages should explain their methodology, assumptions,
inputs, intermediate computations, and results.

Intermediate results should be inspectable.

### 6. Visualization Is an Engineering Tool

Visualization is not merely presentation.

It should expose intermediate geometric and mathematical
operations so that users can understand why a result exists.

The user should be able to explore parameter spaces and observe
the consequences of changes immediately.

Favor representations that explain construction and behavior
rather than merely showing final geometry.

### 7. CAD Is an Interoperability Boundary

The application should own its design definitions and
mathematical representations.

External CAD systems consume generated geometry.

Integration should preserve geometric precision and make
manufacturing geometry easy to transfer.

Avoid unnecessarily recreating an external CAD system's
functionality.

### 8. Small, Durable Technology

Prefer a small dependency surface, understandable code,
standard formats, and browser-native capabilities.

Dependencies should solve concrete problems rather than
introduce architectural requirements.

The system should remain understandable and maintainable
without depending on a particular AI model or development tool.

### 9. Incremental Capability

Build the smallest useful version of each capability.

Establish a trustworthy geometric and analytical foundation
before introducing sophisticated physical simulation.

Avoid building general-purpose infrastructure without a
demonstrated application.

## Initial Engineering Application

The first application is a strain wave gear comprising:

- Circular spline.
- Deformed flexspline.
- Elliptical wave generator.

The initial investigation concerns the geometric behavior of
an existing design using involute tooth profiles.

The first objective is to reconstruct the design and characterize
interference and clearance throughout a complete revolution.

Subsequent investigations will explore alternative wave generator
profiles, tooth profiles, and contact behavior.

## Long-Term Vision

A programmable mechanical laboratory in which:

- Designs are parameterized and reproducible.
- Geometry is mathematically described.
- Transformations are inspectable.
- Analyses are reusable.
- Visualizations are interactive.
- CAD geometry is exportable.
- Engineering assumptions and approximations are explicit.

The system should make it possible to move from a design idea
to a geometrically characterized mechanical component without
losing visibility into the underlying mathematics.