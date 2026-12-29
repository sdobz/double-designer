// tools/run-trial.ts: runs a procedure and writes a trial. The folder must not exist yet.
//   node tools/run-trial.ts lab/procedures/involute-simulated.md lab/trials/involute-simulated
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { numberField, groupField } from "../src/lab/markdown.ts";
import type { ControlDriver } from "../src/lab/driver.ts";
import { fillIn } from "../src/lab/procedure.ts";
import { runTrial } from "../src/lab/trial.ts";
import { simulatedActuator } from "../src/strain-wave/simulated-actuator.ts";
import { follow, readLab, type LabFile } from "./lab-files.ts";

const [procedurePath, folder] = process.argv.slice(2);
if (procedurePath === undefined || folder === undefined) throw new Error("usage: node tools/run-trial.ts PROCEDURE.md NEW_FOLDER");
if (existsSync(folder)) throw new Error(`${folder} already exists: trials are never overwritten`);

const file = readLab(procedurePath);
const subject = follow(file, "subject");
const machine = follow(subject, "machine");
const fixture = follow(file, "fixture");
const procedure = fillIn(follow(file, "experiment").fields, file.fields);

function driverFor(subject: LabFile): ControlDriver {
  if (subject.fields.kind === "simulation") {
    return simulatedActuator({
      machine: machine.fields,
      configuration: follow(subject, "configuration").fields,
      assumptions: follow(subject, "assumptions").fields,
      fixture: fixture.fields,
    }, numberField(groupField(file.fields, "values"), "pivotIn"));
  }
  throw new Error(`can't drive a ${String(subject.fields.kind)}`);
}

const startedAt = new Date().toISOString();
const { status, reason, samples } = await runTrial(procedure, driverFor(subject));
mkdirSync(folder, { recursive: true });
writeFileSync(`${folder}/procedure.md`, file.text);
writeFileSync(`${folder}/signals.jsonl`, samples.map((s) =>
  `${JSON.stringify(s, (_, v: unknown) => (typeof v === "number" ? Number(v.toFixed(5)) : v))}\n`).join(""));
writeFileSync(`${folder}/metadata.json`, `${JSON.stringify({
  procedure: procedurePath,
  subject: file.fields.subject,
  source: subject.fields.kind,
  startedAt,
  status,
  reason,
  torqueConstantNmPerA: numberField(groupField(machine.fields, "motor"), "torqueConstantNmPerA"),
  procedureFields: file.fields,
}, null, 2)}\n`);
console.log(`${status}${reason === undefined ? "" : `: ${reason}`}, ${samples.length} samples in ${folder}`);
if (status !== "completed") process.exitCode = 1;
