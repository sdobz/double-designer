import { describe, expect, it } from "vitest";
import { frontmatter, type Fields } from "../lab/markdown.ts";
import { fillIn } from "./procedure.ts";

const EXPERIMENT = `---
parameters: [sweepDeg, speedDegPerS, passes, sampleS]
needs: [motorCurrentA]
before:
  - { phase: approaching, velocity: speedDegPerS, until: -sweepDeg }
repeat:
  - { phase: raising, velocity: speedDegPerS, until: sweepDeg }
after:
  - { phase: returning, velocity: -speedDegPerS, until: -85 }
---
Why.
`;
const values = { sweepDeg: 45, speedDegPerS: 10, passes: 2, sampleS: 0.1 };
const drive = { velocityGainNmPerRevS: 1.5, velocityIntegratorGainNmPerRev: 3, currentLimitA: 7, motorTemperatureLimitC: 55 };
const experiment = frontmatter(EXPERIMENT);
const fill = (values: Fields, fields = experiment) =>
  fillIn({ experiment: { name: "test", fields }, parts: { drive: { name: "test", fields: drive } }, values });

describe("frontmatter", () => {
  it("rejects a file without it", () => {
    expect(() => frontmatter("# Title\n")).toThrow("the file must start with frontmatter between two --- lines");
    expect(() => frontmatter("---\njust text\n---\n")).toThrow("the frontmatter must be a list of names and values");
  });
});

describe("fillIn", () => {
  it("puts the values where the experiment names them, with their sign", () => {
    const procedure = fill(values);
    expect(procedure.before).toEqual([{ phase: "approaching", velocityDegPerS: 10, untilDeg: -45 }]);
    expect(procedure.after).toEqual([{ phase: "returning", velocityDegPerS: -10, untilDeg: -85 }]);
    expect(procedure.passes).toBe(2);
    expect(procedure.control).toEqual(drive);
  });

  it("rejects missing, unknown and impossible values", () => {
    const { sweepDeg: _, ...missing } = values;
    expect(() => fill(missing)).toThrow("sweepDeg must be a number");
    expect(() => fill({ ...values, colour: 1 })).toThrow("colour is not a parameter of the experiment");
    expect(() => fill({ ...values, passes: 1.5 })).toThrow("passes must be a whole number of at least 1");
    expect(() => fill(values, { ...experiment, needs: ["smell"] })).toThrow("no assembly has a channel smell");
  });
});
