// The baseline's values as a design literal; the tests never read designs/.
import { describe, expect, it } from "vitest";
import type { Field } from "../sdf/backend.ts";
import { lower } from "../sdf/geometry.ts";
import { typescriptBackend } from "../sdf/typescript.ts";
import { parseDesign, type Design } from "./design.ts";
import { angleParams, flexParams, flexedFlexspline, toothPose } from "./flexed.ts";
import { gearParams } from "./gears.ts";

type RawGear = {
  teeth: number;
  moduleMm: number;
  pressureAngleDeg: number;
  tipDiameterMm: number;
  rootDiameterMm: number;
};
type RawDesign = {
  version: number;
  flexspline: RawGear & { pitchToInnerWallMm: number };
  circularSpline: RawGear & { outsideDiameterMm: number };
};
const BASELINE: RawDesign = {
  version: 1,
  flexspline: {
    teeth: 72,
    moduleMm: 1,
    pressureAngleDeg: 20,
    tipDiameterMm: 74,
    rootDiameterMm: 69.5,
    pitchToInnerWallMm: 2.675,
  },
  circularSpline: {
    teeth: 74,
    moduleMm: 1,
    pressureAngleDeg: 20,
    tipDiameterMm: 72.8,
    rootDiameterMm: 76.5,
    outsideDiameterMm: 80,
  },
};
const baseline: Design = parseDesign(BASELINE);
const params = (angleRad: number) => ({
  ...gearParams(baseline),
  ...flexParams(baseline),
  ...angleParams(baseline, angleRad),
});
const program = typescriptBackend.compile(lower(flexedFlexspline()));
const fieldAt = (angleRad: number): Field => program.bind(params(angleRad));

describe("the flexed flexspline", () => {
  it("matches the worked check at angle 1.0019", () => {
    const pose = toothPose(params(1.0019), 0);
    // docs/mechanism.md, worked by hand: (35.5055, -0.5419), pointing -0.0640
    expect(Math.abs(pose.xMm - 35.5055)).toBeLessThan(0.001);
    expect(Math.abs(pose.yMm + 0.5419)).toBeLessThan(0.001);
    expect(Math.abs(pose.normalRad + 0.064)).toBeLessThan(0.001);
  });
  it("keeps neighbouring teeth one pitch apart along the curve", () => {
    const a = toothPose(params(0.7), 0);
    const b = toothPose(params(0.7), 1);
    const chord = Math.hypot(a.xMm - b.xMm, a.yMm - b.yMm);
    // pitch = π * moduleMm = π
    expect(chord).toBeCloseTo(Math.PI, 2);
  });
  it("puts tooth 0 at (37, 0), pointing at 0, at angle 0", () => {
    const pose = toothPose(params(0), 0);
    expect(pose.xMm).toBeCloseTo(37, 9);
    expect(pose.yMm).toBeCloseTo(0, 9);
    expect(pose.normalRad).toBeCloseTo(0, 9);
  });
  it("is the same shape after a full turn, with tooth 2 where tooth 0 was", () => {
    const f0 = fieldAt(0);
    const f2 = fieldAt(2 * Math.PI);
    for (let i = 0; i < 200; i++) {
      const r = 29 + (i % 12) * 0.8;
      const angle = i * 2.399;
      const x = r * Math.cos(angle);
      const y = r * Math.sin(angle);
      expect(Math.abs(f0(x, y) - f2(x, y))).toBeLessThan(1e-6);
    }
    const p0 = toothPose(params(0), 0);
    const p2 = toothPose(params(2 * Math.PI), 2);
    expect(p2.xMm).toBeCloseTo(p0.xMm, 6);
    expect(p2.yMm).toBeCloseTo(p0.yMm, 6);
    // normalRad is not wrapped, so p2's is p0's plus 2π
    const delta = (p2.normalRad - p0.normalRad) % (2 * Math.PI);
    expect(Math.min(Math.abs(delta), Math.abs(delta - 2 * Math.PI))).toBeLessThan(1e-6);
  });
  it("has tooth 0's tip 1 mm beyond the pitch curve at several angles", () => {
    for (const angle of [0, 0.5, 1.2, 2, 2.9]) {
      const f = fieldAt(angle);
      const pose = toothPose(params(angle), 0);
      const nx = Math.cos(pose.normalRad);
      const ny = Math.sin(pose.normalRad);
      expect(f(pose.xMm + 0.999 * nx, pose.yMm + 0.999 * ny)).toBeLessThan(0);
      expect(f(pose.xMm + 1.001 * nx, pose.yMm + 1.001 * ny)).toBeGreaterThan(0);
    }
  });
});
