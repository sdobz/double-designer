// tools/overlap.ts: the overlap table of docs/baseline.md, per docs/mechanism.md, "Overlap table".
// Reads designs/baseline.json and prints the Markdown table and nothing else.
import { readFileSync } from "node:fs";
import { parseDesign } from "../src/strain-wave/design.ts";
import { toothOverlap } from "../src/strain-wave/tooth-overlap.ts";
import { typescriptBackend } from "../src/sdf/to-js.ts";

const design = parseDesign(JSON.parse(readFileSync("designs/baseline.json", "utf8")));
const overlap = toothOverlap(design, typescriptBackend);
const rad = (deg: number) => (deg * Math.PI) / 180;

const rows = ["| Arc angle from major axis | Overlap in mm |", "|---|---|"];
for (let deg = 0; deg < 90; deg += 1) {
  const mm = overlap(rad(deg));
  if (mm >= 0.0005) rows.push(`| ${deg}° | ${mm.toFixed(3)} |`);
}
const at90 = overlap(rad(90));
rows.push(at90 < 0 ? `| 90° | none, ${(-at90).toFixed(2)} clear |` : `| 90° | ${at90.toFixed(3)} |`);
console.log(rows.join("\n"));
