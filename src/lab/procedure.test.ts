import { describe, expect, it } from "vitest";
import { kettle, kettleInputs, kettleValues as values } from "./kettle.ts";
import { frontmatter, type Fields } from "./markdown.ts";
import { fillIn } from "./procedure.ts";

const fill = (values: Fields, change?: Fields) => fillIn(kettle, kettleInputs(values, change));

describe("frontmatter", () => {
  it("rejects a file without it", () => {
    expect(() => frontmatter("# Title\n")).toThrow("the file must start with frontmatter between two --- lines");
    expect(() => frontmatter("---\njust text\n---\n")).toThrow("the frontmatter must be a list of names and values");
  });
});

describe("fillIn", () => {
  it("writes out the steps in order, with the values where the experiment names them", () => {
    const { steps, sampleS } = fill(values);
    expect(sampleS).toBe(0.5);
    expect(steps.map(({ phase, pass, step }) => [phase, pass, step.command.powerW])).toEqual([
      ["warming", 0, 10], ["heating", 1, 10], ["cooling", 1, -10], ["heating", 2, 10], ["cooling", 2, -10], ["resting", 0, -10],
    ]);
    expect(steps[1].step.done({ waterC: 59 })).toBe(false);
    expect(steps[1].step.done({ waterC: 60 })).toBe(true);
  });

  it("rejects missing, unknown and impossible values", () => {
    const { hotC: _, ...missing } = values;
    expect(() => fill(missing)).toThrow("hotC must be a number");
    expect(() => fill({ ...values, colour: 1 })).toThrow("colour is not a parameter of the experiment");
    expect(() => fill({ ...values, passes: 1.5 })).toThrow("passes must be a whole number of at least 1");
    expect(() => fill({ ...values, sampleS: 0 })).toThrow("sampleS must be above 0");
    expect(() => fill(values, { needs: ["smell"] })).toThrow("the assembly has no channel smell");
    expect(() => fill(values, { after: [{ phase: "resting", power: 1 }] })).toThrow("after[0].until must be a number or the name of a parameter");
  });
});
