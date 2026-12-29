// tools/tooth-friction.ts: what the teeth of two configurations cost the motor, by load. Prints the table of docs/friction.md.
import { gearPair } from "../src/strain-wave/configuration.ts";
import { toothFriction } from "../src/strain-wave/tooth-friction.ts";
import { readLab } from "./lab-files.ts";

const assumptions = readLab("lab/assumptions/abs-greased.md").fields;
const [involute, halfPath] = ["involute-printed", "half-path-swap"].map((name) =>
  toothFriction(gearPair(readLab(`lab/configurations/${name}.md`).fields), assumptions));
console.log("| Load, N·m | Involute, N·m at the motor | Half path, N·m at the motor |\n|---|---|---|");
for (const load of [0, 2, 4, 6, 8, 10]) {
  console.log(`| ${load} | ${involute(load).lossNm.toFixed(3)} | ${halfPath(load).lossNm.toFixed(3)} |`);
}
