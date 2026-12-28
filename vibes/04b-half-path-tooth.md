# 04b — Half-path tooth study

A fourth study, beside the baseline: a tooth that is not an involute, shaped by its own motion, with sliders for its parameters. The geometry
is settled in [docs/flex-spline-geometry.md](../docs/flex-spline-geometry.md) § Construction, and the interfaces in
[docs/interfaces.md](../docs/interfaces.md) and [docs/ui.md](../docs/ui.md). Those docs already describe the end of this milestone.

A working prototype is on the git branch `prototype/half-path`. Take files from it as each task says, with
`git show prototype/half-path:PATH > PATH`, and read what you take. **Don't merge the branch or check it out, and don't take files that
belong to a later task.** Improve what is unclear, but don't change formulas, names or tolerances.

`tools/check` fails on unused exports and on the acceptance test until the last task, so earlier tasks don't run it. The dev shell is needed
for `npx`: `nix develop -c ...`.

Not in this milestone: sweeping the ring, plots, saving a design, coning of the cup, changing Gears or Strain wave.

### 1. Acceptance test

Written before the study exists, so it must fail now, and only because the study is missing.

- Take `accept/04b-half-path.test.ts` from the prototype. It uses port 4185.
- Change nothing else.

**Verify**
```bash
mkdir -p build && npx --no-install tsc -p . && ! nix develop -c npx vitest run accept/04b > build/04b.log 2>&1 && grep -q "no Half-path tooth study" build/04b.log
```

- [x] Done

### 2. Make room in the flexed shapes

The new tooth needs the pitch curve without the baseline's teeth. No change in behaviour.

- Take `src/strain-wave/flexed.ts` from the prototype. Compared with now it:
  - exports `flexPath` (was `path`) and `wallInside` (was `inside`);
  - adds `pitchCurveParams(semiMajorMm, perimeterMm)`, which `flexParams` now uses instead of its own copy of those six lines.
- Don't touch its test or `docs/baseline.md`: both must pass unchanged.

**Verify**
```bash
grep -q "export function pitchCurveParams" src/strain-wave/flexed.ts && npx --no-install tsc -p . && nix develop -c npx vitest run src/strain-wave && nix develop -c node tools/overlap.ts > build/overlap.md && python3 -c "import sys; sys.exit(open('build/overlap.md').read().strip() not in open('docs/baseline.md').read())"
```

- [x] Done

### 3. Readouts and slider labels

A study can show numbers under its sliders, and each slider shows its label. See `docs/ui.md` § Current outline.

- Take these from the prototype: `src/workspace/readouts-panel.tsx`, `src/workspace/study.ts`, `src/workspace/needs.ts`,
  `src/workspace/needs.test.ts`, `src/workspace/shell.tsx`, `src/workspace/slider-panel.tsx`, `src/circles/study.ts` and `index.html`.
- In `src/strain-wave/studies.ts` edit by hand: add `readouts: [],` after `sliders` in both studies. Don't take that file yet.

**Verify**
```bash
test -f src/workspace/readouts-panel.tsx && npx --no-install tsc -p . && nix develop -c npx vitest run src/workspace src/circles accept/01 accept/02 accept/03
```

- [x] Done

### 4. The tooth

- Take `src/strain-wave/half-path.ts` from the prototype. Compare it with `docs/flex-spline-geometry.md` § Construction, step by step. If a
  comment or the doc is unclear, fix the wording.

**Verify**
```bash
nix develop -c node --input-type=module -e "
const { halfPathTooth, proposedTooth } = await import(process.cwd() + '/src/strain-wave/half-path.ts');
const t = halfPathTooth(proposedTooth);
if (t.moduleMm !== 1 || t.displacementMm !== 0.75 || Math.abs(t.bendingStrain - 0.000745) > 1e-6) throw new Error(JSON.stringify(t));
if (!Object.values(t.params).every(Number.isFinite)) throw new Error('a parameter is not finite');
" && npx --no-install tsc -p .
```

- [x] Done

### 5. Measure its overlap

- Take `src/strain-wave/tooth-overlap.ts` and `tools/half-path.ts` from the prototype. `overlapAroundTooth` replaces the body of `toothOverlap`,
  and both gears' studies use it.
- `docs/baseline.md` must not change.

**Verify**
```bash
nix develop -c node tools/half-path.ts | grep -q "no overlap" && nix develop -c node tools/overlap.ts > build/overlap.md && python3 -c "import sys; sys.exit(open('build/overlap.md').read().strip() not in open('docs/baseline.md').read())" && npx --no-install tsc -p .
```

- [x] Done

### 6. Test the tooth

- [ ] 6. Test the tooth
  <!-- ralph: family=6-test-the-tooth free=1 -->
  The 'prototype' is the git branch `prototype/half-path`, not a folder. Run exactly: `git show prototype/half-path:src/strain-wave/half-path.test.ts > src/strain-wave/half-path.test.ts`. Never search the filesystem for it, and never run `find /`.
  Read the taken file. It has 9 tests covering `half-path.ts` (task 4) and `tooth-overlap.ts` (task 5).
  Run Verify. If a test fails, the code from task 4 or 5 differs from the branch: compare with `git show prototype/half-path:<file>` and fix the src code, not the test. Do not change formulas, names or tolerances.
  Do not touch `src/strain-wave/studies.ts`, `src/studies.ts` or `accept/04b-half-path.test.ts`: they are a later task.
  Do not run `tools/check`: it fails on the acceptance test until the last task.
  Verify:
  ```bash
  nix develop -c npx vitest run src/strain-wave/half-path.test.ts
  ```

### 7. The study

- Take `src/strain-wave/studies.ts` and `src/studies.ts` from the prototype. They add `halfPath`, last in the list.
- In `accept/04-glsl.test.ts`, change `expect(report.length).toBe(7)` to `toBe(10)`: the new study has three shapes, and they are compared too.

**Verify**
```bash
npx --no-install tsc -p . && nix develop -c npx vitest run accept/04
```

- [ ] Done

### 8. Consolidate and accept

No new features.

- Check that `docs/flex-spline-geometry.md` § Construction, `docs/interfaces.md` and `docs/ui.md` describe the code as it now is. Fix the docs
  where they don't. In § Construction, say that `tools/half-path.ts` does the measuring, instead of the prototype.
- Remove anything unused. `git diff prototype/half-path -- src accept/04b-half-path.test.ts tools index.html` should show only
  improvements you made on purpose.
- Add 4185 to the taken ports in `.ralph/LESSONS.md`.
- Don't delete the branch.
- If one acceptance test fails with a Vite `renameSync` error, several dev servers were rebuilding their shared cache at once. Run it again.

**Verify**
```bash
tools/check && ! grep -q "A prototype on the branch" docs/flex-spline-geometry.md && grep -q "4185" .ralph/LESSONS.md
```

- [ ] Done
