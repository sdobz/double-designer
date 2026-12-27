# 01b — Shell and demo registry

The workspace shell from [docs/ui.md](../docs/ui.md): Design Selection, a demo registry, and the circles as its first demo. The circles
move out of the viewport first, so that the shell and the viewport know nothing about them.

Every name, signature, error text and style is settled in [docs/interfaces.md](../docs/interfaces.md), § Demos, § Needs and § App. Follow it
exactly. If it turns out to be wrong, fix the doc in the same task. Export only what another file imports.

Not in this milestone: property panes, restoring from the URL, hotkeys, a second demo, containing failures.

### 1. Acceptance test

Written before the shell exists, so it must fail now, and only because there is no Design Selection workspace.

- Create `accept/01b-shell.test.ts`. Copy the `beforeAll`, `afterAll` and `afterEach` setup from `accept/01-see-an-sdf.test.ts`, but use port 4181.
  No mocks, and no imports from `src/`.
- `beforeEach`: open a page with an 800 x 600 viewport and go to the app. If `page.getByRole("region", { name: "Design Selection" })` isn't
  visible within 3 seconds, throw `Error("no Design Selection workspace")`.
- Helpers: `region(name)` is `page.getByRole("region", { name })`. `rail(name)` is
  `region(name).locator("button.rail")`. `box(name)` is the region's `boundingBox()`.
  The demo's button is `region("Design Selection").getByRole("button", { name: "Circles" })`.
- Allow 1 px of tolerance on sizes, and use `expect.poll` for anything that follows an action.
- Write exactly these 5 tests:
  1. `only Design Selection on load`: its box is x 0, width 800, height 600. There is one region, and no `canvas`. Its rail is disabled.
  2. `choosing the circles opens them to the right`: click the demo's button. Design Selection is at most 60 px wide, and its rail has
     `aria-expanded="false"`. The `Circles` region starts at Design Selection's right edge and ends at 800. Its `canvas` is visible.
  3. `expanding Design Selection splits the screen evenly`: choose the circles, click the Design Selection rail. Both regions are 400 px wide.
  4. `either collapses by hand, never both`: from the even split, click the `Circles` rail: it is at most 60 px wide, Design Selection
     fills the rest, and the Design Selection rail is disabled. Click the `Circles` rail again: both are 400 px. Click the Design Selection rail:
     it is at most 60 px wide, and the `Circles` rail is disabled.
  5. `works from the keyboard`: use only `page.keyboard`. `Tab` focuses the demo's button (the rail is disabled). `Enter` opens
     the circles, and the Design Selection rail has the focus. `Enter` gives the even split. `Tab`, `Tab` focuses the `Circles` rail. `Space`
     collapses it, and `Space` again restores the even split. Check the focus with `locator.evaluate((el) => el === document.activeElement)`.
- Do not change `accept/01-see-an-sdf.test.ts`. That is task 10.

**Verify**
```bash
nix develop -c bash -c 'npm run typecheck || exit 1; mkdir -p build; if npx vitest run accept/01b > build/accept-01b.log 2>&1; then echo "passed too early"; exit 1; fi; grep -q "no Design Selection workspace" build/accept-01b.log && grep -Eq "5 failed" build/accept-01b.log'
```

- [x] Done

### 2. Move the circles out of the app

A move only. Behaviour doesn't change.

- Create `src/demos/circles.ts` from all of `src/app/scene.ts` plus the disc half of `src/app/state.ts`: `DiscId`, `Disc`, `Design`, `DesignAction`,
  `initialDesign`, `reduceDesign`. Delete `src/app/scene.ts`. `src/app/state.ts` keeps only the view half.
- Create `src/demos/circles.test.ts` from all of `src/app/scene.test.ts` plus the `reduceDesign` tests of `src/app/state.test.ts`. Delete
  `src/app/scene.test.ts`. `src/app/state.test.ts` keeps the `reduceView` tests. Don't change any assertion.
- Fix the imports in `src/app/viewport.ts`. Change nothing else there.
- Do not write `createCircles` yet. That is task 3.

**Verify**
```bash
test ! -e src/app/scene.ts && test ! -e src/app/scene.test.ts && nix develop -c bash -c 'npm run typecheck && npx vitest run src/demos/circles.test.ts && npm test && npm run deps && npx vitest run accept/01-'
```

- [x] Done

### 3. The viewport takes a shape

- Create `src/app/demo.ts` with the types `Move`, `Shape` and `Demo`, per `docs/interfaces.md` § Demos. `ReadonlySignal` comes from
  `@preact/signals`, as a type import.
