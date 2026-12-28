# strain-wave

A browser tool for looking at, and then designing, strain wave gear teeth. Shapes are signed distance fields (SDFs).

1. Reproduce an existing design (involute teeth, elliptical wave generator), scrub it, and see overlap in red.
2. Describe what a good tooth does as geometric principles, and use them to design a new spline.

- [docs/architecture.md](docs/architecture.md): how it fits together, the folders, and why
- [docs/design.md](docs/design.md): code patterns, and rules for changing code
- [docs/interfaces.md](docs/interfaces.md): names, signatures and data shapes, and the tooling
- [docs/baseline.md](docs/baseline.md): the existing design we validate against
- [docs/flex-spline-geometry.md](docs/flex-spline-geometry.md): what a new tooth and cup must do, and the proposed shape
- [docs/milestones.md](docs/milestones.md): the development arc

## Run it

```bash
nix develop -c npm ci
nix develop -c npm run dev
```

`tools/check` typechecks and runs the unit, acceptance and lint steps. In the browser: drag a circle to move it, drag the background to pan, and scroll to zoom.
