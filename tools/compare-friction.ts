// tools/compare-friction.ts: does A or B lose less to friction? Prints a conclusion as Markdown.
//   node tools/compare-friction.ts --a TRIAL... --b TRIAL...
import { parseArgs } from "node:util";
import { compare } from "../src/actuator/compare.ts";
import { differences } from "../src/lab/differences.ts";
import { frictionLoss, summarize } from "../src/actuator/friction-loss.ts";
import { numberField } from "../src/lab/markdown.ts";
import { readTrial } from "./lab-files.ts";

const { values } = parseArgs({ options: { a: { type: "string", multiple: true }, b: { type: "string", multiple: true } } });
const groups = { A: values.a ?? [], B: values.b ?? [] };
if (groups.A.length === 0 || groups.B.length === 0) throw new Error("give at least one trial for --a and one for --b");

function read(folder: string) {
  const { trial, samples } = readTrial(folder);
  if (trial.status !== "completed") throw new Error(`${folder} did not complete`);
  return { trial, loss: frictionLoss(samples, numberField(trial.inputs.parts.motor.fields, "torqueConstantNmPerA")) };
}
type Group = ReturnType<typeof read>[];
const a = groups.A.map(read);
const b = groups.B.map(read);
for (const [name, group] of [["A", a], ["B", b]] as const) {
  const changed = group.flatMap((t) => differences(group[0].trial.inputs, t.trial.inputs));
  if (changed.length > 0) throw new Error(`the trials of ${name} must be repeats, but differ in ${changed[0].what}`);
}
const [inputsA, inputsB] = [a[0].trial.inputs, b[0].trial.inputs];
if (inputsA.experiment.name !== inputsB.experiment.name) throw new Error("the trials must be of the same experiment");
const changed = differences(inputsA, inputsB);

const [sumA, sumB] = [a, b].map((group) => summarize(group.flatMap((t) => t.loss.passesNm)));
const result = compare(sumA, sumB);
const nm = (x: number) => x.toFixed(4);
const percent = Math.abs((100 * result.differenceNm) / Math.max(sumA.meanNm, sumB.meanNm)).toFixed(0);
const mean = (xs: number[]) => xs.reduce((sum, x) => sum + x, 0) / xs.length;
const row = (name: string, group: Group, sum: typeof sumA) => {
  const { inputs: { parts, control }, fakeDrive } = group[0].trial;
  const cells = [name, parts.reducer.name, `${control.name}${fakeDrive === true ? " (fake drive)" : ""}`, sum.passesNm.length,
    nm(sum.meanNm), nm(sum.spreadNm), nm(mean(group.map((t) => t.loss.weightNm)))];
  return `| ${cells.join(" | ")} |`;
};
const compared = changed.length === 0
  ? "Nothing differs between their inputs, so this only shows how well trials repeat."
  : changed.length === 1
    ? "Only one input differs, so that is what was compared:"
    : `**Careful: ${changed.length} inputs differ,** so the cause isn't clear:`;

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

| | Reducer | Control | Passes | Loss at the motor, N·m | Spread, N·m | Weight, N·m |
|---|---|---|---|---|---|---|
${row("A", a, sumA)}
${row("B", b, sumB)}

${[compared, ...changed.map((d) => `- ${d.what}: ${d.a} → ${d.b}`)].join("\n")}
${[...a, ...b].some((t) => t.trial.inputs.control.fields.variant === "simulated") ? "\nSimulated losses rest on the guesses in the control's configuration, until they are fitted to a prototype. The tooth stiffness decides\nwhich tooth looks better: see docs/friction.md." : ""}`);
