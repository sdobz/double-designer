# Lessons

Facts every task should know. Prefer a check or a doc; keep this under 4 KB.

- `tools/check` runs everything (types, unit tests, dependency direction, unused exports, acceptance) and enters the nix shell itself. An export used by no other file fails it.
- Generated data: if a script's output is wrong, fix the script and regenerate. Never filter or edit the committed output by hand.
- Nix flakes: write `outputs = { nixpkgs, ... }:`. The local Nix passes `self`, so a bare `{ nixpkgs }:` fails to evaluate.
- `nix develop -c node --input-type=module -e ...` resolves relative imports against `$HOME`; run a script file instead.
- preact: hooks come from `"preact/hooks"` (`useContext` is NOT exported from the `"preact"` root). No global `JSX` namespace: use `import type { JSX } from "preact"`. `@preact/signals` has `signal`, `computed` and `effect` (no `watch`); `effect` returns a plain dispose function. @preact/signals 2.12.0 (signals-core 1.15.0) has NO `Signal.set()`/`update()`: write with `sig.value = x`. No `Event` type from the `"preact"` root: write event handlers inline in JSX and let the parameter be inferred.
- tsc: dispatching a per-kind table with a union-typed value fails (`never` parameter). Make the helper generic (`<K extends Kind>(op: OpOf<K>)`), as `lowerNode` and `jsOf` in `src/sdf` do. No cast is needed.
- In a `requestAnimationFrame` callback, read signal values inside the callback, and allow for a canvas size of 0 (also the case while its column is collapsed).
- Type tests: `// @ts-expect-error` covers only the next line. Generic factories like `mountable` also infer `N` from the component's parameter, so to force an error, assign a plain object literal to an annotated `Mountable<...>`.
- Acceptance tests: `playwright-core` has no `expect`, so there is no `toBeVisible`/`toBeDisabled`/`toHaveAttribute`. Use `expect(locator.isVisible()).resolves.toBe(...)`, `isDisabled()`, `getAttribute()`. `expect.poll(fn).resolves` THROWS in vitest 5: give poll an `async () =>` callback and use plain `.toBe/.toEqual`.
- Acceptance tests: Playwright `page.evaluate` callbacks can't see Node-side variables; pass every value as an argument. Each file starts its own vite server on its own port (4180, 4181, 4182 are taken).
- Acceptance tests: the app opens on Design Selection, so click the demo's button first. The collapsed column shifts the canvas right; see `accept/01-see-an-sdf.test.ts` for how to size and offset.
- An acceptance test written before the app has never run past its first failure, so it may hold bugs. Planners: let the task that first makes it pass fix a real test bug, without weakening any check.
- FreeCAD 1.1 (nixpkgs#freecad, freecadcmd): `Base.Vector` uses lowercase `.x/.y/.z`; `shape.Vertexes` are `Part.Vertex`, read `v.Point.z`; a script's `__name__` is not `"__main__"`. A gear solid can hold more than teeth (the flexspline has an axle foot to z=-35 and a full circle at its tip radius in the z=0 plane).
- Ellipse arcs (docs/mechanism.md): `arc` is scaled so the whole curve is 2π; raw mm arc length = `arc * perimeter/(2π)` (baseline: arc*36).
- Ellipse formulas (docs/interfaces.md): the outward normal is (b·cos t, a·sin t)/len, but the curve point is (a·cos t, b·sin t) — different products; mixing them up only shows up when a ≠ b (round paths hide it).
