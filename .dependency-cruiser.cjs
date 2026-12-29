// The program is everything in src/ but src/assemblies, and never imports an assembly, except to list them in src/studies.ts.
const program = "^src/(sdf|viewer|workspace|lab)/";

module.exports = {
  forbidden: [
    { name: "sdf-stands-alone", severity: "error", from: { path: "^src/sdf/" }, to: { pathNot: "^(src/sdf/|node_modules/vitest/)" } },
    { name: "lab-stands-alone", severity: "error", from: { path: "^src/lab/" }, to: { pathNot: "^(src/lab/|node_modules/(vitest|yaml)/)" } },
    { name: "viewer-below-workspace", severity: "error", from: { path: "^src/viewer/" }, to: { path: "^src/workspace/" } },
    { name: "program-knows-no-assembly", severity: "error", from: { path: program }, to: { path: "^src/", pathNot: program } },
    { name: "assemblies-stand-apart", severity: "error", from: { path: "^src/assemblies/([^/]+)/" }, to: { path: "^src/assemblies/", pathNot: "^src/assemblies/$1/" } },
    { name: "no-circular", severity: "error", from: {}, to: { circular: true } },
  ],
  options: {
    doNotFollow: { path: "node_modules" },
    tsPreCompilationDeps: true,
    tsConfig: { fileName: "tsconfig.json" },
  },
};
