// tools/actuator/tooth-friction.ts: what the teeth of both reducers cost the motor, by load. Prints the table of docs/friction.md.
import { gearPair } from "../../src/assemblies/actuator/reducer/configuration.ts";
import { toothFriction } from "../../src/assemblies/actuator/reducer/tooth-friction.ts";
import { readLab } from "../lab-files.ts";

const simulation = readLab("lab/actuator/control/abs-greased.md");
const [involute, halfPath] = ["involute-printed", "half-path-swap"].map((name) =>
  toothFriction(gearPair(readLab(`lab/actuator/parts/reducer/${name}.md`)), simulation));
console.log("| Load, N·m | Involute, N·m at the motor | Half path, N·m at the motor |\n|---|---|---|");
for (const load of [0, 2, 4, 6, 8, 10]) {
  console.log(`| ${load} | ${involute(load).lossNm.toFixed(3)} | ${halfPath(load).lossNm.toFixed(3)} |`);
}
