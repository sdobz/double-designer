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

## Task: 2-acceptance-test

### Attempt 1: 2. Acceptance test (2026-12-27T19:34)
<!-- worker: add Facts / Dead ends / Next bullets below -->

### Attempt 2: 2. Acceptance test (complete)
- `Facts:`
  - Colors (docs/interfaces.md § Rendering): background 255,255,255; a 158,202,225; b 199,233,192; overlap 214,40,40.
  - `accept/01-see-an-sdf.test.ts` written per spec: Vite dev server on 4180 via `createServer`+`listen()`, chromium via `playwright-core` with `CHROMIUM_PATH`, 800x600 viewport, 3 s canvas wait, `expect.poll` for every awaited repaint, pixel reads via `page.evaluate`+`getImageData`.
  - Verify passes: 4 tests, all 4 fail in `beforeEach` with `Error: no canvas in the page`; `Tests  4 failed (4)` in `build/accept.log`.
  - `page.evaluate` functions run in the browser context: never reference test-side constants inside them; pass values as args.
  - playwright-core `page.evaluate` types: annotate the arg as an explicit tuple (e.g. `const geom: [Rgb, ...numbers] = [...]`) — a bare array literal is widened to `(number | Rgb)[]` and fails overload resolution.
- `Dead ends:` none beyond the type fixes above.
- `Next:` task 3 (Scalar graph) — nothing pending for this task; box ticked on line 59.

Result: done; log: .ralph/logs/vibes-01-see-an-sdf-md--2-acceptance-test--worker-1798400075222.log

### Done: 2. Acceptance test

## Task: 3-scalar-graph

### Attempt 1: 3. Scalar graph (2026-12-27T19:39)
<!-- worker: add Facts / Dead ends / Next bullets below -->
- `Facts:`
  - Created `src/sdf/scalar.ts` exactly per `docs/interfaces.md` § Scalar graph; closed over `ops: ScalarOp[]` + `Map<string, Ref>` keyed by `JSON.stringify(op)` for dedup.
  - `build()` copies ops (`[...ops]`) so the graph is a plain JSON-serializable object; also range-checks the output ref.
  - Verify command (typecheck + node assertions incl. dedup, op order, output=6, JSON round-trip, `RangeError: constant must be finite: NaN`) exits 0.
- `Dead ends:`
  - None — first attempt passed on the first run.
- `Next:`
  - Task 5 (evaluation) can consume `ScalarGraph` as-is; `build()` output is frozen-safe plain data.

Result: done; log: .ralph/logs/vibes-01-see-an-sdf-md--3-scalar-graph--worker-1798400354642.log

### Done: 3. Scalar graph

## Task: 4-geometry-ast

### Attempt 1: 4. Geometry AST (2026-12-27T19:40)
<!-- worker: add Facts / Dead ends / Next bullets below -->
- `Facts:`
  - Created `src/sdf/geometry.ts` per `docs/interfaces.md` § Geometry AST: `Value`, `Node` (circle + translate only), `param`, `circle`, `translate`, `lower` via the `nodes` table + generic `lowerNode`.
  - `lowerNode` typechecked WITHOUT the allowed cast — the mapped `{ [K in NodeKind]: NodeDef<K> }` table indexes cleanly with `node.kind` and accepts the `Node` union. No cast needed, none used.
  - `lower` reuses `createGraphBuilder` from `src/sdf/scalar.ts`; op dedup means one `sqrt` for a translated circle. `Value` numbers become `constant` ops, `{param}` becomes `param` ops.
  - Full Verify (typecheck + node assertions) exits 0. No test file written (that is task 6).
- `Dead ends:` none — passed first run.
- `Next:` task 5 (TypeScript backend) — `lower` output is a plain `ScalarGraph`, ready for `typescriptBackend.compile`. Box ticked on line 107 of `vibes/01-see-an-sdf.md`.

Result: done; log: .ralph/logs/vibes-01-see-an-sdf-md--4-geometry-ast--worker-1798400417049.log

### Done: 4. Geometry AST

## Task: 5-typescript-backend

### Attempt 1: 5. TypeScript backend (2026-12-27T19:41)
<!-- worker: add Facts / Dead ends / Next bullets below -->

- Facts:
  - `src/sdf/backend.ts` (types only) and `src/sdf/typescript.ts` created; Verify exits 0 (typecheck + node assert script).
  - Generated JS: `new Function` body emits `return function (p) { ...bind lines... return function (x, y) { ...point lines... return v<output>; }; };`. Op `i` → `const v<i> = <expr>;`; constant/param in outer (bind) scope, all else inner (point) scope.
  - Missing-parameter check: `compile` collects param names from the graph; `bind` throws `Error("missing parameter: <name>")` for any absent name.
