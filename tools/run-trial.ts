// tools/run-trial.ts: runs a procedure and writes a trial. The folder must not exist yet.
//   node tools/run-trial.ts lab/actuator/procedures/involute-simulated.md lab/actuator/trials/involute-simulated
// A prototype needs an ODrive, and ODRIVE_PYTHON set to a Python that has the odrive package. Read docs/shop-day.md first.
// With --fake-drive it uses a stand-in instead, which tests the software and measures nothing.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import type { Control } from "../src/actuator/control.ts";
import type { Inputs } from "../src/lab/inputs.ts";
import { numberField } from "../src/lab/markdown.ts";
import { fillIn } from "../src/actuator/procedure.ts";
import { runTrial } from "../src/actuator/trial.ts";
import { simulatedControl } from "../src/actuator/simulated-control.ts";
import { readProcedure, type TrialFile } from "./lab-files.ts";
import { odriveControl } from "./odrive-control.ts";

const fake = process.argv.includes("--fake-drive");
const [procedurePath, folder] = process.argv.slice(2).filter((arg) => arg !== "--fake-drive");
if (procedurePath === undefined || folder === undefined) throw new Error("usage: node tools/run-trial.ts PROCEDURE.md NEW_FOLDER");
if (existsSync(folder)) throw new Error(`${folder} already exists: trials are never overwritten`);

function controlFor(inputs: Inputs): Control {
  const { variant, ...fields } = inputs.control.fields;
  if (variant === "simulated") {
    if (fake) throw new Error("--fake-drive is for hardware, and this procedure is simulated");
    return simulatedControl(inputs);
  }
  if (variant === "odrive") {
    if (fields.fitted === undefined) throw new Error(`${inputs.control.name} must say which parts are fitted`);
    return odriveControl([process.env.ODRIVE_PYTHON ?? "python3", "tools/odrive_bridge.py", ...(fake ? ["--fake"] : [])], {
      horizontalRev: numberField(fields, "horizontalRev"),
      raisingSign: numberField(fields, "raisingSign"),
    });
  }
  throw new Error(`unknown control variant: ${String(variant)}`);
}

const git = (...args: string[]) => execFileSync("git", args, { encoding: "utf8" }).trim();
const code = { commit: git("rev-parse", "HEAD"), changed: git("status", "--porcelain", "--", "src", "tools") !== "" };
const inputs = readProcedure(procedurePath);
const procedure = fillIn(inputs);
const startedAt = new Date().toISOString();
const { status, reason, samples } = await runTrial(procedure, controlFor(inputs));
const trial: TrialFile = { status, reason, startedAt, ...(fake ? { fakeDrive: true } : {}), code, inputs };
mkdirSync(folder, { recursive: true });
writeFileSync(`${folder}/signals.jsonl`, samples.map((s) =>
  `${JSON.stringify(s, (_, v: unknown) => (typeof v === "number" ? Number(v.toFixed(5)) : v))}\n`).join(""));
writeFileSync(`${folder}/trial.json`, `${JSON.stringify(trial, null, 2)}\n`);
console.log(`${status}${reason === undefined ? "" : `: ${reason}`}, ${samples.length} samples in ${folder}`);
if (status !== "completed") process.exitCode = 1;
