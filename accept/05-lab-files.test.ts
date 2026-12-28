import { readFileSync, readdirSync } from "node:fs";
import { expect, test } from "vitest";
import { frontmatter } from "../src/lab/markdown.ts";
import { fillIn } from "../src/lab/procedure.ts";
import { follow, readLab } from "../tools/lab-files.ts";

test("every procedure fills in its experiment, and every link leads to a file", () => {
  const names = readdirSync("lab/procedures");
  expect(names.sort()).toEqual(["half-path-simulated.md", "involute-prototype.md", "involute-simulated.md"]);
  for (const name of names) {
    const procedure = readLab(`lab/procedures/${name}`);
    expect(fillIn(follow(procedure, "experiment").fields, procedure.fields).passes).toBeGreaterThanOrEqual(1);
    follow(procedure, "fixture");
    const subject = follow(procedure, "subject");
    expect(["prototype", "simulation"]).toContain(subject.fields.kind);
    follow(subject, "machine");
    follow(subject, "configuration");
    if (subject.fields.kind === "simulation") follow(subject, "assumptions");
  }
});

test("the procedures differ only in their subject", () => {
  const values = readdirSync("lab/procedures").map((name) => {
    const { subject: _, ...rest } = readLab(`lab/procedures/${name}`).fields;
    return rest;
  });
  for (const other of values) expect(other).toEqual(values[0]);
});

test("both simulations share their assumptions", () => {
  const [a, b] = ["involute", "half-path-swap"].map((name) => readLab(`lab/simulations/${name}.md`).fields.assumptions);
  expect(a).toBe(b);
});

test("the involute configuration is the baseline design", () => {
  const { design, ...values } = frontmatter(readFileSync("lab/configurations/involute-printed.md", "utf8"));
  expect(design).toBe("involute");
  const { version: _, ...baseline } = JSON.parse(readFileSync("designs/baseline.json", "utf8")) as Record<string, unknown>;
  expect(values).toEqual(baseline);
});