- Dead ends:
  - Calling a per-kind table with a union-typed op (`ops[op.kind].js(op)` in a non-generic function) fails tsc with `Argument of type 'ScalarOp' is not assignable to parameter of type 'never'`. Fix: make the dispatch helper generic, `function jsOf<K extends OpKind>(op: OpOf<K>): string` — same pattern as `lowerNode` in geometry.ts.
- Next:
  - Task 6: create `src/sdf/scalar.test.ts` and `src/sdf/backend.test.ts` per the task list.

Result: done; log: .ralph/logs/vibes-01-see-an-sdf-md--5-typescript-backend--worker-1798400508639.log

### Done: 5. TypeScript backend

## Task: 6-tests-for-src-sdf

### Attempt 1: 6. Tests for `src/sdf` (2026-12-27T19:44)
<!-- worker: add Facts / Dead ends / Next bullets below -->
- `Facts:`
  - Created `src/sdf/scalar.test.ts` (4 tests: identical ops share a Ref; ops only refer to earlier ops; graph survives JSON; non-finite constant throws `RangeError`) and `src/sdf/backend.test.ts` (one suite looped over `const backends: [string, Backend][] = [["typescript", typescriptBackend]]` with 6 tests: inside/on/outside a circle, translated circle, nested translates add up, one program bound to two parameter sets, param name with a quote and a dot, missing parameter throws).
  - Full Verify exits 0: typecheck + 4 scalar tests + 6 backend tests, all green. No `src/sdf/*.ts` source changes needed — every failure found was test-side arithmetic, not a source bug.
- `Dead ends:`
  - First draft expected wrong distances: forgot the field is `distance − radius` (got 15, expected 20); assumed 7²+12²=13² (it's 193); assumed 10²+8²=144 (it's 164, √164≈12.8). Fix: pick 3-4-5-scaled points so every distance is an integer.
- `Next:`
  - Nothing. Task 7 is `tools/check`.

Result: done; log: .ralph/logs/vibes-01-see-an-sdf-md--6-tests-for-src-sdf--worker-1798400659956.log

### Done: 6. Tests for `src/sdf`

## Task: 7-tools-check

### Attempt 1: 7. `tools/check` (2026-12-27T19:47)
<!-- worker: add Facts / Dead ends / Next bullets below -->
- Facts: created tools/check (bash, cds to repo root, re-execs `nix develop --command tools/check` when CHROMIUM_PATH unset, runs typecheck/test/deps/unused logging to build/check/<step>.log, prints ok <step> / CHECK PASS / CHECK FAIL <step>); created .dependency-cruiser.cjs per docs/interfaces.md; created knip.json (entry src/app/main.tsx + test files, project src/accept globs). knip 6.59.0 is clean with no unused exports, no ignore rules needed.
- Dead ends: none.
- Next: done. Full Verify passed (VERIFY_OK via bgrun check1, log .ralph/logs/check1.log); line 171 ticked.

Result: done; log: .ralph/logs/vibes-01-see-an-sdf-md--7-tools-check--worker-1798400860275.log

### Done: 7. `tools/check`

## Task: 8-view-and-paint

### Attempt 1: 8. View and paint (2026-12-27T19:49)
<!-- worker: add Facts / Dead ends / Next bullets below -->

- `Facts:` created `src/render/view.ts` (`View`, `Size`, `toWorld`) and `src/render/paint.ts` (`Pixels`, `colors`, `paint`) per `docs/interfaces.md` § Rendering (lines 113-138). `Field` type imported from `src/sdf/backend.ts` (`.ts` extension required, `verbatimModuleSyntax` + `allowImportingTsExtensions`). `paint` samples pixel centres, world-y-up → pixel-y-down, no per-pixel `toWorld` call, writes opaque RGBA row-major. Verify command (typecheck + deps + node assertion script) exits 0; no dead ends.
- `Dead ends:` none.
- `Next:` task 9 — `src/app/state.ts` with pan/zoom (`reduceView`, pxPerMm clamped 0.1..100000 per interfaces.md line 155).

Result: done; log: .ralph/logs/vibes-01-see-an-sdf-md--8-view-and-paint--worker-1798400966139.log

### Done: 8. View and paint

## Task: 9-app-state-and-scene

### Attempt 1: 9. App state and scene (2026-12-27T19:50)
<!-- worker: add Facts / Dead ends / Next bullets below -->

