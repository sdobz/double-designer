// tools/compare-friction.ts: does A or B lose less to friction? Prints a conclusion as Markdown.
//   node tools/compare-friction.ts --a TRIAL... --b TRIAL... > lab/conclusions/NAME.md
import { readFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { compare, differences } from "../src/lab/compare.ts";
import { frictionLoss, summarize } from "../src/lab/friction-loss.ts";
import type { Sample } from "../src/lab/trial.ts";

interface Metadata { subject: string; source: string; status: string; torqueConstantNmPerA: number; procedureFields: unknown }

const { values } = parseArgs({ options: { a: { type: "string", multiple: true }, b: { type: "string", multiple: true } } });
const groups = { A: values.a ?? [], B: values.b ?? [] };
if (groups.A.length === 0 || groups.B.length === 0) throw new Error("give at least one trial for --a and one for --b");

function read(folder: string) {
  const metadata = JSON.parse(readFileSync(`${folder}/metadata.json`, "utf8")) as Metadata;
  if (metadata.status !== "completed") throw new Error(`${folder} did not complete`);
  const samples = readFileSync(`${folder}/signals.jsonl`, "utf8").trim().split("\n").map((line) => JSON.parse(line) as Sample);
  return { folder, metadata, loss: frictionLoss(samples, metadata.torqueConstantNmPerA) };
}
const a = groups.A.map(read);
const b = groups.B.map(read);
const changed = [...new Set([...a, ...b].flatMap((t) => differences(a[0].metadata.procedureFields, t.metadata.procedureFields)))];
for (const group of [a, b]) {
  if (new Set(group.map((t) => t.metadata.subject)).size > 1) throw new Error("all trials of a group must have the same subject");
}

const [sumA, sumB] = [a, b].map((group) => summarize(group.flatMap((t) => t.loss.passesNm)));
const result = compare(sumA, sumB);
const nm = (x: number) => x.toFixed(4);
const percent = Math.abs((100 * result.differenceNm) / Math.max(sumA.meanNm, sumB.meanNm)).toFixed(0);
const mean = (xs: number[]) => xs.reduce((sum, x) => sum + x, 0) / xs.length;

console.log(`---
study: compare-friction
a: ${JSON.stringify(groups.A)}
b: ${JSON.stringify(groups.B)}
lossANm: ${nm(sumA.meanNm)}
lossBNm: ${nm(sumB.meanNm)}
differenceNm: ${nm(result.differenceNm)}
uncertaintyNm: ${nm(result.uncertaintyNm)}
lower: ${result.lower}
---

# Friction of A against B

${result.lower === "neither"
  ? "**No clear difference.** It is smaller than the uncertainty."
  : `**${result.lower} loses less to friction,** by ${percent}%.`}

| | Subject | Source | Passes | Loss at the motor, N·m | Spread, N·m | Weight, N·m |
|---|---|---|---|---|---|---|
${[["A", a, sumA], ["B", b, sumB]].map(([name, group, sum]) => {
  const [g, s] = [group as typeof a, sum as typeof sumA];
  return `| ${String(name)} | ${g[0].metadata.subject} | ${g[0].metadata.source} | ${s.passesNm.length} | ${nm(s.meanNm)} | ${nm(s.spreadNm)} | ${nm(mean(g.map((t) => t.loss.weightNm)))} |`;
}).join("\n")}

${changed.length === 0
  ? "The procedures are the same apart from their subject."
  : `**Careful: the procedures also differ in** ${changed.join(", ")}.`}
${[...a, ...b].some((t) => t.metadata.source === "simulation") ? "Simulated losses rest on the assumptions named by the simulation, which are guesses until fitted to a prototype. The tooth stiffness decides\nwhich tooth looks better: see docs/friction.md.\n" : ""}`);
