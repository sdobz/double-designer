# Record: vibes/01-see-an-sdf.md

## Task: 1-dev-shell-and-packages

### Attempt 1: 1. Dev shell and packages (2026-12-27T19:30)
<!-- worker: add Facts / Dead ends / Next bullets below -->

Facts:
- All files created: flake.nix, .envrc, .gitignore (git added before first nix develop), package.json (scripts from docs/interfaces.md § Tooling), tsconfig.json, index.html, src/app/main.tsx. flake.lock + rest staged.
- npm deps installed --save-exact; lockfile present. Installed: typescript 5.9.3, vite 8.4.6, playwright-core 1.66.1, vitest 5.1.2, knip 6.59.0, dependency-cruiser 18.9.1.
- Verify command exits 0 in dev shell: Chromium 159.0.8154.107, node 24.22.3, vite build ok, typecheck ok.

Dead ends:
- Nix 2.34.6's call-flake.nix passes `self` into the flake's outputs lambda unconditionally, so `outputs = { nixpkgs }:` fails with "unexpected argument 'self'". Fix: `outputs = { nixpkgs, ... }:`. Every future flake in this repo needs the `...`.

Next:
- Done. Task 2 is the acceptance test `accept/01-see-an-sdf.test.ts` (expected to fail until a canvas exists).

Result: done; log: .ralph/logs/vibes-01-see-an-sdf-md--1-dev-shell-and-packages--worker-1798399852397.log

### Done: 1. Dev shell and packages
