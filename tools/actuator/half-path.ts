// tools/actuator/half-path.ts: the largest overlap of the half-path tooth over 0 to 90° of arc, for docs/flex-spline-geometry.md.
// Any field of HalfPathDesign can be given: node tools/actuator/half-path.ts teeth=100 clearanceMm=0
import { proposedTooth } from "../../src/assemblies/actuator/reducer/half-path.ts";
import { halfPathOverlap } from "../../src/assemblies/actuator/reducer/tooth-overlap.ts";

const design: Record<string, number> = { ...proposedTooth };
for (const arg of process.argv.slice(2)) {
  const [name, value] = arg.split("=");
  if (!(name in design) || value === undefined || value === "" || !Number.isFinite(Number(value))) {
    throw new Error(`expected <name>=<number> with a name from ${Object.keys(proposedTooth).join(", ")}, not ${arg}`);
  }
  design[name] = Number(value);
}

const overlap = halfPathOverlap({ ...proposedTooth, ...design });
let largest = { deg: 0, mm: -Infinity };
for (let deg = 0; deg <= 90; deg += 0.5) {
  const mm = overlap((deg * Math.PI) / 180);
  if (mm > largest.mm) largest = { deg, mm };
}
console.log(Object.entries(design).map(([name, value]) => `${name}=${value}`).join(" "));
console.log(largest.mm > 0
  ? `largest overlap: ${largest.mm.toFixed(4)} mm at ${largest.deg}°`
  : `no overlap; closest: ${(-largest.mm).toFixed(4)} mm at ${largest.deg}°`);
