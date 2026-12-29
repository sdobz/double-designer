import { describe, expect, it } from "vitest";
import { compare, differences } from "./compare.ts";
import type { Inputs } from "./inputs.ts";
import type { Fields } from "./markdown.ts";
import { summarize } from "./friction-loss.ts";

describe("compare", () => {
  it("says which is lower only when the passes agree well enough", () => {
    const low = summarize([0.20, 0.21, 0.19]);
    const high = summarize([0.30, 0.31, 0.29]);
    expect(compare(low, high)).toMatchObject({ lower: "A" });
    expect(compare(high, low)).toMatchObject({ lower: "B" });
    expect(compare(low, high).differenceNm).toBeCloseTo(0.1, 9);
    expect(compare(low, high).uncertaintyNm).toBeCloseTo(2 * Math.sqrt((0.01 ** 2 / 3) * 2), 9);
    expect(compare(summarize([0.1, 0.3, 0.2]), summarize([0.2, 0.4, 0.3]))).toMatchObject({ lower: "neither" });
  });

  it("finds no difference between equal simulations", () => {
    expect(compare(summarize([0.2, 0.2]), summarize([0.2, 0.2]))).toMatchObject({ lower: "neither" });
  });
});

describe("differences", () => {
  const named = (name: string, fields: Fields = {}) => ({ name, fields });
  const a: Inputs = {
    experiment: named("lift"), parts: { motor: named("m"), reducer: named("involute", { teeth: 72, wall: 1 }) },
    control: named("guess", { friction: 0.15 }), values: { pivotIn: 10, passes: 3 },
  };

  it("finds none between trials of the same inputs", () => {
    expect(differences(a, structuredClone(a))).toEqual([]);
  });

  it("counts another configuration as one difference, and each value of the procedure as its own", () => {
    const b = { ...a, parts: { ...a.parts, reducer: named("half-path", { teeth: 60, wall: 2 }) }, values: { pivotIn: 4, passes: 1 } };
    expect(differences(a, b)).toEqual([
      { what: "reducer", a: "involute", b: "half-path" },
      { what: "pivotIn", a: "10", b: "4" },
      { what: "passes", a: "3", b: "1" },
    ]);
  });

  it("notices a configuration that was edited but kept its name", () => {
    expect(differences(a, { ...a, control: named("guess", { friction: 0.3 }) }))
      .toEqual([{ what: "control", a: "guess with friction 0.15", b: "guess with friction 0.3" }]);
  });
});