- Add `createCircles` to `src/demos/circles.ts`. It takes over the compiling, the design signal and the binding from `src/app/viewport.ts`.
- Change `mountViewport` to take `(canvas, shape)`, per § App. It must no longer import from `src/demos/`, or mention discs or a design. Read
  `shape.fields.value` in the paint effect, so that a design change repaints, and again inside the animation frame.
- In `src/app/main.tsx`, pass `createCircles()` for now.

**Verify**
```bash
nix develop -c bash -c 'npm run typecheck && npm test && npm run deps' && nix develop -c node --input-type=module -e '
import assert from "node:assert/strict";
import { createCircles } from "./src/demos/circles.ts";
const shape = createCircles();
assert.ok(shape.fields.value.a(-6, 0) < 0);
assert.equal(shape.grab(0, 20), null);
const before = shape.fields.value;
shape.grab(-10, 0)(0, 20);
assert.notEqual(shape.fields.value, before);
assert.ok(shape.fields.value.a(-6, 20) < 0);
assert.ok(shape.fields.value.a(-6, 0) > 0);
assert.ok(shape.fields.value.b(6, 0) < 0);
' && nix develop -c npx vitest run accept/01-
```

- [x] Done

### 4. Typed needs

- Create `src/app/needs.ts`, per `docs/interfaces.md` § Needs: `Key`, `Available`, `Mountable`, `mountable` and `mount`. All of its imports are
  `import type`.
- No preact context here. That is task 8. Do not write a test file. That is task 5.

**Verify**
```bash
nix develop -c bash -c 'npm run typecheck' && nix develop -c node --input-type=module -e '
import assert from "node:assert/strict";
import { mount, mountable } from "./src/app/needs.ts";
const demo = { name: "Stub", createShape() { throw new Error("unused"); } };
const item = mountable({ name: "Probe", needs: ["demo", "shape"], wants: ["demos"], component: (given) => Object.keys(given).sort().join() });
assert.throws(() => mount(item, { demo }), { message: "Probe is missing needs: shape" });
assert.throws(() => mount(item, {}), { message: "Probe is missing needs: demo, shape" });
assert.equal(mount(item, { demo, shape: {}, openDemo() {} }), "demo,shape");
assert.equal(mount(item, { demo, shape: {}, demos: [] }), "demo,demos,shape");
'
```

- [x] Done

### 5. Test the needs

- Create `src/app/needs.test.ts` (Vitest, no JSX), testing `mount` and `mountable` with a stub demo and small stub components that return a string or `null`.
- Runtime tests: a missing need throws an error naming the panel and the key; several missing keys are all named; a missing `wants` key
  doesn't throw; the component receives only the keys it declared.
- Type tests, each with `// @ts-expect-error` on the line directly above the error, and a comment saying what is rejected:
  - calling the `component` of a mountable that needs `demo` with `{}`;
  - a mountable that needs only `demo` whose component is `(given: { shape: Shape }) => null`;
  - using a wanted value without checking it for `undefined`. Put this one in a component that is never called.
- Don't change `src/app/needs.ts` unless a test finds a real bug in it.

**Verify**
```bash
nix develop -c bash -c 'npx vitest run src/app/needs.test.ts && npm run typecheck && test "$(grep -c "@ts-expect-error" src/app/needs.test.ts)" -ge 3'
```

- [x] Done

### 6. Layout reducer

- Create `src/app/layout.ts`, per `docs/interfaces.md` § App: `initialLayout`, `canToggle` and `reduceLayout`.
- Pure: no preact and no DOM. Do not write a test file. That is task 7.

**Verify**
```bash
nix develop -c bash -c 'npm run typecheck' && nix develop -c node --input-type=module -e '
import assert from "node:assert/strict";
import { canToggle, initialLayout, reduceLayout } from "./src/app/layout.ts";
const demo = { name: "Stub", createShape() { throw new Error("unused"); } };
const toggle = (layout, column) => reduceLayout(layout, { kind: "toggle", column });
assert.equal(canToggle(initialLayout, "demos"), false);
assert.equal(toggle(initialLayout, "demos"), initialLayout);
const opened = reduceLayout(initialLayout, { kind: "openDemo", demo });
assert.deepEqual(opened, { demo, collapsed: "demos" });
assert.equal(toggle(opened, "demo"), opened);
const split = toggle(opened, "demos");
assert.equal(split.collapsed, null);
assert.equal(toggle(split, "demo").collapsed, "demo");
'
```

- [ ] Done

### 7. Test the layout reducer

