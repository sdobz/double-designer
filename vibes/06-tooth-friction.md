# 06 — Tooth friction

How much torque sliding teeth cost the motor. The method is settled in [docs/friction.md](../docs/friction.md) § Teeth, which already describes the
end of this milestone.

A working prototype is on the git branch `prototype/friction`. Take files from it as each task says, with
`git show prototype/friction:PATH > PATH`, after making the folder, and read what you take. **Don't merge the branch or check it out, and don't take
files that belong to a later task.** Improve what is unclear, but don't change formulas, names, numbers or tolerances.

`tools/check` fails on unused exports and on the acceptance test until the last task, so earlier tasks don't run it. `npx` needs the dev shell:
`nix develop -c ...`. Files that aren't committed yet go in `build/`.

Not in this milestone: the simulated actuator, trials, anything in the browser, better assumptions.
### 1. Acceptance test

It must fail now, and only because the tool is missing.

- Take `accept/06-tooth-friction.test.ts` from the prototype. Change nothing else.

**Verify**
```bash
mkdir -p build && nix develop -c npx --no-install tsc -p . && ! nix develop -c npx vitest run accept/06 > build/06.log 2>&1 && grep -q "tools/tooth-friction.ts" build/06.log
```

- [x] Done

### 2. A configuration as a pair of gears

- Take `src/strain-wave/configuration.ts` from the prototype. It turns the frontmatter of either design's configuration into one `GearPair`.
- Don't change `design.ts`, `flexed.ts` or `half-path.ts`.

**Verify**
```bash
nix develop -c npx --no-install tsc -p . && nix develop -c node --input-type=module -e "
const { gearPair } = await import(process.cwd() + '/src/strain-wave/configuration.ts');
const { readLab } = await import(process.cwd() + '/tools/lab-files.ts');
for (const name of ['involute-printed', 'half-path-swap']) {
  const pair = gearPair(readLab('lab/configurations/' + name + '.md').fields);
  if (pair.teeth !== 72 || pair.ringTeeth !== 74 || pair.ringPitchMm !== 37) throw new Error(name);
}
"
```

- [ ] Done

### 3. Contact and friction

- Take `src/strain-wave/tooth-contact.ts` and `src/strain-wave/tooth-friction.ts` from the prototype. Compare them with `docs/friction.md` § Teeth,
  steps 1 to 5. If a comment or the doc is unclear, fix the wording.
- Take `tools/tooth-friction.ts`.

**Verify**
```bash
nix develop -c npx --no-install tsc -p . && nix develop -c npx vitest run accept/06
```

- [ ] Done

### 4. Test them

- Take `src/strain-wave/tooth-friction.test.ts` from the prototype. It has 6 tests: agreement with the measured overlap, symmetry, drag without a
  load, growth with the load, a load that is too great, and an unknown design.
- If one fails, the code from task 2 or 3 differs from the prototype. Fix that, not the test.

**Verify**
```bash
nix develop -c npx vitest run src/strain-wave/tooth-friction.test.ts
```

- [ ] Done

### 5. Consolidate and accept

No new features.

- Check that the docs named at the top describe the code as it now is. Fix the docs where they don't.
- `git diff prototype/friction -- src/strain-wave tools/tooth-friction.ts accept/06-tooth-friction.test.ts` should show only improvements you made on purpose.
- Remove anything unused. Don't delete the branch.
- If an acceptance test fails with a Vite `renameSync` error, several dev servers were rebuilding their shared cache at once. Run it again.
- `docs/baseline.md` must not have changed.
- The prototype's `src/strain-wave/simulated-actuator.ts` and its test belong to milestone 07: they will show in that diff as missing.

**Verify**
```bash
tools/check && git diff --quiet HEAD -- docs/baseline.md
```

- [ ] Done
