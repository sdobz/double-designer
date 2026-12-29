// Reads the lab's files.
import { readFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { readInputs, type Inputs } from "../src/lab/inputs.ts";
import { frontmatter, type Fields } from "../src/lab/markdown.ts";
import type { Trial } from "../src/lab/trial.ts";

export function readLab(path: string): Fields {
  return frontmatter(readFileSync(path, "utf8"));
}

// The assembly that a procedure is for: `lab/<assembly>/procedures/<name>.md`.
export function assemblyFolder(procedurePath: string): string {
  return dirname(dirname(procedurePath));
}

export function readProcedure(path: string): Inputs {
  const assembly = assemblyFolder(path);
  return readInputs(basename(path, ".md"), (inside) => readFileSync(join(assembly, inside), "utf8"));
}

// The caller says what a sample of its assembly holds.
export function readTrial<S>(folder: string): { trial: Trial; samples: S[] } {
  return {
    trial: JSON.parse(readFileSync(join(folder, "trial.json"), "utf8")) as Trial,
    samples: readFileSync(join(folder, "signals.jsonl"), "utf8").trim().split("\n").map((line) => JSON.parse(line) as S),
  };
}
