import { describe, expect, it } from "vitest";
import { lower } from "../../../sdf/shape.ts";
import { toJs } from "../../../sdf/to-js.ts";
import { halfPathFlexspline, halfPathRing, halfPathTooth, proposedTooth, waveAngleParams, type HalfPathDesign } from "./half-path.ts";
import { halfPathOverlap } from "./tooth-overlap.ts";

const rad = (deg: number) => (deg * Math.PI) / 180;
const every3Deg = Array.from({ length: 31 }, (_, i) => i * 3);
const variants: [string, Partial<HalfPathDesign>][] = [
  ["as proposed", {}],
  ["with 100 teeth", { teeth: 100 }],
  ["with a small displacement", { displacement: 0.6 }],
  ["with a full displacement", { displacement: 1 }],
  ["with contact to 60°", { contactEndDeg: 60 }],
];

describe("the half-path tooth", () => {
  for (const [name, change] of variants) {
    it(`touches without overlapping ${name}`, { timeout: 20_000 }, () => {
      const design = { ...proposedTooth, ...change, clearanceMm: 0 };
      const overlap = halfPathOverlap(design);
      expect(Math.max(...every3Deg.map((deg) => overlap(rad(deg))))).toBeLessThan(0.001);
      const { contactStartDeg } = halfPathTooth(design);
      for (const part of [0.1, 0.5, 0.9]) {
        const deg = contactStartDeg + part * (design.contactEndDeg - contactStartDeg);
        expect(Math.abs(overlap(rad(deg)))).toBeLessThan(0.001);
      }
    });
  }

  it("keeps the clearance it is given where it would touch", () => {
    const overlap = halfPathOverlap({ ...proposedTooth, clearanceMm: 0.05 });
    expect(overlap(rad(35))).toBeCloseTo(-0.05, 3);
  });

  it("works out the numbers of docs/flex-spline-geometry.md", () => {
    const tooth = halfPathTooth(proposedTooth);
    expect(tooth.moduleMm).toBe(1);
    expect(tooth.displacementMm).toBe(0.75);
    expect(tooth.bendingStrain).toBeCloseTo(0.000745, 6);
    // The simple formula gives 23.8° at 20.7°. The tilt adds a little.
    expect(Math.abs(tooth.smallestFlankDeg - 23.8)).toBeLessThan(2.5);
    expect(Math.abs(tooth.contactStartDeg - 20.7)).toBeLessThan(3);
  });

  it("has no hollow in the flexspline tighter than the wheel's tip", () => {
    const wheelTipMm = 0.3;
    const { params, toothMm, largestWheelTipMm } = halfPathTooth({ ...proposedTooth, wheelTipMm });
    expect(largestWheelTipMm).toBeGreaterThan(wheelTipMm);
    const field = toJs(lower(halfPathFlexspline())).bind({ ...params, ...waveAngleParams(72, 0) });
    // Half a pitch along the curve is the middle of a gap. Roll the wheel's round tip along the gap: wherever its centre is
    // just clear, it touches metal. A corner tighter than the tip would leave points of the outline it can't reach.
    const A = params["flex.semiMajorMm"];
    const reach = (x: number, y: number) => { // is this outline point touched by a tip that cuts no metal?
      for (let i = 0; i < 720; i++) {
        const cx = x + wheelTipMm * Math.cos((i * Math.PI) / 360);
        const cy = y + wheelTipMm * Math.sin((i * Math.PI) / 360);
        let clear = true;
        for (let j = 0; j < 72 && clear; j++) {
          const r = wheelTipMm - 0.002;
          clear = field(cx + r * Math.cos((j * Math.PI) / 36), cy + r * Math.sin((j * Math.PI) / 36)) > 0;
        }
        if (clear) return true;
      }
      return false;
    };
    let checked = 0;
    for (let y = 0.8; y <= 1.55; y += 0.05) { // from the flank of tooth 0 to the middle of the gap
      let lo = A + toothMm - 1.5; // inside metal
      let hi = A + toothMm + 1;
      if (field(lo, y) >= 0 || field(hi, y) <= 0) continue;
      for (let k = 0; k < 40; k++) {
        const mid = (lo + hi) / 2;
        if (field(mid, y) < 0) lo = mid;
        else hi = mid;
      }
      expect(reach(hi, y), `at y = ${y.toFixed(2)}`).toBe(true);
      checked++;
    }
    expect(checked).toBeGreaterThan(10);
  });

  it("is a closed ring and cup: solid at the rim and wall, open inside and between", () => {
    const { params } = halfPathTooth(proposedTooth);
    const at = { ...params, ...waveAngleParams(72, 0) };
    const flex = toJs(lower(halfPathFlexspline())).bind(at);
    const ring = toJs(lower(halfPathRing())).bind(at);
    const wall = params["flex.semiMajorMm"];
    expect(flex(wall, 0)).toBeLessThan(0);
    expect(flex(0, 0)).toBeGreaterThan(0);
    const rim = params["ringTooth.outsideRadiusMm"] - 0.5;
    for (const deg of [0, 17, 90, 200]) expect(ring(rim * Math.cos(rad(deg)), rim * Math.sin(rad(deg)))).toBeLessThan(0);
    expect(ring(rim + 1, 0)).toBeGreaterThan(0);
    expect(ring(0, 0)).toBeGreaterThan(0);
  });
});
