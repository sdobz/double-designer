import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, expect, test } from "vitest";

const PROCEDURE = "lab/procedures/involute-prototype.md";
let folder = "";

beforeAll(() => {
  folder = mkdtempSync(join(tmpdir(), "bridge-"));
});
afterAll(() => rmSync(folder, { recursive: true }));

test("the bridge keeps its safety limits", () => {
  execFileSync("python3", ["tools/test_odrive_bridge.py"], { stdio: "pipe" });
});

test("the same runner and study work through the bridge", { timeout: 60_000 }, () => {
  const trial = join(folder, "fake");
  execFileSync("node", ["tools/run-trial.ts", PROCEDURE, trial, "--fake-drive"], { stdio: "pipe" });
  const metadata = JSON.parse(readFileSync(join(trial, "metadata.json"), "utf8")) as { status: string; source: string };
  expect(metadata).toMatchObject({ status: "completed", source: "fake drive" });
  const out = execFileSync("node", ["tools/compare-friction.ts", "--a", "lab/trials/involute-simulated", "--b", trial], { encoding: "utf8" });
  expect(out).toContain("The procedures are the same apart from their subject.");
  expect(Number(/^lossBNm: (.*)$/m.exec(out)![1])).toBeCloseTo(2.5 * 0.0827, 3); // the stand-in's friction current
});

test("a missing drive ends the trial with a reason", () => {
  const result = spawnSync("node", ["tools/run-trial.ts", PROCEDURE, join(folder, "none")], {
    encoding: "utf8", env: { ...process.env, ODRIVE_PYTHON: "/no/such/python" },
  });
  expect(result.status).toBe(1);
  expect(result.stdout).toContain("stopped: the ODrive bridge stopped");
});
