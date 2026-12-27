# Record: vibes/01b-shell-and-demo-registry.md

## Task: 1-acceptance-test

### Attempt 1: 1. Acceptance test (2026-12-27T21:41)
<!-- worker: add Facts / Dead ends / Next bullets below -->

- `Facts:` created `accept/01b-shell.test.ts` (port 4181, setup copied from `accept/01`, `beforeEach` throws `Error("no Design Selection workspace")` when the region isn't visible within 3 s). All 5 tests fail with exactly that error; Verify passes. `playwright-core@1.66.1` does NOT export `expect`, so Playwright-style matchers (`toBeVisible`, `toBeDisabled`, `toHaveAttribute`) don't exist on vitest's `expect` — use `await expect(locator.isVisible()).resolves.toBe(...)` / `isDisabled()` / `getAttribute(...)` instead. `expect.poll(fn).resolves.toEqual/toBe` works for async-poll chains.
- `Dead ends:` none.
- `Next:` task 2 (move the circles out of the app).

Result: done; log: .ralph/logs/vibes-01b-shell-and-demo-registry-md--1-acceptance-test--worker-1798407697233.log

### Done: 1. Acceptance test

## Task: 2-move-the-circles-out-of-the-app

### Attempt 1: 2. Move the circles out of the app (2026-12-27T21:46)
<!-- worker: add Facts / Dead ends / Next bullets below -->
- Facts: task done and verified (rc=0). `src/demos/circles.ts` now holds the whole disc half (DiscId, Disc, Design, DesignAction, initialDesign, reduceDesign, compileDiscs, designParams, pickDisc); `src/demos/circles.test.ts` holds the reduceDesign tests plus all old scene tests. `src/app/state.ts`/`state.test.ts` keep only the view half (ViewAction, initialView, reduceView). No assertion changed. `Disc` stayed non-exported (it was non-exported in state.ts; knip checks unused exports). Verify ran in ~2s once the nix shell was built (bgrun/bgwait). depcruise: `src/demos` is not a layer in `.dependency-cruiser.cjs`, so it may import `sdf` freely; only the no-circular rule applies.
- Dead ends: none.
- Next: task 3 — write `createCircles` in `src/demos/circles.ts` (the circles demo module API).

Result: done; log: .ralph/logs/vibes-01b-shell-and-demo-registry-md--2-move-the-circles-out-of-the-app--worker-1798407975384.log

### Done: 2. Move the circles out of the app

## Task: 3-the-viewport-takes-a-shape

### Attempt 1: 3. The viewport takes a shape (2026-12-27T21:48)
- `Facts:`
  - `src/app/demo.ts` created: `Move`, `Shape` (fields: `ReadonlySignal<{a,b}>`, `grab`), `Demo`, per docs/interfaces.md § Demos; `ReadonlySignal` is a type import from `@preact/signals`.
  - `createCircles()` in `src/demos/circles.ts`: compiles `compileDiscs(typescriptBackend)` once, design in a `signal`, `fields` a `computed` that re-binds (`program.bind(params)` returns a `Field`, so no cast needed). `grab` uses `pickDisc` and returns a move function dispatching `moveDisc`. circles.ts now imports `Shape` (type) from `../app/demo.ts` and `typescriptBackend` at runtime — allowed; the only enforced direction is app→demos (task 11's rule).
  - `mountViewport(canvas, shape)` in `src/app/viewport.ts`: three signals (view, size, drag); `drag.target` is `Move | null`; the paint effect tracks `shape.fields.value` and the animation frame re-reads `shape.fields.value` fresh before `paint(image, view, a, b)`. No demos/ imports.
  - `main.tsx`: `useEffect` now does `mountViewport(canvas, createCircles())` — one shape per mount.
  - Verified: full Verify command exits 0 (typecheck, 25 src tests, depcruise clean, node probe of createCircles, accept/01- 4 passed).
- `Dead ends:` none; no pre-existing partial work from earlier attempts.
- `Next:` task 4 (`src/app/needs.ts`).

Result: done; log: .ralph/logs/vibes-01b-shell-and-demo-registry-md--3-the-viewport-takes-a-shape--worker-1798408115703.log

### Done: 3. The viewport takes a shape

## Task: 4-typed-needs

### Attempt 1: 4. Typed needs (2026-12-27T21:51)
<!-- worker: add Facts / Dead ends / Next bullets below -->
- Facts: `Docs/interfaces.md` § Needs (line 175) is the full spec; `Shape`/`Demo` live in `src/app/demo.ts`. Wrote `src/app/needs.ts` (Values/Key/Available non-export `Given`, `Mountable`, `mountable`, `mount`) with all `import type`; `mount` throws on missing needs in declared order, builds given from needs + present wants, one commented cast to `Given<N,W>`.
- Dead ends: typing `given` as `Record<Key, unknown>` fails tsc (TS2739: `{}` missing all four keys); `Partial<Record<Key, unknown>>` works and still casts to `Given<N,W>`.
- Next: DONE. Verify exits 0 (bgrun `verify4b`), line 109 ticked.

Result: done; log: .ralph/logs/vibes-01b-shell-and-demo-registry-md--4-typed-needs--worker-1798408319664.log

### Done: 4. Typed needs

## Task: 5-test-the-needs

### Attempt 1: 5. Test the needs (2026-12-27T21:53)
- Facts:
  - Wrote `src/app/needs.test.ts`: 5 runtime tests (need passed through; missing need throws `"<name> is missing needs: <keys>"` with all keys; missing want doesn't throw; component gets exactly the declared keys) + 3 `@ts-expect-error` type tests. Verify passes (vitest 8/8, tsc clean). `src/app/needs.ts` unchanged.
  - Stub `Shape.fields` is `signal({ a: zeroField, b: zeroField })` with `zeroField: Field = () => 0` (`Field = (x,y)=>number` from `src/sdf/backend.ts`) — no cast needed.
  - Type-test gotcha: TS infers `N` from both `needs` and the `component` param, so `mountable({ needs: ["demo"], component: (given: {shape: Shape}) => null })` infers `N = "demo" | "shape"` and does NOT error. Fix: assign a plain object literal to an annotated `Mountable<"demo">` (contextual check), not through `mountable()`.
  - `@ts-expect-error` applies only to the immediately following line — put it on the line above the offending `component:` property, not above the `mountable({` line.
  - A type-only call like `panel.component({})` still executes at runtime and crashes on `given.demo.name`; use `given.demo?.name` in the body so the test body doesn't throw.
- Dead ends:
  - `mountable({...})` with return-type annotation `Mountable<"demo">`: TS inferred `W = "shape"` from the component param and reported the mismatch on the `const` line, leaving the directive unused (TS2578).
- Next:
  - Task done and verified; nothing left.

Result: done; log: .ralph/logs/vibes-01b-shell-and-demo-registry-md--5-test-the-needs--worker-1798408420568.log

### Done: 5. Test the needs

## Task: 6-layout-reducer

### Attempt 1: 6. Layout reducer (2026-12-27T21:57)
<!-- worker: add Facts / Dead ends / Next bullets below -->

#### Attempt 2: 6. Layout reducer (done)
- Facts: `src/app/layout.ts` written per docs/interfaces.md § App. `Demo` type lives in `src/app/demo.ts`. Both typecheck and the inline node verify pass.
- Dead ends: none.
- Next: task 7 — write `src/app/layout.test.ts` for the reducer.

Result: done; log: .ralph/logs/vibes-01b-shell-and-demo-registry-md--6-layout-reducer--worker-1798408655536.log

### Done: 6. Layout reducer

## Task: 7-test-the-layout-reducer

### Attempt 1: 7. Test the layout reducer (2026-12-27T21:58)
Facts:
- Created `src/app/layout.test.ts` (vitest, no config file needed — bare `npx vitest run` works); stub `Demo` via `{ name, createShape }` per `src/app/demo.ts`.
- `reduceLayout` returns the *same* Layout object on a blocked toggle, so the no-mutation test only uses actions that change state; the blocked-returns-same-ref case is tested separately with `toBe`.
- All required cases covered; `src/app/layout.ts` unchanged (no bugs found).
Dead ends:
- First draft asserted `start` equals the pre-action snapshot on every iteration of a loop — trivially false after step 1.
- Second draft built the snapshot array from `seen` before the loop (`seen` had one entry → `undefined` comparisons). Correct pattern: push the layout and its snapshot *before* each `reduceLayout` call — a snapshot taken after the call would mask in-place mutation, since `seen` holds the same object references.
Next:
- Done; line 167 ticked, verify rc=0 (10 tests, typecheck clean).

Result: done; log: .ralph/logs/vibes-01b-shell-and-demo-registry-md--7-test-the-layout-reducer--worker-1798408717112.log

### Done: 7. Test the layout reducer

## Task: 8-mount-the-viewport-as-a-panel

### Attempt 1: 8. Mount the viewport as a panel (2026-12-27T22:01)
<!-- worker: add Facts / Dead ends / Next bullets below -->
- Facts: Created `src/app/context.tsx` (Provide merges values over inherited `useContext` result; Mount returns `mount(item, useContext(Ctx))`), `src/app/viewport-panel.tsx` (viewportPanel = mountable, name "Viewport", needs ["shape"], component holds canvas ref + effect calling mountViewport), `src/demos/registry.ts` (demos = [{ name: "Circles", createShape: createCircles }]), rewrote `src/app/main.tsx` (shape = demos[0].createShape() at module scope, renders `<main><Provide values={{ shape }}><Mount item={viewportPanel} /></Provide></main>`). Full Verify passed: typecheck, 43 unit tests, depcruise, 4 acceptance tests in accept/01-see-an-sdf.test.ts.
- Dead ends: preact 11 root does NOT export `useContext` (import from "preact/hooks") and has no global `JSX` namespace (use `import type { JSX } from "preact"`).
- Next: Task 9 — write `demo-list.tsx`, `shell.tsx` and have `main.tsx` render `<Shell demos={demos} />`.

Result: done; log: .ralph/logs/vibes-01b-shell-and-demo-registry-md--8-mount-the-viewport-as-a-panel--worker-1798408877791.log

### Done: 8. Mount the viewport as a panel

## Task: 9-the-shell

### Attempt 1: 9. The shell (2026-12-27T22:03)
<!-- worker: add Facts / Dead ends / Next bullets below -->

Facts: created src/app/demo-list.tsx (demoListPanel), src/app/shell.tsx (Shell + private Column/demoWorkspace), rewrote main.tsx to render <Shell demos={demos}/>, added shell styles to index.html (main flex row; .workspace/.collapsed/.rail/.content; focus-visible outline; kept canvas rule). Column uses useLayoutEffect on `expanded` to focus the rail when focus was inside its content (contentRef.contains(document.activeElement) check). demoWorkspace is a mountable (name "Demo", needs ["demo"]) that useMemo's createShape, provides shape, mounts viewportPanel; the demo column wraps Mount in Provide key={demo.name} values={{demo}}.
Dead ends: accept/01b-shell.test.ts had two real bugs, both fixed per the task's allowance without weakening any check. (1) `expect.poll(() => promise).resolves.toX` (12 places) throws `SyntaxError` in vitest 5.1.2; converted poll callbacks to `async` and dropped `.resolves`, matchers/values unchanged. (2) After collapsing the Circles column, one poll asserted Design Selection spans `x≈0, x+width≈800` — impossible because the test itself requires the collapsed Circles region to stay in the DOM (box ≤ 61, rail clickable to re-expand); per the documented 48px collapsed rail it is `752`, matching the test's own `width >= 739` model. Changed 800 → 752. Corrected the poll lesson in .ralph/LESSONS.md.
Facts (extra): the Column focus-move effect works as written — Chrome has not blurred the hidden content's focus by the time `useLayoutEffect` runs, so `contentRef.contains(document.activeElement)` is true on collapse. Full Verify passes: typecheck, 43 unit tests, depcruise, 5/5 accept/01b. accept/01-see-an-sdf.test.ts now fails by design (nothing chooses Circles) — task 10.
Next: task 10 — click the "Circles" button in accept/01-see-an-sdf.test.ts's beforeEach.

Result: done; log: .ralph/logs/vibes-01b-shell-and-demo-registry-md--9-the-shell--worker-1798409012959.log

### Done: 9. The shell

## Task: 10-milestone-01-test-chooses-the-circles-first

### Attempt 1: 10. Milestone 01 test chooses the circles first (2026-12-27T22:10)
- `Facts:` `accept/01-see-an-sdf.test.ts` now: clicks `getByRole("button", { name: "Circles" })` in `beforeEach` after the `main` wait; reads `page.locator("main canvas").boundingBox()!.x` into file-level `let canvasLeft = 0`; sets viewport to `800 + canvasLeft` x 600; `expect.poll(async () => …).toBe(true)` on `canvas.width === 800 && canvas.height === 600` (read via `page.evaluate`). `canvasLeft` added to x only in `drag()` (both moves) and the wheel test's `page.mouse.move`. No numbers/colors/assertions in the four tests touched.
- `Facts:` The "Circles" button is rendered in `src/app/demo-list.tsx` (plain text `{demo.name}`), so `getByRole("button", { name: "Circles" })` matches. Verify passed on first run: typecheck clean, 9/9 acceptance tests green in ~3 s.
- `Dead ends:` none — task as written worked first try.
- `Next:` task 10 complete; box ticked.

Result: done; log: .ralph/logs/vibes-01b-shell-and-demo-registry-md--10-milestone-01-test-chooses-the-circles-first--worker-1798409410373.log

### Done: 10. Milestone 01 test chooses the circles first

## Task: 11-enforce-the-boundary-and-accept

### Attempt 1: 11. Enforce the boundary, and accept (2026-12-27T22:11)
<!-- worker: add Facts / Dead ends / Next bullets below -->
- `Facts:` added `demos-only-from-main` rule after `no-circular` in `.dependency-cruiser.cjs` and the Tooling copy in `docs/interfaces.md`; identical text in both. `tools/check` passed with the rule in place (nothing outside `src/` except `src/app/main.tsx` imports `src/demos/`, so no code fix was needed). Probe verify passed: probe import in `src/app/` makes `npm run deps` fail with `error demos-only-from-main: src/app/boundary-probe.ts → src/demos/registry.ts`.
- `Dead ends:` none. One self-inflicted docs edit corrupted a bullet; caught via `git diff` and restored.
- `Next:` task 11 complete; box ticked. Doc corrections: `key={layout.demo.name}` sits on the `Provide` (not the `Mount`); the mountable is `demoWorkspaceMount` whose component is `demoWorkspace`; the viewport `ImageData` is kept until the size changes.

Result: done; log: .ralph/logs/vibes-01b-shell-and-demo-registry-md--11-enforce-the-boundary-and-accept--worker-1798409511470.log

### Done: 11. Enforce the boundary, and accept
