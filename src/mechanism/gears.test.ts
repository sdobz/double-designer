import { describe, expect, it } from "vitest";
import type { Field } from "../sdf/backend.ts";
import { lower, type Node } from "../sdf/geometry.ts";
import { typescriptBackend } from "../sdf/typescript.ts";
import { parseDesign, type Design } from "./design.ts";
import { circularSpline, flexspline, gearParams } from "./gears.ts";

// The baseline's values as a design literal; the tests never read designs/.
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

function bind(node: Node, design: unknown): Field {
  return typescriptBackend.compile(lower(node)).bind(gearParams(parseDesign(design)));
}

const point = (radius: number, angle: number): [number, number] => [radius * Math.cos(angle), radius * Math.sin(angle)];

// Walk once around a circle, starting at a non-symmetrical offset, and count
// sign changes of the field; zero samples are ignored.
function signChanges(field: Field, radius: number, steps = 7200): number {
  const offset = 0.1; // rad; keeps samples off the exact zero angles
  let previous = 0;
  let changes = 0;
  for (let i = 0; i < steps; i++) {
    const angle = offset + (i * 2 * Math.PI) / steps;
    const [x, y] = point(radius, angle);
    const sign = Math.sign(field(x, y));
    if (sign !== 0 && previous !== 0 && sign !== previous) changes++;
    if (sign !== 0) previous = sign;
  }
  return changes;
}

describe("flexspline", () => {
  const field = bind(flexspline(), BASELINE);
  const teeth = baseline.flexspline.teeth; // 72
  const pitchRadius = (teeth * baseline.flexspline.moduleMm) / 2; // 36

  it("is 0 to 9 decimals at the flank on the pitch circle", () => {
    for (const angle of [Math.PI / (2 * teeth), -Math.PI / (2 * teeth)]) {
      const [x, y] = point(pitchRadius, angle);
      expect(field(x, y)).toBeCloseTo(0, 9);
    }
  });

  it("has the right sign just inside and outside the tip at angle 0", () => {
    const tip = baseline.flexspline.tipDiameterMm / 2; // 37
    expect(field(...point(tip - 0.001, 0))).toBeLessThan(0);
    expect(field(...point(tip + 0.001, 0))).toBeGreaterThan(0);
  });

  it("has the right sign just inside and outside the root between teeth", () => {
    const root = baseline.flexspline.rootDiameterMm / 2; // 34.75
    const [xIn, yIn] = point(root - 0.001, Math.PI / teeth);
    const [xOut, yOut] = point(root + 0.001, Math.PI / teeth);
    expect(field(xIn, yIn)).toBeLessThan(0);
    expect(field(xOut, yOut)).toBeGreaterThan(0);
  });

  it("changes sign 2 * teeth times around the pitch circle", () => {
    expect(signChanges(field, pitchRadius)).toBe(2 * teeth);
  });
});

describe("circularSpline", () => {
  const field = bind(circularSpline(), BASELINE);
  const teeth = baseline.circularSpline.teeth; // 74
  const pitchRadius = (teeth * baseline.circularSpline.moduleMm) / 2; // 37

  it("is 0 to 9 decimals at the flank on the pitch circle", () => {
    for (const angle of [Math.PI / (2 * teeth), -Math.PI / (2 * teeth)]) {
      const [x, y] = point(pitchRadius, angle);
      expect(field(x, y)).toBeCloseTo(0, 9);
    }
  });

  it("has the right sign just inside and outside the root at angle 0", () => {
    const root = baseline.circularSpline.rootDiameterMm / 2; // 38.25
    expect(field(...point(root - 0.001, 0))).toBeGreaterThan(0);
    expect(field(...point(root + 0.001, 0))).toBeLessThan(0);
  });

  it("has the right sign just inside and outside the tip between teeth", () => {
    const tip = baseline.circularSpline.tipDiameterMm / 2; // 36.4
    const [xIn, yIn] = point(tip - 0.001, Math.PI / teeth);
    const [xOut, yOut] = point(tip + 0.001, Math.PI / teeth);
    expect(field(xIn, yIn)).toBeGreaterThan(0);
    expect(field(xOut, yOut)).toBeLessThan(0);
  });

  it("changes sign 2 * teeth times around the pitch circle", () => {
    expect(signChanges(field, pitchRadius)).toBe(2 * teeth);
  });

  it("is outside (positive) beyond the outside circle and at the origin", () => {
    const [x, y] = point(41, 0.3);
    expect(field(x, y)).toBeGreaterThan(0);
    expect(field(0, 0)).toBeGreaterThan(0);
  });
});

describe("rebinding the same program to another tooth count", () => {
  it("changes the count of sign changes", () => {
    const flexProgram = typescriptBackend.compile(lower(flexspline()));
    const circProgram = typescriptBackend.compile(lower(circularSpline()));

    // Same diameters would not be coherent; scale the diameters with the new
    // tooth counts at the same module, keeping the 20 degree pressure angle.
    const other: RawDesign = {
      ...BASELINE,
      flexspline: { ...BASELINE.flexspline, teeth: 60, tipDiameterMm: 62, rootDiameterMm: 57 },
      circularSpline: {
        ...BASELINE.circularSpline,
        teeth: 62,
        tipDiameterMm: 60,
        rootDiameterMm: 64.5,
        outsideDiameterMm: 68,
      },
    };
    const flex = flexProgram.bind(gearParams(parseDesign(other)));
    const circ = circProgram.bind(gearParams(parseDesign(other)));
    const flexPitch = (60 * 1) / 2; // 30
    const circPitch = (62 * 1) / 2; // 31
    expect(signChanges(flex, flexPitch)).toBe(120);
    expect(signChanges(circ, circPitch)).toBe(124);
  });
});
