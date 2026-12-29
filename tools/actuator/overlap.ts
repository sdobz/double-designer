// tools/actuator/overlap.ts: the overlap table of docs/baseline.md, per docs/mechanism.md, "Overlap table".
// Reads the printed involute reducer and prints the Markdown table and nothing else.
import { parseInvolute } from "../../src/assemblies/actuator/reducer/involute.ts";
import { readLab } from "../lab-files.ts";
import { toothOverlap } from "../../src/assemblies/actuator/reducer/tooth-overlap.ts";

const design = parseInvolute(readLab("lab/actuator/parts/reducer/involute-printed.md"));
const overlap = toothOverlap(design);
const rad = (deg: number) => (deg * Math.PI) / 180;

const rows = ["| Arc angle from major axis | Overlap in mm |", "|---|---|"];
for (let deg = 0; deg < 90; deg += 1) {
  const mm = overlap(rad(deg));
  if (mm >= 0.0005) rows.push(`| ${deg}° | ${mm.toFixed(3)} |`);
}
const at90 = overlap(rad(90));
rows.push(at90 < 0 ? `| 90° | none, ${(-at90).toFixed(2)} clear |` : `| 90° | ${at90.toFixed(3)} |`);
console.log(rows.join("\n"));
