import { describe, expect, it } from "vitest";
import { penetrationMm } from "./penetration.ts";

// Circles written as plain functions, so the test only exercises the measurement.
const disc = (cx: number, r: number) => (x: number, y: number) => Math.hypot(x - cx, y) - r;
const WIDE = { x0: -6, x1: 18, y0: -6, y1: 6 };

describe("penetrationMm", () => {
  it("finds the depth where two circles overlap", () => {
    // radius 5 about (0, 0) and (8, 0): the inner outline of each lies 2 mm inside the other.
    expect(penetrationMm(disc(0, 5), disc(8, 5), WIDE, 0.05)).toBeCloseTo(2, 3);
  });

  it("returns the negative clearance where two circles are apart", () => {
    // radius 5 about (0, 0) and (12, 0): the nearest outlines are 2 mm apart.
    expect(penetrationMm(disc(0, 5), disc(12, 5), WIDE, 0.05)).toBeCloseTo(-2, 3);
  });

  it("is -Infinity when the box holds no outline", () => {
    expect(penetrationMm(disc(0, 5), disc(8, 5), { x0: 20, x1: 21, y0: 0, y1: 1 }, 0.05)).toBe(-Infinity);
  });
});
