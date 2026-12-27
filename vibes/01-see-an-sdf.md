# 01 — See an SDF

The thinnest path through the whole system: geometry AST, scalar graph, TypeScript evaluator, canvas, pan and zoom.
Done when two overlapping circles are in the browser, the overlap is red, and dragging one updates it.

Every name, signature, color and number is settled in [docs/interfaces.md](../docs/interfaces.md). Follow it exactly. If it turns out to
be wrong, fix the doc in the same task. Run project commands inside the dev shell: `nix develop -c <command>`.

### 1. Dev shell and packages

- Create `flake.nix`: input `github:NixOS/nixpkgs/23bf3288d87fd6d46b0f2ef6e7050b770839f5d6`, system `x86_64-linux`, and one default `mkShell` with
  `nodejs_24`, `git`, `chromium`, `dejavu_fonts`, and `env = { CHROMIUM_PATH = "${pkgs.chromium}/bin/chromium"; };`.
  Create `.envrc` containing `use flake`.
- Create `.gitignore`: `node_modules/`, `dist/`, `build/`, `.direnv/`.
- `git add flake.nix .envrc .gitignore` before the first `nix develop`, and `git add flake.lock` after it.
- Create `package.json`: name `strain-wave`, private, `"type": "module"`, and the scripts from `docs/interfaces.md` § Tooling.
- Install with `npm install --save-exact`: `preact`, `@preact/signals`. As dev dependencies: `typescript@5.9.3`, `vite@8.4.6`,
  `playwright-core@1.66.1`, `vitest`, `knip`, `dependency-cruiser`, `@types/node`.
- Create `tsconfig.json`: `strict`, `noEmit`, `noUnusedLocals`, `verbatimModuleSyntax`, `erasableSyntaxOnly`, `allowImportingTsExtensions`,
  `skipLibCheck`, target `ES2023`, module `ESNext`, moduleResolution `bundler`, lib `ES2023` and `DOM`, types `node`, jsx `react-jsx`,
  jsxImportSource `preact`, include `src` and `accept`.
- Create `index.html`: title `strain-wave`, `<div id="app"></div>`, a module script `/src/app/main.tsx`, and an inline style that gives `html`,
  `body`, `#app`, `main` full height and no margin, hides body overflow, and gives `canvas` `display: block; width: 100%; height: 100%; touch-action: none`.
- Create `src/app/main.tsx`, for now rendering only an empty `<main></main>` into `#app`.
- Do not create `tools/check` or its config files. That is task 7.

**Verify**
```bash
nix develop -c bash -c 'npm ci && npm run typecheck && npx vite build && "$CHROMIUM_PATH" --version && npx vitest --version && npx knip --version && npx depcruise --version'
```

- [x] Done

### 2. Acceptance test

Written before the app exists, so it must fail now, and only because there is no canvas.

- Create `accept/01-see-an-sdf.test.ts` (Vitest). It drives the real app in real Chromium. No mocks, and no imports from `src/`.
- `beforeAll`: start Vite with `createServer({ server: { port: 4180 } })` and `listen()`, and take the address from `server.resolvedUrls`. Launch
  `chromium` from `playwright-core` with `executablePath: process.env.CHROMIUM_PATH`, headless, `args: ["--no-sandbox"]`. `afterAll` closes both.
- `beforeEach`: open a new page with an 800 x 600 viewport and wait for `main` to be attached. Then, if there is no `main canvas` within
  3 seconds, throw `Error("no canvas in the page")`. `afterEach` closes the page.
- Read pixels with `page.evaluate` and `getImageData` on the canvas. Use `expect.poll` wherever a repaint is awaited.
- Write the four colors as literals, from the table in `docs/interfaces.md` § Rendering. At the start, disc a is centred on pixel (340, 300) and disc b on
  (460, 300), each with a radius of 100 px.
- Test `shows two circles with a red overlap`: (300,300) is `a`, (500,300) is `b`, (400,300) is `overlap`, (10,10) is `background`. Also, for every pixel whose
  centre is over 1 px from both circle outlines, it is `overlap` exactly when it is inside both circles.
- Test `dragging a circle updates the overlap`: drag with `page.mouse` from (500,300) to (620,300); (400,300) becomes `a` and no pixel is `overlap`. Then drag from
  (620,300) to (560,300); (430,300) becomes `overlap` and (400,300) stays `a`.
