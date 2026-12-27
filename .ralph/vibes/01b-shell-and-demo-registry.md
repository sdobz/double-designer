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
