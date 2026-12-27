# Lessons

Facts every task should know. Prefer a check or a doc; keep this under 4 KB.

- Nix 2.34.6 flakes: write `outputs = { nixpkgs, ... }:` — the local Nix injects `self` into the outputs lambda, and a bare `{ nixpkgs }:` fails to evaluate.

