# Lessons

Facts every task should know. Prefer a check or a doc; keep this under 4 KB.

- Nix 2.34.6 flakes: write `outputs = { nixpkgs, ... }:` — the local Nix injects `self` into the outputs lambda, and a bare `{ nixpkgs }:` fails to evaluate.
- preact: hooks are `import ... from "preact/hooks"`; `@preact/signals@2` has `signal`/`effect` (no `watch`); `effect(cb)` returns a `DisposeFn` that is a function.
- tsc: dispatching a per-kind table with a union-typed value fails (`never` parameter). Make the helper generic (`<K extends Kind>(op: OpOf<K>)`), as `lowerNode` and `jsOf` in `src/sdf` do.

- tools/check: re-exec pattern (`exec nix develop --command tools/check` when CHROMIUM_PATH unset) works; flake dev shell is cached, a full typecheck+test+deps+unused check takes ~10 s.