- Test `dragging the background pans`: drag from (400,50) to (400,150); (400,400) becomes `overlap` and (400,210) becomes `background`.
- Test `the wheel zooms about the pointer`: move to (440,300) and wheel by -500; the number of `overlap` pixels grows by more than 2x, (436,300) is still `overlap` and
  (444,300) is still `b`.

**Verify**
```bash
nix develop -c bash -c 'npm run typecheck || exit 1; mkdir -p build; if npm run accept > build/accept.log 2>&1; then echo "passed too early"; exit 1; fi; grep -q "no canvas in the page" build/accept.log && grep -Eq "4 failed" build/accept.log'
```

- [x] Done

### 3. Scalar graph

- Create `src/sdf/scalar.ts`, per `docs/interfaces.md` § Scalar graph. Export exactly what is shown there.
- Do not evaluate anything here. That is task 5. Do not write a test file. That is task 6.

**Verify**
```bash
nix develop -c bash -c 'npm run typecheck' && nix develop -c node --input-type=module -e '
import assert from "node:assert/strict";
import { createGraphBuilder } from "./src/sdf/scalar.ts";
const g = createGraphBuilder();
const x = g.x();
const xx = g.mul(x, x);
assert.equal(g.mul(g.x(), g.x()), xx);
const graph = g.build(g.sub(g.sqrt(g.add(xx, g.y())), g.param("r")));
assert.deepEqual(graph.ops.map((op) => op.kind), ["x", "mul", "y", "add", "sqrt", "param", "sub"]);
assert.equal(graph.output, 6);
assert.deepEqual(JSON.parse(JSON.stringify(graph)), graph);
assert.throws(() => g.constant(NaN), /constant must be finite: NaN/);
'
```

- [x] Done

### 4. Geometry AST

- Create `src/sdf/geometry.ts`, per `docs/interfaces.md` § Geometry AST: the `Node` union, `param`, `circle`, `translate` and `lower`.
- Only the two node kinds shown. No union, intersection or rotation.
- Do not write a test file. That is task 6.

**Verify**
```bash
nix develop -c bash -c 'npm run typecheck' && nix develop -c node --input-type=module -e '
import assert from "node:assert/strict";
import { circle, lower, param, translate } from "./src/sdf/geometry.ts";
const node = translate(circle(param("r")), param("cx"), 2);
assert.deepEqual(JSON.parse(JSON.stringify(node)), node);
assert.equal(node.kind, "translate");
const graph = lower(node);
const names = graph.ops.filter((op) => op.kind === "param").map((op) => op.name).sort();
assert.deepEqual(names, ["cx", "r"]);
assert.equal(graph.ops.filter((op) => op.kind === "sqrt").length, 1);
assert.equal(graph.ops[graph.output].kind, "sub");
'
```

- [x] Done

### 5. TypeScript backend

- Create `src/sdf/backend.ts` (types only) and `src/sdf/typescript.ts` (`typescriptBackend`), per `docs/interfaces.md` § Backend.
- Generate JavaScript with `new Function`, as shown there. Do not walk the graph for each point.
- Do not write a test file. That is task 6.

**Verify**
```bash
nix develop -c bash -c 'npm run typecheck' && nix develop -c node --input-type=module -e '
import assert from "node:assert/strict";
import { circle, lower, param, translate } from "./src/sdf/geometry.ts";
import { typescriptBackend } from "./src/sdf/typescript.ts";
const program = typescriptBackend.compile(lower(translate(circle(5), param("a.xMm"), -1)));
const near = program.bind({ "a.xMm": 0 });
const far = program.bind({ "a.xMm": 100 });
assert.equal(near(0, -1), -5);
assert.equal(near(3, 3), 0);
assert.equal(far(100, 9), 5);
assert.equal(near(0, -1), -5);
assert.throws(() => program.bind({}), /missing parameter: a\.xMm/);
'
```

- [x] Done

### 6. Tests for `src/sdf`

- Create `src/sdf/scalar.test.ts`: identical ops share a `Ref`, ops only refer to earlier ops, a graph survives JSON, a non-finite constant throws.
- Create `src/sdf/backend.test.ts`: one suite run over a list of `[name, backend]` pairs, with `typescriptBackend` the only entry, so that later backends join
  the list. Cover: distance inside, on and outside a circle; a translated circle; nested translates add up; one program bound to two sets of
  parameters gives two independent fields; a parameter name containing a quote and a dot works; a missing parameter throws.
