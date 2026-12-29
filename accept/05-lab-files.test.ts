import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { expect, test } from "vitest";
import { differences } from "../src/lab/differences.ts";
import { actuator } from "../src/assemblies/actuator/assembly.ts";
import { fillIn } from "../src/lab/procedure.ts";
import { gearPair } from "../src/assemblies/actuator/reducer/configuration.ts";
import { readLab, readProcedure } from "../tools/lab-files.ts";

const LAB = "lab/actuator";
const procedure = (name: string) => readProcedure(`${LAB}/procedures/${name}.md`);

test("every procedure fills in its experiment", () => {
  const names = readdirSync(`${LAB}/procedures`);
  expect(names.sort()).toEqual(["half-path-simulated.md", "involute-prototype.md", "involute-simulated.md"]);
  for (const name of names) expect(fillIn(actuator, readProcedure(`${LAB}/procedures/${name}`)).steps.length).toBeGreaterThan(0);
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
