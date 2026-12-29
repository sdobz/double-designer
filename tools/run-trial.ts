// tools/run-trial.ts: runs a procedure of any assembly and writes a trial. The folder must not exist yet.
//   node tools/run-trial.ts lab/actuator/procedures/involute-simulated.md lab/actuator/trials/involute-simulated
// With --stand-in, something pretends to be the hardware, which tests the software and measures nothing. Read docs/shop-day.md before using the
// actuator's hardware.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { basename } from "node:path";
import { isSimulated } from "../src/lab/inputs.ts";
import { fillIn } from "../src/lab/procedure.ts";
import { runTrial, type Trial } from "../src/lab/trial.ts";
import { assemblies } from "./assemblies.ts";
import { assemblyFolder, readProcedure } from "./lab-files.ts";

const standIn = process.argv.includes("--stand-in");
const [procedurePath, folder] = process.argv.slice(2).filter((arg) => arg !== "--stand-in");
if (procedurePath === undefined || folder === undefined) throw new Error("usage: node tools/run-trial.ts PROCEDURE.md NEW_FOLDER [--stand-in]");
if (existsSync(folder)) throw new Error(`${folder} already exists: trials are never overwritten`);

const name = basename(assemblyFolder(procedurePath));
const runnable = assemblies[name];
if (runnable === undefined) throw new Error(`no code for the assembly ${name}`);
const { assembly, hardware } = runnable;
const inputs = readProcedure(procedurePath);
const procedure = fillIn(assembly, inputs);
const simulated = isSimulated(inputs.control);
if (simulated && standIn) throw new Error("--stand-in is for hardware, and this procedure is simulated");

const git = (...args: string[]) => execFileSync("git", args, { encoding: "utf8" }).trim();
const code = { commit: git("rev-parse", "HEAD"), changed: git("status", "--porcelain", "--", "src", "tools") !== "" };
const startedAt = new Date().toISOString();
const control = simulated ? assembly.simulate(inputs) : hardware(inputs, standIn);
const { status, reason, samples } = await runTrial(procedure, control);
const trial: Trial = { status, reason, startedAt, ...(standIn ? { standIn: true } : {}), code, inputs };
mkdirSync(folder, { recursive: true });
writeFileSync(`${folder}/signals.jsonl`, samples.map((s) =>
  `${JSON.stringify(s, (_, v: unknown) => (typeof v === "number" ? Number(v.toFixed(5)) : v))}\n`).join(""));
writeFileSync(`${folder}/trial.json`, `${JSON.stringify(trial, null, 2)}\n`);
console.log(`${status}${reason === undefined ? "" : `: ${reason}`}, ${samples.length} samples in ${folder}`);
if (status !== "completed") process.exitCode = 1;
