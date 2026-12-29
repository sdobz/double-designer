import { describe, expect, it } from "vitest";
import { lower } from "../../../sdf/shape.ts";
import { toJs } from "../../../sdf/to-js.ts";
import { involuteTooth } from "./tooth.ts";

describe("the involute tooth", () => {
  it("measures the involute flank by its signed distance", () => {
    const rb = 10;
    const h = 0.7;
    const f = toJs(lower(involuteTooth(rb, h))).bind({});
    for (const u of [0.1, 0.2, 0.3, 0.4, 0.5]) {
      for (const d of [-0.1, 0, 0.1]) {
        const phi = h - u;
        const s = rb * u + d;
        const x = rb * Math.cos(phi) - s * Math.sin(phi);
        const y = rb * Math.sin(phi) + s * Math.cos(phi);
        expect(f(x, y)).toBeCloseTo(d, 9);
        expect(f(x, -y)).toBeCloseTo(d, 9);
      }
    }
  });
});
