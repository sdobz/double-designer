# 05 — The lab

Descriptions of machines, methods and results as flat files in `lab/`, and the code that reads them and runs them. The words are settled in
[docs/manufacturing-workflow.md](../docs/manufacturing-workflow.md) § Words and § The interfaces, and the studies in [docs/friction.md](../docs/friction.md) § The study.

A working prototype is on the git branch `prototype/friction`. Take files from it as each task says, with
`git show prototype/friction:PATH > PATH`, after making the folder, and read what you take. **Don't merge the branch or check it out, and don't take
files that belong to a later task.** Improve what is unclear, but don't change formulas, names, numbers or tolerances.

`tools/check` fails on unused exports and on the acceptance test until the last task, so earlier tasks don't run it. `npx` needs the dev shell:
`nix develop -c ...`. Files that aren't committed yet go in `build/`.

Not in this milestone: friction of teeth, the simulated actuator, the ODrive, running a trial from the command line, anything in the browser.
### 1. Acceptance test

- [x] 1. Acceptance test
  <!-- ralph: family=1-acceptance-test free=1 -->
  - The prototype is a git branch of this repo (`.git/refs/heads/prototype/friction`). Create the test with exactly: `mkdir -p accept && git show prototype/friction:accept/05-lab-files.test.ts > accept/05-lab-files.test.ts`
  - Do not search the filesystem (`find /` blocks for 20+ minutes); `git show` is the whole step.
  - Change nothing else. Don't run tsc: the type check fails until task 3.
  - Expected: the test runs and fails because `src/lab/markdown.ts` doesn't exist yet.
  - `nix develop -c npx vitest run accept/05` can be slow; if so, run it with `bgrun`/`bgwait` (rule 7), redirecting to `build/05.log`.
  Verify:
  ```bash
  mkdir -p build && ! nix develop -c npx vitest run accept/05 > build/05.log 2>&1 && grep -q "src/lab/markdown.ts" build/05.log
  ```

### 2. The lab's files

Text only.

- Take these from the prototype: `lab/README.md`, and every file in `lab/machines/`, `lab/assumptions/`, `lab/simulations/`, `lab/prototypes/`,
  `lab/fixtures/`, `lab/experiments/` and `lab/procedures/`. List them with `git ls-tree -r --name-only prototype/friction lab`.
- Don't take `lab/trials/` or `lab/conclusions/`: milestone 07 makes those. `lab/configurations/` is already here.

**Verify**
```bash
for d in machines assumptions simulations prototypes fixtures experiments procedures; do for f in $(git ls-tree -r --name-only prototype/friction lab/$d); do test -s "$f" || { echo "missing $f"; exit 1; }; done; done; test ! -e lab/trials && test ! -e lab/conclusions && grep -q assumptions lab/README.md
```

- [x] Done

### 3. Read the files

- Add the dependency: `nix develop -c npm install --save-exact yaml@2.9.1`. It is already in `node_modules`, as a dependency of another package, and it
  replaces writing a parser.
- Take these from the prototype: `src/lab/markdown.ts`, `src/lab/channels.ts`, `src/lab/driver.ts`, `src/lab/procedure.ts`,
  `src/lab/procedure.test.ts` and `tools/lab-files.ts`.
- `src/lab` is plain computation: only `tools/` reads files.

**Verify**
```bash
grep -q '"yaml": "2.9.1"' package.json && nix develop -c npx --no-install tsc -p . && nix develop -c npx vitest run src/lab/procedure.test.ts accept/05
```

- [ ] Done

### 4. Run a procedure, and find the friction

- Take these from the prototype: `src/lab/trial.ts`, `src/lab/friction-loss.ts` and `src/lab/trial.test.ts`.
- The test drives a stand-in machine that moves exactly as told, with 3 A of friction, and expects the study to find it.

**Verify**
```bash
nix develop -c npx --no-install tsc -p . && nix develop -c npx vitest run src/lab/trial.test.ts
```

- [ ] Done

### 5. Compare two groups

- Take `src/lab/compare.ts` and `src/lab/compare.test.ts` from the prototype.

**Verify**
```bash
nix develop -c npx --no-install tsc -p . && nix develop -c npx vitest run src/lab/compare.test.ts
```

- [ ] Done

### 6. Consolidate and accept

No new features.

- Check that the docs named at the top describe the code as it now is. Fix the docs where they don't.
- `git diff prototype/friction -- src/lab tools/lab-files.ts accept/05-lab-files.test.ts` should show only improvements you made on purpose.
- Remove anything unused. Don't delete the branch.
- If an acceptance test fails with a Vite `renameSync` error, several dev servers were rebuilding their shared cache at once. Run it again.
- Take `.dependency-cruiser.cjs` from the prototype. It adds `src/lab` to the shared folders, and a rule that it imports nothing but `yaml`.
- In `docs/architecture.md` § Folders, add a row: `src/lab` knows about procedures, trials and studies of trials, and no subject. In
  `docs/interfaces.md` § Tooling, bring the list of import rules up to date.

**Verify**
```bash
tools/check && grep -q "lab-stands-alone" .dependency-cruiser.cjs && grep -q "src/lab" docs/architecture.md docs/interfaces.md
```

- [ ] Done
