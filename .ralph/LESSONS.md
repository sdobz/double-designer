# Lessons

Facts every task should know. Prefer a check or a doc; keep this under 4 KB.

- `tools/check` runs everything (types, unit tests, dependency direction, unused exports, acceptance) and enters the nix shell itself.
- Nix flakes: write `outputs = { nixpkgs, ... }:`. The local Nix passes `self`, so a bare `{ nixpkgs }:` fails to evaluate.
- preact: hooks come from `"preact/hooks"` (`useContext` is NOT exported from the `"preact"` root). No global `JSX` namespace: use `import type { JSX } from "preact"`. `@preact/signals` has `signal` and `effect` (no `watch`); `effect` returns a plain dispose function.
- tsc: dispatching a per-kind table with a union-typed value fails (`never` parameter). Make the helper generic (`<K extends Kind>(op: OpOf<K>)`), as `lowerNode` and `jsOf` in `src/sdf` do. No cast is needed.
- In a `requestAnimationFrame` callback, read signal values inside the callback, and allow for a canvas size of 0.
- Playwright `page.evaluate` callbacks run in the page and can't see Node-side variables. Pass every value as an argument.
- An acceptance test written before the app has never run past its first failure, so it may hold bugs. Planners: let the task that first makes it pass fix a real test bug, without weakening any check.
- `Program.bind(params)` already returns a `Field`; a `computed` over the design re-binds into a fresh fields object on every change, so viewport effects track it.
- Type tests: `// @ts-expect-error` covers only the next line; and `mountable`-style generic factories infer `N` from the component param too, so pin the annotated type on a plain object literal to force the intended error.
- `playwright-core` (no test runner) doesn't export `expect`: vitest's `expect` lacks `toBeVisible`/`toBeDisabled`/`toHaveAttribute`. Use `expect(locator.isVisible()).resolves.toBe(...)`, `isDisabled()`, `getAttribute()`; `expect.poll(fn).resolves` THROWS in vitest 5 ("not supported in combination with .resolves") — use an `async () =>` poll callback and plain `.toBe/.toEqual`.
