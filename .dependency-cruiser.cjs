const layers = {
  sdf: ["sdf"],
  mechanism: ["mechanism", "sdf"],
  measure: ["measure", "mechanism", "sdf"],
  principles: ["principles", "measure", "mechanism", "sdf"],
  render: ["render", "sdf"],
};

module.exports = {
  forbidden: [
    ...Object.entries(layers).map(([layer, allowed]) => ({
      name: `${layer}-imports`,
      severity: "error",
      from: { path: `^src/${layer}/` },
      to: { pathNot: `^(src/(${allowed.join("|")})/|node_modules/vitest/)` },
    })),
    { name: "no-circular", severity: "error", from: {}, to: { circular: true } },
    { name: "demos-only-from-main", severity: "error", from: { path: "^src/", pathNot: "^src/(demos/|app/main\\.tsx$)" }, to: { path: "^src/demos/" } },
  ],
  options: {
    doNotFollow: { path: "node_modules" },
    tsPreCompilationDeps: true,
    tsConfig: { fileName: "tsconfig.json" },
  },
};
