import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { expect, test } from "vitest";

test("the friction table in friction.md is what the tool works out", { timeout: 30_000 }, () => {
  const out = execFileSync("node", ["tools/actuator/tooth-friction.ts"], { encoding: "utf8" }).trim();
  expect(readFileSync("docs/friction.md", "utf8")).toContain(out);
  const rows = out.split("\n").slice(2).map((line) => line.split("|").slice(1, 4).map(Number));
  expect(rows).toHaveLength(6);
  expect(rows[0][2]).toBe(0); // the half path has a gap, so without a load nothing rubs
  for (const [, involute, halfPath] of rows) expect(halfPath).toBeLessThan(involute);
});
