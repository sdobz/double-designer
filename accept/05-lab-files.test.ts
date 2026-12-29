import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { expect, test } from "vitest";
import { differences } from "../src/lab/differences.ts";
import { fillIn } from "../src/actuator/procedure.ts";
import { gearPair } from "../src/actuator/reducer/configuration.ts";
import { readLab, readProcedure } from "../tools/lab-files.ts";

const LAB = "lab/actuator";
const procedure = (name: string) => readProcedure(`${LAB}/procedures/${name}.md`);

test("every procedure fills in its experiment", () => {
  const names = readdirSync(`${LAB}/procedures`);
  expect(names.sort()).toEqual(["half-path-simulated.md", "involute-prototype.md", "involute-simulated.md"]);
  for (const name of names) expect(fillIn(readProcedure(`${LAB}/procedures/${name}`)).passes).toBeGreaterThanOrEqual(1);
});

test("each planned comparison changes one thing", () => {
  const changed = (a: string, b: string) => differences(procedure(a), procedure(b)).map((d) => d.what);
  expect(changed("involute-simulated", "half-path-simulated")).toEqual(["reducer"]);
  expect(changed("involute-simulated", "involute-prototype")).toEqual(["control"]);
});

test("every reducer can be built, and every link leads to a file", () => {
  for (const name of readdirSync(`${LAB}/parts/reducer`)) gearPair(readLab(`${LAB}/parts/reducer/${name}`));
  const files = readdirSync("lab", { recursive: true, encoding: "utf8" }).filter((name) => name.endsWith(".md")).map((name) => join("lab", name));
  expect(files.length).toBeGreaterThan(10);
  for (const file of files) {
    for (const [, link] of readFileSync(file, "utf8").matchAll(/\]\(([^)#]+)[^)]*\)/g)) {
      expect(existsSync(join(dirname(file), link)), `${file} links to ${link}`).toBe(true);
    }
  }
});
