import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, expect, test } from "vitest";
import type { Trial } from "../src/lab/trial.ts";
import { readProcedure } from "../tools/lab-files.ts";

const node = (...args: string[]) => execFileSync("node", args, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
const names = ["half-path", "involute"];
let folder = "";

beforeAll(() => {
  folder = mkdtempSync(join(tmpdir(), "trials-"));
  for (const name of names) node("tools/run-trial.ts", `lab/actuator/procedures/${name}-simulated.md`, join(folder, name));
}, 60_000);

afterAll(() => rmSync(folder, { recursive: true }));

test("the trials in the lab are what the simulation gives today", () => {
  for (const name of names) {
    expect(readFileSync(join(folder, name, "signals.jsonl"), "utf8") === readFileSync(`lab/actuator/trials/${name}-simulated/signals.jsonl`, "utf8"), name).toBe(true);
  }
});

test("a trial is never overwritten", () => {
  expect(() => node("tools/run-trial.ts", "lab/actuator/procedures/involute-simulated.md", join(folder, "involute"))).toThrow("never overwritten");
});

test("a trial holds a copy of every input", () => {
  const { inputs, code } = JSON.parse(readFileSync(join(folder, "half-path", "trial.json"), "utf8")) as Trial;
  expect(inputs).toEqual(readProcedure("lab/actuator/procedures/half-path-simulated.md"));
  expect(inputs.control.fields.frictionCoefficient).toBe(0.15);
  expect(code.commit).toMatch(/^[0-9a-f]{40}$/);
});

test("the study says which is lower, and what was compared", () => {
  const out = node("tools/actuator/compare-friction.ts", "--a", "lab/actuator/trials/half-path-simulated", "--b", "lab/actuator/trials/involute-simulated");
  expect(out).toContain("- reducer: half-path-swap → involute-printed");
  expect(out).toContain("Only one input differs");
  expect(out).toMatch(/^lower: A$/m);
});

test("the study recovers the friction that was put in", () => {
  const out = node("tools/actuator/compare-friction.ts", "--a", join(folder, "half-path"), "--b", join(folder, "involute"));
  const number = (name: string) => Number(new RegExp(`^${name}: (.*)$`, "m").exec(out)![1]);
  // 0.2 of other drag, plus the teeth at about 4 N·m, from docs/friction.md
  expect(number("lossANm")).toBeCloseTo(0.2 + 0.021, 2);
  expect(number("lossBNm")).toBeCloseTo(0.2 + 0.048, 2);
});
