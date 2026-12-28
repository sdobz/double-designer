// src/sdf and src/lab are plain computation, and the shared folders never import a subject such as src/strain-wave.
const shared = "^src/(sdf|viewer|workspace|lab)/";

module.exports = {
  forbidden: [
    { name: "sdf-stands-alone", severity: "error", from: { path: "^src/sdf/" }, to: { pathNot: "^(src/sdf/|node_modules/vitest/)" } },
    { name: "lab-stands-alone", severity: "error", from: { path: "^src/lab/" }, to: { pathNot: "^(src/lab/|node_modules/(vitest|yaml)/)" } },
    { name: "viewer-below-workspace", severity: "error", from: { path: "^src/viewer/" }, to: { path: "^src/workspace/" } },
    { name: "shared-knows-no-subject", severity: "error", from: { path: shared }, to: { path: "^src/", pathNot: shared } },
    { name: "no-circular", severity: "error", from: {}, to: { circular: true } },
  ],
  options: {
    doNotFollow: { path: "node_modules" },
    tsPreCompilationDeps: true,
    tsConfig: { fileName: "tsconfig.json" },
  },
};
