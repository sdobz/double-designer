# Code design

Code goes append-only when adding beside the old code is easier than changing it: a second renderer path, another
optional flag, a `drawGearNew`. The patterns here give each kind of change one place to go. The process rules make
changing existing code part of the job.

## Where changes go

| Change | Goes in | Should not touch |
|---|---|---|
| New shape or combinator | one geometry node definition | backends, UI |
| New scalar operation (rare) | the op union, then every backend | geometry nodes, except those using it |
| New backend | one module implementing `Backend` | geometry, mechanism |
| New tooth or wave generator | a function returning AST | renderer, measurements |
| New mechanism model | a function `(design, angle) -> AST` | shapes, backends |
| New measurement | a pure function over evaluators | UI, mechanism |
| New principle relation | one relation definition | the evaluation loop, drawing code for other relations |
| New UI control | a component and a state action | everything under `src/sdf` and `src/mechanism` |

If a change doesn't fit its row, the boundary is wrong. Fix the boundary first, in its own commit, then make the change.

## Patterns

**Closed unions, one definition per kind.** AST nodes, scalar ops, principles and actions are discriminated unions.
Everything known about a kind lives in one typed table entry, so a missing case is a compile error, not a runtime default:

```ts
const nodes: { [K in Node["kind"]]: NodeDef<Extract<Node, { kind: K }>> } = {
  circle: { exact: true, lower: (n, p, g) => g.sub(g.hypot(p.x, p.y), n.radius) },
  // ...
};
```

No `default:` branches over our own unions, and no `if (node.kind === "gear")` outside the table.

**Composition over options.** A rounded, rotated tooth is `rotate(offset(tooth, r), a)`, not `tooth({ round: r, angle: a })`.
A boolean parameter that changes what a function does is two functions.

**Interpreter with interchangeable backends.** Callers depend on the `Backend` interface, never on a specific backend.
One shared test suite runs against every backend. A fix for one backend's quirk stays inside that backend.

**Pure core, thin shell.** `src/sdf`, `src/mechanism` and `src/measure` are pure functions: no DOM, clock, files or globals.
Canvas, URL, storage and animation frames live at the edge. An animation frame only advances the angle.

**State goes one way.** Action, reducer, new immutable state, derived values, view. Derived values are computed, and may be
cached, but are never stored as state. A cache must be deletable without changing any result.

**State is separated by lifetime.** Three types that are never merged into one structure:

- persistent: the design, survives reload in a file or storage
- navigation: view, angle and selection, survives reload in the URL
- transient: hover and drag, lost on reload

**Parse at the edge.** JSON and URL input is validated once into strict types. Inside, no re-checking, `any`, casts to
silence errors, or optional fields meaning "old format".

**Names carry units** where a mix-up is possible: `angleRad`, `gapMm`.

## Dependency direction

    app -> render -> sdf
    app -> measure -> mechanism -> sdf
    app -> principles -> measure

Arrows never reverse. `sdf` imports nothing from the project. `tools/check` enforces this.

## Changing code

- **Replace, don't add beside.** When a new version lands, the old one and its tests go in the same milestone.
  No `v2`, `new`, `legacy` or commented-out code. Git remembers.
- **No compatibility layers inside the project.** Change the signature and every caller. The one exception is saved design
  files: they carry a `version`, and old ones are upgraded at the parse step only.
- **Abstract on the second real use, not the first.** Two similar things may stay separate until it's clear they change for the
  same reason. If a shared function grows flags to suit its callers, split it again.
- **Search before writing.** Look for an existing function first. Extending or generalising it beats a near-copy.
- **Move, then change.** Refactors that keep behaviour are separate commits from ones that alter it.
- **Never weaken a type, tolerance or test to get a pass.** If the test is wrong, say why in the commit.
- **Tests describe behaviour through public functions,** so internals can be rewritten without rewriting tests.

## Dependencies

Add one when it replaces real work, and record why in the commit. Wrap it only if we would plausibly swap it.