Facts:
- `src/app/state.ts` + `src/app/scene.ts` written; `View`/`Size`/`toWorld` come from `src/render/view.ts` (app may import render per depcruise).
- Zoom: new centre = `anchor - (px - size/2)/clampedScale` per axis (y sign flipped); anchor from `toWorld` before clamping. Clamps 0.1..100000.
- scene: disc graph = `translate(circle(param(id+".radiusMm")), param(id+".xMm"), param(id+".yMm"))`; `pickDisc` returns "b" if `b<0`, else "a" if `a<0`, else null (b wins in overlap).

### Done: 9. App state and scene

Result: done; log: .ralph/logs/vibes-01-see-an-sdf-md--9-app-state-and-scene--worker-1798401058530.log

### Done: 9. App state and scene

## Task: 10-tests-for-src-render-and-src-app

### Attempt 1: 10. Tests for `src/render` and `src/app` (2026-12-27T19:52)
<!-- worker: add Facts / Dead ends / Next bullets below -->
- Facts: created `src/render/paint.test.ts` (4 colors via two half-planes x<0 / y<0 on a 4×4 px grid at 1 px/mm; y-up checked via bottom rows; centre-sampling via a 1×1 px grid with boundary at x=-0.25; alpha 255 loop). `src/app/state.test.ts` (moveDisc immutability, pan centre shift, zoom anchor via `toWorld` round-trip, clamps 1e5 / 0.1). `src/app/scene.test.ts` (`typescriptBackend` comes from `src/sdf/typescript.ts`, not `backend.ts`; `compileDiscs` + `designParams` + rebind only; initial discs overlap where x ∈ [-4,4], so (0,0) picks `b`).
- Dead ends: first draft of the "new bind" test moved disc a onto b's centre — `pickDisc` prefers `b` in overlap, so it failed; moved a to (-6,20) instead.
- Next: none; Verify passes (exit 0), box ticked.

Result: done; log: .ralph/logs/vibes-01-see-an-sdf-md--10-tests-for-src-render-and-src-app--worker-1798401172307.log

### Done: 10. Tests for `src/render` and `src/app`

## Task: 11-viewport

### Attempt 1: 11. Viewport (2026-12-27T19:56)
<!-- worker: add Facts / Dead ends / Next bullets below -->

Facts (attempt 2):
- Wrote `src/app/viewport.ts` (per docs § App) and `src/app/main.tsx` (`<main><canvas/></main>`, effect hook calls `mountViewport`, returns its cleanup). App works: 3 of 4 accept tests pass (initial paint, drag disc, pan, wheel zoom). `typecheck`, `deps`, `npm run test` all pass.
- API quirks: preact hooks come from `"preact/hooks"`, not `"preact"`. `@preact/signals@2.12.0` exports `signal`/`effect` but NOT `watch`; `effect(cb)` runs immediately, re-runs on any signal read in `cb`, and returns a `DisposeFn` (a plain function, not `{dispose}`).
- knip `unused` reports `Disc` interface (src/app/state.ts:4) as unused exported type — pre-existing, belongs to task 12.

Dead ends:
- `expect.poll(() => overlapMismatches())` can never pass: `accept/01-see-an-sdf.test.ts` line ~91 calls `outlineDistance(A.x, A.y, x, y)` / `(B.x, B.y, ...)` inside `page.evaluate`, but `A`, `B` are node-scope consts — the in-page closure never sees them (`ReferenceError: A is not defined`). The test already passes them as `ax, ay, bx, by` in the `geom` arg; the fix is a one-line edit of the accept test, which the task forbids. Tried no workarounds in app code (defining `window.A` would be gaming the test).

Next:
- Unblock by allowing the one-line fix in `accept/01-see-an-sdf.test.ts` (`outlineDistance(ax, ay, x, y)` and `outlineDistance(bx, by, x, y)` in the evaluate callback), or have a human make that edit; the viewport code is done and ready.

Result: unfinished; log: .ralph/logs/vibes-01-see-an-sdf-md--11-viewport--worker-1798401380389.log

### Attempt 2: 11. Viewport (2026-12-27T20:01)
<!-- worker: add Facts / Dead ends / Next bullets below -->

Facts:
- Re-ran Verify: `typecheck`, `deps`, unit tests, and 3 of 4 accept tests (drag disc, pan, wheel zoom) pass. Only "shows two circles with a red overlap" fails, at `overlapMismatches()`, with `ReferenceError: A is not defined` inside the page — the test-file bug from attempt 1, confirmed twice.
- Fixed a real bug in `src/app/viewport.ts`: the first `requestAnimationFrame` callback captured the size before `applySize()` had run, throwing an unhandled `IndexSizeError: Failed to construct 'ImageData': ... width is zero`. The paint effect now reads fresh `size.value` inside the callback and skips zero-size frames; the unhandled error is gone and all 3 passing accept tests still pass.