- Create `src/app/layout.test.ts`, testing `reduceLayout` and `canToggle` with two stub demos.
- Cover: the root can't collapse while alone; opening the first demo collapses `demos`; either column collapses from the split, and then the
  other can't; toggling a collapsed column expands it; opening another demo from the split keeps the split; opening one while `demo` is
  collapsed expands it; the previous layout object is never changed.
- Don't change `src/app/layout.ts` unless a test finds a real bug in it.

**Verify**
```bash
nix develop -c bash -c 'npx vitest run src/app/layout.test.ts && npm run typecheck'
```

- [ ] Done

### 8. Mount the viewport as a panel

The page still shows only the circles after this, but through the registry, the context and `Mount`.

- Create `src/app/context.tsx` with `Provide` and `Mount`, per `docs/interfaces.md` § Needs.
- Create `src/app/viewport-panel.tsx` with `viewportPanel`, per § App. It takes over the canvas ref and the effect from `App` in `src/app/main.tsx`.
- Create `src/demos/registry.ts` with `demos`, per § Demos.
- In `src/app/main.tsx`, delete `App`. For now, make a shape with `demos[0].createShape()`, and render `<main>` holding a `Provide` of that `shape`
  around `<Mount item={viewportPanel} />`.
- Do not write the shell or the demo list. That is task 9.

**Verify**
```bash
test -f src/app/viewport-panel.tsx && test -f src/demos/registry.ts && nix develop -c bash -c 'npm run typecheck && npm test && npm run deps && npx vitest run accept/01-'
```

- [ ] Done

### 9. The shell

- Create `src/app/demo-list.tsx` with `demoListPanel`, per `docs/interfaces.md` § App.
- Create `src/app/shell.tsx` with `Shell`, and the private `Column` and `demoWorkspace`, per § Shell markup.
- `src/app/main.tsx` only renders `<Shell demos={demos} />` now. Delete the temporary shape from task 8.
- Add the styles from the end of § Shell markup to `index.html`. Keep the existing `canvas` rule.
- `src/app/shell.tsx` must not import from `src/demos/`, or treat any demo specially.
- `accept/01-see-an-sdf.test.ts` fails after this, because nothing chooses the circles. Leave it. That is task 10.
- If `accept/01b-shell.test.ts` has a real bug, fix it without weakening any check.

**Verify**
```bash
nix develop -c bash -c 'npm run typecheck && npm test && npm run deps && npx vitest run accept/01b'
```

- [ ] Done

### 10. Milestone 01 test chooses the circles first

The test's pixel positions assume an 800 x 600 canvas at the window's left edge. The rails now take some width, so choosing the circles
includes making that room. Every position, color and assertion stays as it is.

- Edit only `accept/01-see-an-sdf.test.ts`. In `beforeEach`, after waiting for `main`, click `page.getByRole("button", { name: "Circles" })`. The existing wait for
  the canvas follows.
- Then read the canvas's `boundingBox()`, and keep its `x` in a file-level `let canvasLeft = 0`. Set the viewport to `800 + canvasLeft` by 600, and
  use `expect.poll` to wait until the canvas's `width` is 800 and its `height` is 600.
- Mouse positions are relative to the window, so add `canvasLeft` to x in the `drag` helper and in the wheel test's `page.mouse.move`. Nowhere else.
- Don't change any number, color, tolerance or `expect` in the four tests. If one fails, the app is wrong: fix the app.

**Verify**
```bash
nix develop -c bash -c 'npm run typecheck && npx vitest run accept/'
```

- [ ] Done

### 11. Enforce the boundary, and accept

- In `.dependency-cruiser.cjs`, add this rule after `no-circular`, and make the same change to the copy in `docs/interfaces.md` § Tooling:
  `{ name: "demos-only-from-main", severity: "error", from: { path: "^src/", pathNot: "^src/(demos/|app/main\\.tsx$)" }, to: { path: "^src/demos/" } }`
- Run `tools/check` and fix what it reports. For an unused export, remove the `export` keyword, or the code if nothing uses it.
- Compare `docs/interfaces.md` § Demos, § Needs and § App with the code, and correct the doc where they differ.
- No new features.

**Verify**
```bash
tools/check && nix develop -c bash -c '
probe=src/app/boundary-probe.ts
trap "rm -f $probe" EXIT
echo "import { demos } from \"../demos/registry.ts\"; console.log(demos);" > $probe
if npm run deps > build/boundary.log 2>&1; then echo "the boundary is not enforced"; exit 1; fi
grep -q demos-only-from-main build/boundary.log'
```

- [ ] Done