- Test through the exported functions only. Do not assert on the generated JavaScript.
- Change `src/sdf/*.ts` only if a test finds a real bug.

**Verify**
```bash
nix develop -c bash -c 'npm run typecheck && npx vitest run src/sdf/scalar.test.ts && npx vitest run src/sdf/backend.test.ts'
```

- [x] Done

### 7. `tools/check`

- Create `tools/check`, an executable bash script, per `docs/interfaces.md` § Tooling. Start by changing to the root of the repo. If `CHROMIUM_PATH` is unset,
  `exec nix develop --command tools/check "$@"`. If `node_modules` is missing, run `npm ci`.
- Create `.dependency-cruiser.cjs` with the content given in that section.
- Create `knip.json` with entries `src/app/main.tsx`, `src/**/*.test.ts` and `accept/*.test.ts`, and project files `src/**/*.{ts,tsx}` and `accept/**/*.ts`.
- If `unused` reports an export in `src/sdf` that no other file imports, remove its `export` keyword. Do not add ignore rules.
- Do not run `accept` from `tools/check` yet. It still fails, and task 12 adds it.

The Verify command also plants two mistakes in a temporary file and expects each to be caught.

**Verify**
```bash
trap 'rm -f src/sdf/planted.ts' EXIT
tools/check | tail -n 1 | grep -qx 'CHECK PASS' || exit 1
echo 'import "../app/main.tsx";' > src/sdf/planted.ts
tools/check | tail -n 1 | grep -qx 'CHECK FAIL deps' || exit 1
echo 'export const planted = 1;' > src/sdf/planted.ts
tools/check | tail -n 1 | grep -qx 'CHECK FAIL unused' || exit 1
```

- [x] Done

### 8. View and paint

- Create `src/render/view.ts` (`View`, `Size`, `toWorld`) and `src/render/paint.ts` (`Pixels`, `colors`, `paint`), per `docs/interfaces.md` § Rendering.
- No canvas or DOM here: `paint` only writes to the buffer it is given.
- Pan and zoom belong in `src/app/state.ts`, which is task 9. Tests are task 10.

**Verify**
```bash
nix develop -c bash -c 'npm run typecheck && npm run deps' && nix develop -c node --input-type=module -e '
import assert from "node:assert/strict";
import { toWorld } from "./src/render/view.ts";
import { colors, paint } from "./src/render/paint.ts";
const view = { centerXMm: 1, centerYMm: 2, pxPerMm: 2 };
assert.deepEqual(toWorld(view, { widthPx: 8, heightPx: 4 }, 0, 0), { xMm: -1, yMm: 3 });
const target = { data: new Uint8ClampedArray(4 * 2 * 4), width: 4, height: 2 };
paint(target, { centerXMm: 0, centerYMm: 0, pxPerMm: 1 }, (x) => x - 1, (x, y) => -y);
const at = (col, row) => [...target.data.slice((row * 4 + col) * 4, (row * 4 + col) * 4 + 4)];
assert.deepEqual(at(0, 0), [...colors.overlap, 255]);
assert.deepEqual(at(3, 0), [...colors.b, 255]);
assert.deepEqual(at(0, 1), [...colors.a, 255]);
assert.deepEqual(at(3, 1), [...colors.background, 255]);
'
```

- [x] Done

### 9. App state and scene

- Create `src/app/state.ts` and `src/app/scene.ts`, per `docs/interfaces.md` § App. Both are pure: no DOM and no signals.
- `reduceView` for `zoom` keeps the world point under `(xPx, yPx)` fixed, including when the scale is clamped. Use `toWorld` to find that point.
- `pan` by `(dxPx, dyPx)` moves the centre by `(-dxPx, +dyPx) / pxPerMm`.
- Do not create `viewport.ts`. That is task 11. Tests are task 10.