Dead ends:
- No new app-side workaround exists: Playwright's `page.evaluate` stringifies the callback, so node-scope `A`/`B` can never resolve in the page. The only thing that would work is defining `window.A`/`window.B` in the app code, which is gaming the test; not doing that.

Next:
- Box marked `- [!]` BLOCKED. A human must make the one-line test fix — `outlineDistance(ax, ay, x, y)` and `outlineDistance(bx, by, x, y)` in the `overlapMismatches` evaluate callback (identical values for test 1, the helper's only caller) — then re-run Verify. The app code is complete and ready.

Result: blocked; Verify cannot exit 0 because `accept/01-see-an-sdf.test.ts`'s `overlapMismatches` references node-scope `A`/`B` inside `page.evaluate` (`ReferenceError: A is not defined`); the task forbids editing the test, and no non-gaming app-side fix exists. The app code is complete: typecheck, deps, unit tests and 3 of 4 accept tests pass.; log: .ralph/logs/vibes-01-see-an-sdf-md--11-viewport--worker-1798401716874.log

### Replan (free-planner): rewrite: 11. Viewport
Why: Two attempts confirmed the app code is complete (typecheck, deps, unit tests, 3/4 accept tests pass) and the 4th accept test can never pass: overlapMismatches' page.evaluate callback calls outlineDistance(A.x, A.y, ...) / (B.x, B.y, ...) with A/B as node-scope consts, which page.evaluate stringifies away (ReferenceError: A is not defined). The same callback already receives the identical values as ax, ay, bx, by in geom and uses them correctly in inside() — so this is a genuine two-call-site test bug, not a spec mismatch. The task's blanket ban on editing the test made completion impossible without gaming (window.A shims), so the constraint itself is wrong. The fix makes Verify run the check it was always written to do; the Verify command is unchanged and nothing is weakened.

### Attempt 1: 11. Viewport (2026-12-27T20:08)
<!-- worker: add Facts / Dead ends / Next bullets below -->

Facts:
- Post-replan task allows the one-line test fix: changed `outlineDistance(A.x, A.y, x, y) || outlineDistance(B.x, B.y, x, y)` to `outlineDistance(ax, ay, x, y) || outlineDistance(bx, by, x, y)` in `overlapMismatches`' page.evaluate callback (accept/01-see-an-sdf.test.ts). ax/ay/bx/by are the identical values already destructured from the `geom` arg, and already used in `inside()` — same check, no weakening.
- Verify passes: `nix develop -c bash -c 'npm run typecheck && npm run deps && npm run accept'` → typecheck clean, depcruise no violations (19 modules), all 4 accept tests pass (2.41s).
- No app-code changes this run; src/app/viewport.ts and src/app/main.tsx are final from attempts 1–2.

Dead ends:
- None new (prior dead ends confirmed by replan; the test-file ban was lifted by the rewrite).

Next:
- Task complete; checkbox ticked on line 254.

Result: done; log: .ralph/logs/vibes-01-see-an-sdf-md--11-viewport--worker-1798402108803.log

### Done: 11. Viewport

## Task: 12-consolidate-and-accept

### Attempt 1: 12. Consolidate and accept (2026-12-27T20:09)
<!-- worker: add Facts / Dead ends / Next bullets below -->
- Facts: tools/check step loop is `for step in ...` in tools/check — added `accept` after `unused`. `npm run accept` = `vitest run accept/` already existed in package.json; all 4 accept tests pass. knip reported only one unused export: `Disc` interface in src/app/state.ts:4 (used only in-file by `Design`), so dropped `export` rather than deleting. docs/interfaces.md signatures audited against src (scalar, geometry, backend, typescript, view, paint, state, scene, viewport, main) — all matched; only edit needed was the `tools/check` step list in § Tooling (now "typecheck, test, deps, unused and accept"). README.md gained a "## Run it" section with the three commands + drag/pan/zoom note. Full Verify passes: ok typecheck/test/deps/unused/accept, CHECK PASS (warm nix cache, ~30 s).
- Dead ends: none.
- Next: task complete; box ticked at vibes/01-see-an-sdf.md line 280.

Result: done; log: .ralph/logs/vibes-01-see-an-sdf-md--12-consolidate-and-accept--worker-1798402165247.log

### Done: 12. Consolidate and accept
