# Lessons

Facts every task should know. Prefer a check or a doc; keep this under 4 KB.

## Checks and tools
- `tools/check` runs everything (types, unit tests, dependency direction, unused exports, acceptance) and enters the nix shell itself. Partial checks miss failures: run it before finishing. An export used by no other file fails it (`tools/**` counts as a user).
- Generated data (including the overlap table in `docs/baseline.md`): if the output is wrong, fix the script and regenerate. Never edit the output by hand.
- Trials and conclusions in `lab/` are generated. If the simulation changes on purpose, delete and regenerate them.
- Nix flakes: write `outputs = { nixpkgs, ... }:`. The local Nix passes `self`, so a bare `{ nixpkgs }:` fails to evaluate.
- `nix develop -c node --input-type=module -e ...` resolves relative imports against `$HOME`; write a script file in the repo instead (node runs `.ts` directly there).

## Code
- preact: hooks come from `"preact/hooks"` (`useContext` is NOT exported from the `"preact"` root). No global `JSX` namespace: use `import type { JSX } from "preact"`. No `Event` type either: write event handlers inline in JSX so the parameter is inferred.
- `@preact/signals` 2.12.0: NO `Signal.set()`/`update()` (write `sig.value = x`), no `watch`; `effect` returns a plain dispose function.
- tsc: dispatching a per-kind table with a union-typed value fails (`never` parameter). Make the helper generic (`<K extends Kind>(op: OpOf<K>)`), as `jsOf` and `glslOf` in `src/sdf` do.
- tsc: a tuple field such as `readonly [Value, Value, Value]` needs `as const` on a literal built separately.
- In a `requestAnimationFrame` callback, read signal values inside the callback, and allow for a canvas size of 0 (also while its column is collapsed).
- Type tests: `// @ts-expect-error` covers only the next line. Generic factories like `mountable` also infer `N` from the component's parameter, so to force an error, assign a plain object literal to an annotated `Mountable<...>`.

## Acceptance tests
- `playwright-core` has no `expect`, so no `toBeVisible`/`toBeDisabled`/`toHaveAttribute`. Use `expect(locator.isVisible()).resolves.toBe(...)`, `isDisabled()`, `getAttribute()`. `expect.poll(fn).resolves` THROWS in vitest 5: give poll an `async () =>` callback and use plain `.toBe/.toEqual`.
- `page.evaluate` callbacks can't see Node-side variables; pass every value as an argument.
- Each file starts its own vite server on its own port (4180-4185 are taken).
- The app opens on Design Selection, so click the study's button first. The collapsed column shifts the canvas right (see `accept/01-see-an-sdf.test.ts`). Pick a canvas by `aria-label` (`Viewport`, `Tooth`). Code inside `page.evaluate` can load app modules, but hide `import()` from vitest with `new Function` (see `accept/04-glsl.test.ts`).
- An acceptance test written before the app has never run past its first failure, so it may hold bugs (wrong result shapes, missing `.value`). Planners: let the task that first makes it pass fix a real test bug, without weakening any check.

## GLSL
- Built-in `sin`, `cos` and `atan` are several µm wrong at gear size. Use the scalar ops, which lower to our own.
- Headless Chromium draws in software, so a real graphics card is only ever checked by a human.

## Planning
- One test file per task, with expected values, tolerances and method settled. A task spanning three test files stalled the worker until it was split.

## FreeCAD
- 1.1 (nixpkgs#freecad, freecadcmd): `Base.Vector` uses lowercase `.x/.y/.z`; `shape.Vertexes` are `Part.Vertex`, read `v.Point.z`; a script's `__name__` is not `"__main__"`. A gear solid can hold more than teeth (the flexspline has an axle foot to z=-35 and a full circle at its tip radius in the z=0 plane).