**Verify**
```bash
nix develop -c bash -c 'npm run typecheck && npm run deps' && nix develop -c node --input-type=module -e '
import assert from "node:assert/strict";
import { initialDesign, initialView, reduceDesign, reduceView } from "./src/app/state.ts";
import { compileDiscs, designParams, pickDisc } from "./src/app/scene.ts";
import { typescriptBackend } from "./src/sdf/typescript.ts";
import { toWorld } from "./src/render/view.ts";
const size = { widthPx: 800, heightPx: 600 };
const zoomed = reduceView(initialView, { kind: "zoom", size, xPx: 700, yPx: 100, factor: 3 });
assert.equal(zoomed.pxPerMm, 30);
const p = toWorld(zoomed, size, 700, 100);
assert.ok(Math.abs(p.xMm - 30) < 1e-9 && Math.abs(p.yMm - 20) < 1e-9);
const panned = reduceView(initialView, { kind: "pan", dxPx: 10, dyPx: 20 });
assert.deepEqual([panned.centerXMm, panned.centerYMm], [-1, 2]);
const programs = compileDiscs(typescriptBackend);
const pick = (design, x, y) => {
  const params = designParams(design);
  return pickDisc(programs.a.bind(params), programs.b.bind(params), x, y);
};
assert.equal(pick(initialDesign, 0, 0), "b");
assert.equal(pick(initialDesign, -10, 0), "a");
assert.equal(pick(initialDesign, 0, 20), null);
const moved = reduceDesign(initialDesign, { kind: "moveDisc", id: "b", dxMm: 20, dyMm: 0 });
assert.equal(pick(moved, 0, 0), "a");
assert.equal(initialDesign.b.xMm, 6);
'
```

- [x] Done

### 10. Tests for `src/render` and `src/app`

- Create `src/render/paint.test.ts`: the four colors land in the right places for two half-planes, pixels are sampled at their centres, world y points up, alpha is 255.
- Create `src/app/state.test.ts`: moving one disc leaves the other and the original design unchanged; pan follows the pointer; zoom keeps the point under the pointer
  fixed; zooming far in and far out stops at the limits, and the point still stays fixed.
- Create `src/app/scene.test.ts`: `pickDisc` finds `a`, `b`, prefers `b` in the overlap, returns `null` outside; moving a disc needs only a new `bind`, not a new `compileDiscs`.
- Compare floating point results with `toBeCloseTo`. Change source files only if a test finds a real bug.

**Verify**
```bash
nix develop -c bash -c 'npm run typecheck && npx vitest run src/render/paint.test.ts && npx vitest run src/app/state.test.ts && npx vitest run src/app/scene.test.ts'
```

- [x] Done

### 11. Viewport

- [x] 11. Viewport
  <!-- ralph: family=11-viewport free=1 -->
  - The app code is already written and correct; do not rewrite it: src/app/viewport.ts (mountViewport(canvas) per docs/interfaces.md § App, compiles once per mount, reuses ImageData until size changes) and src/app/main.tsx (App in <main>, effect hook calls mountViewport and returns its cleanup). typecheck, deps, unit tests and 3 of 4 accept tests already pass.
  - The one failing test, "shows two circles with a red overlap", is a bug in the test file: in accept/01-see-an-sdf.test.ts, overlapMismatches' page.evaluate callback calls outlineDistance(A.x, A.y, x, y) and outlineDistance(B.x, B.y, x, y), but A/B are node-scope consts the in-page callback can never see (ReferenceError: A is not defined).
  - Make exactly this fix in that one line: outlineDistance(ax, ay, x, y) and outlineDistance(bx, by, x, y) — the callback already destructures the identical values from the geom arg (A=(340,300), B=(460,300)), and already uses them in inside(ax, ay, ...) below.
  - No other edits to accept/01-see-an-sdf.test.ts, and no app-side shims such as window.A/window.B (that would be gaming the test).
  - Then run Verify and confirm all 4 accept tests pass.
  Verify:
  ```bash
  nix develop -c bash -c 'npm run typecheck && npm run deps && npm run accept'
  ```

### 12. Consolidate and accept

- Add `accept` as the last step of `tools/check`, after `unused`, and update its description in `docs/interfaces.md` § Tooling.
- Remove whatever `unused` reports: drop the `export`, or delete the code if nothing uses it. Add no ignore rules.
- Compare `docs/interfaces.md` with the code, and correct the doc wherever a signature differs.
- In `README.md`, add a short "Run it" section: `nix develop -c npm ci`, `nix develop -c npm run dev`, and `tools/check`. Say that you drag a circle to move
  it, drag the background to pan, and scroll to zoom.
- No new features. Do not edit `docs/milestones.md`.

**Verify**
```bash
mkdir -p build && tools/check > build/check.out; tail -n 1 build/check.out | grep -qx 'CHECK PASS' && grep -qx 'ok accept' build/check.out
```

- [x] Done
