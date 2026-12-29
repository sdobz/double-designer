import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, expect, test } from "vitest";

const node = (...args: string[]) => execFileSync("node", args, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
const names = ["half-path", "involute"];
let folder = "";

beforeAll(() => {
  folder = mkdtempSync(join(tmpdir(), "trials-"));
  for (const name of names) node("tools/run-trial.ts", `lab/procedures/${name}-simulated.md`, join(folder, name));
}, 60_000);

afterAll(() => rmSync(folder, { recursive: true }));

test("the trials in the lab are what the simulation gives today", () => {
  for (const name of names) {
    expect(readFileSync(join(folder, name, "signals.jsonl"), "utf8") === readFileSync(`lab/trials/${name}-simulated/signals.jsonl`, "utf8"), name).toBe(true);
  }
});

test("a trial is never overwritten", () => {
  expect(() => node("tools/run-trial.ts", "lab/procedures/involute-simulated.md", join(folder, "involute"))).toThrow("never overwritten");
});

test("the conclusion in the lab is what the study finds", () => {
  const out = node("tools/compare-friction.ts", "--a", "lab/trials/half-path-simulated", "--b", "lab/trials/involute-simulated");
  expect(readFileSync("lab/conclusions/tooth-friction-simulated.md", "utf8")).toBe(out);
  expect(out).toContain("The procedures are the same apart from their subject.");
  expect(out).toMatch(/^lower: A$/m);
});

test("the study recovers the friction that was put in", () => {
  const out = node("tools/compare-friction.ts", "--a", join(folder, "half-path"), "--b", join(folder, "involute"));
  const number = (name: string) => Number(new RegExp(`^${name}: (.*)$`, "m").exec(out)![1]);
  // 0.2 of other drag, plus the teeth at about 4 N·m, from docs/friction.md
  expect(number("lossANm")).toBeCloseTo(0.2 + 0.021, 2);
  expect(number("lossBNm")).toBeCloseTo(0.2 + 0.048, 2);
});
