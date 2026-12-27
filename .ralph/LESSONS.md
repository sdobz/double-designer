# Lessons

Facts every task should know. Prefer a check or a doc; keep this under 4 KB.

- `tools/check` runs everything (types, unit tests, dependency direction, unused exports, acceptance) and enters the nix shell itself.
- Nix flakes: write `outputs = { nixpkgs, ... }:`. The local Nix passes `self`, so a bare `{ nixpkgs }:` fails to evaluate.
- preact: hooks come from `"preact/hooks"` (`useContext` is NOT exported from the `"preact"` root). No global `JSX` namespace: use `import type { JSX } from "preact"`. `@preact/signals` has `signal`, `computed` and `effect` (no `watch`); `effect` returns a plain dispose function.
- tsc: dispatching a per-kind table with a union-typed value fails (`never` parameter). Make the helper generic (`<K extends Kind>(op: OpOf<K>)`), as `lowerNode` and `jsOf` in `src/sdf` do. No cast is needed.
- In a `requestAnimationFrame` callback, read signal values inside the callback, and allow for a canvas size of 0 (also the case while its column is collapsed).
- Type tests: `// @ts-expect-error` covers only the next line. Generic factories like `mountable` also infer `N` from the component's parameter, so to force an error, assign a plain object literal to an annotated `Mountable<...>`.
- Acceptance tests: `playwright-core` has no `expect`, so there is no `toBeVisible`/`toBeDisabled`/`toHaveAttribute`. Use `expect(locator.isVisible()).resolves.toBe(...)`, `isDisabled()`, `getAttribute()`. `expect.poll(fn).resolves` THROWS in vitest 5: give poll an `async () =>` callback and use plain `.toBe/.toEqual`.
- Acceptance tests: Playwright `page.evaluate` callbacks can't see Node-side variables; pass every value as an argument. Each file starts its own vite server on its own port (4180, 4181 are taken).
- Acceptance tests: the app opens on Design Selection, so click the demo's button first. The collapsed column shifts the canvas right; see `accept/01-see-an-sdf.test.ts` for how to size and offset.
- An acceptance test written before the app has never run past its first failure, so it may hold bugs. Planners: let the task that first makes it pass fix a real test bug, without weakening any check.
- FreeCAD 1.1 (nixpkgs#freecad, freecadcmd): `Base.Vector` uses lowercase `.x/.y/.z`; `shape.Vertexes` are `Part.Vertex`, read `v.Point.z`; a script's `__name__` is not `"__main__"`. The flexspline `InvoluteGear.Shape.brp` is one solid with an axle foot to z=-35, so min-vertex-z is not the tooth plane (teeth at z=0/5); see `tools/extract-outlines.py`. The committed `designs/attempt.outlines.json` flexspline set therefore contains, besides the 288-edge tooth wire, a 145-edge full circle at r=37 (a seam wire at z=0) that no 2D SDF of the solid toothed disc can match (worst 1.11288 mm at gap centres 2.5°+5k°); the clean 288-edge profile is the z=5 plane.
