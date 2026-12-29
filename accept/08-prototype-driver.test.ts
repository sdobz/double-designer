import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, expect, test } from "vitest";
import type { Trial } from "../src/lab/trial.ts";

const PROCEDURE = "lab/actuator/procedures/involute-prototype.md";
let folder = "";

beforeAll(() => {
  folder = mkdtempSync(join(tmpdir(), "bridge-"));
});
afterAll(() => rmSync(folder, { recursive: true }));

test("the bridge keeps its safety limits", () => {
  execFileSync("python3", ["tools/actuator/test_odrive_bridge.py"], { stdio: "pipe" });
});

test("the same runner and study work through the bridge", { timeout: 60_000 }, () => {
  const trial = join(folder, "fake");
  execFileSync("node", ["tools/run-trial.ts", PROCEDURE, trial, "--stand-in"], { stdio: "pipe" });
  const file = JSON.parse(readFileSync(join(trial, "trial.json"), "utf8")) as Trial;
  expect(file).toMatchObject({ status: "completed", standIn: true });
  const out = execFileSync("node", ["tools/actuator/compare-friction.ts", "--a", "lab/actuator/trials/involute-simulated", "--b", trial], { encoding: "utf8" });
  expect(out).toContain("- control: abs-greased → involute-1");
  expect(Number(/^lossBNm: (.*)$/m.exec(out)![1])).toBeCloseTo(2.5 * 0.0827, 3); // the stand-in's friction current
});

test("a missing drive ends the trial with a reason", () => {
  const result = spawnSync("node", ["tools/run-trial.ts", PROCEDURE, join(folder, "none")], {
    encoding: "utf8", env: { ...process.env, ODRIVE_PYTHON: "/no/such/python" },
  });
  expect(result.status).toBe(1);
  expect(result.stdout).toContain("stopped: the ODrive bridge stopped");
});
