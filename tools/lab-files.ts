// Reads the lab's files.
import { readFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { readInputs, type Inputs } from "../src/lab/inputs.ts";
import { frontmatter, type Fields } from "../src/lab/markdown.ts";
import type { Sample } from "../src/actuator/trial.ts";

export interface TrialFile { // trial.json
  readonly status: "completed" | "stopped";
  readonly reason?: string; // why it stopped early
  readonly startedAt: string;
  readonly fakeDrive?: true; // the stand-in was used, so it measures nothing
  readonly code: { readonly commit: string; readonly changed: boolean }; // changed: src/ or tools/ had uncommitted changes
  readonly inputs: Inputs;
}

export function readLab(path: string): Fields {
  return frontmatter(readFileSync(path, "utf8"));
}

// Takes the path of a procedure. The assembly's folder is two levels up.
export function readProcedure(path: string): Inputs {
  const assembly = dirname(dirname(path));
  return readInputs(basename(path, ".md"), (inside) => readFileSync(join(assembly, inside), "utf8"));
}

export function readTrial(folder: string): { trial: TrialFile; samples: Sample[] } {
  return {
    trial: JSON.parse(readFileSync(join(folder, "trial.json"), "utf8")) as TrialFile,
    samples: readFileSync(join(folder, "signals.jsonl"), "utf8").trim().split("\n").map((line) => JSON.parse(line) as Sample),
  };
}
