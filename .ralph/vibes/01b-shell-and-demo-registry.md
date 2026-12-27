# Record: vibes/01b-shell-and-demo-registry.md

## Task: 1-acceptance-test

### Attempt 1: 1. Acceptance test (2026-12-27T21:41)
<!-- worker: add Facts / Dead ends / Next bullets below -->

- `Facts:` created `accept/01b-shell.test.ts` (port 4181, setup copied from `accept/01`, `beforeEach` throws `Error("no Design Selection workspace")` when the region isn't visible within 3 s). All 5 tests fail with exactly that error; Verify passes. `playwright-core@1.66.1` does NOT export `expect`, so Playwright-style matchers (`toBeVisible`, `toBeDisabled`, `toHaveAttribute`) don't exist on vitest's `expect` — use `await expect(locator.isVisible()).resolves.toBe(...)` / `isDisabled()` / `getAttribute(...)` instead. `expect.poll(fn).resolves.toEqual/toBe` works for async-poll chains.
- `Dead ends:` none.
- `Next:` task 2 (move the circles out of the app).

Result: done; log: .ralph/logs/vibes-01b-shell-and-demo-registry-md--1-acceptance-test--worker-1798407697233.log

### Done: 1. Acceptance test
