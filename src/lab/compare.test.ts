import { describe, expect, it } from "vitest";
import { compare, summarize } from "./compare.ts";

describe("compare", () => {
  it("says which is lower only when the passes agree well enough", () => {
    const low = summarize([0.20, 0.21, 0.19]);
    const high = summarize([0.30, 0.31, 0.29]);
    expect(compare(low, high, 1e-4)).toMatchObject({ lower: "A" });
    expect(compare(high, low, 1e-4)).toMatchObject({ lower: "B" });
    expect(compare(low, high, 1e-4).difference).toBeCloseTo(0.1, 9);
    expect(compare(low, high, 1e-4).uncertainty).toBeCloseTo(2 * Math.sqrt((0.01 ** 2 / 3) * 2), 9);
    expect(compare(summarize([0.1, 0.3, 0.2]), summarize([0.2, 0.4, 0.3]), 1e-4)).toMatchObject({ lower: "neither" });
  });

  it("finds no difference between equal simulations, or within rounding", () => {
    expect(compare(summarize([0.2, 0.2]), summarize([0.2, 0.2]), 1e-4)).toMatchObject({ lower: "neither" });
    expect(compare(summarize([0.2, 0.2]), summarize([0.20005, 0.20005]), 1e-4)).toMatchObject({ lower: "neither" });
  });
});
