// tools/run-trial.ts: runs a procedure and writes a trial. The folder must not exist yet.
//   node tools/run-trial.ts lab/procedures/involute-simulated.md lab/trials/involute-simulated
// A prototype needs an ODrive, and ODRIVE_PYTHON set to a Python that has the odrive package. Read docs/shop-day.md first.
// With --fake-drive it uses a stand-in instead, which tests the software and measures nothing.
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { numberField, groupField } from "../src/lab/markdown.ts";
import type { ControlDriver } from "../src/lab/driver.ts";
import { fillIn } from "../src/lab/procedure.ts";
import { runTrial } from "../src/lab/trial.ts";
import { bridgeDriver } from "./bridge-driver.ts";
import { simulatedActuator } from "../src/strain-wave/simulated-actuator.ts";
import { follow, readLab, type LabFile } from "./lab-files.ts";

const fake = process.argv.includes("--fake-drive");
const [procedurePath, folder] = process.argv.slice(2).filter((arg) => arg !== "--fake-drive");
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
  if (subject.fields.kind === "prototype") {
    return bridgeDriver([process.env.ODRIVE_PYTHON ?? "python3", "tools/odrive_bridge.py", ...(fake ? ["--fake"] : [])], {
      horizontalRev: numberField(subject.fields, "horizontalRev"),
      raisingSign: numberField(subject.fields, "raisingSign"),
    });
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
  source: fake && subject.fields.kind === "prototype" ? "fake drive" : subject.fields.kind,
  startedAt,
  status,
  reason,
  torqueConstantNmPerA: numberField(groupField(machine.fields, "motor"), "torqueConstantNmPerA"),
  procedureFields: file.fields,
}, null, 2)}\n`);
console.log(`${status}${reason === undefined ? "" : `: ${reason}`}, ${samples.length} samples in ${folder}`);
if (status !== "completed") process.exitCode = 1;
