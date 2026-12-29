import { describe, expect, it } from "vitest";
import { parseInvolute } from "./involute.ts";

const VALID = {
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

function withFlexspline(flexspline: Record<string, unknown>): unknown {
  return { ...VALID, flexspline };
}

describe("parseInvolute", () => {
  it("parses a valid configuration", () => {
    expect(parseInvolute(VALID)).toEqual({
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
    });
  });

  it("drops unknown fields", () => {
    expect(parseInvolute({ ...VALID, source: "baseline", flexspline: { ...VALID.flexspline, note: "test" } })).toEqual(
      parseInvolute(VALID),
    );
  });

  it("rejects a file that is not an object", () => {
    expect(() => parseInvolute("gears")).toThrowError("the configuration must be an object");
    expect(() => parseInvolute(null)).toThrowError("the configuration must be an object");
  });

  it("rejects a gear that is not an object", () => {
    expect(() => parseInvolute({ ...VALID, flexspline: 72 })).toThrowError("flexspline must be an object");
    expect(() => parseInvolute({ ...VALID, circularSpline: null })).toThrowError("circularSpline must be an object");
  });

  it("rejects a field that is not a finite number above 0", () => {
    for (const value of [0, -1, NaN, "1"]) {
      expect(() => parseInvolute(withFlexspline({ ...VALID.flexspline, moduleMm: value }))).toThrowError(
        "flexspline.moduleMm must be a positive number",
      );
    }
    const missing = { ...VALID.flexspline } as Record<string, unknown>;
    delete missing.moduleMm;
    expect(() => parseInvolute(withFlexspline(missing))).toThrowError("flexspline.moduleMm must be a positive number");
  });

  it("rejects teeth that are not a whole number of at least 3", () => {
    expect(() => parseInvolute(withFlexspline({ ...VALID.flexspline, teeth: 2.5 }))).toThrowError(
      "flexspline.teeth must be a whole number of at least 3",
    );
    expect(() =>
      parseInvolute({ ...VALID, circularSpline: { ...VALID.circularSpline, teeth: 2 } }),
    ).toThrowError("circularSpline.teeth must be a whole number of at least 3");
  });

  it("rejects a flexspline whose tip is not larger than its root", () => {
    expect(() =>
      parseInvolute(withFlexspline({ ...VALID.flexspline, tipDiameterMm: 69.5 })),
    ).toThrowError("flexspline.tipDiameterMm must be larger than rootDiameterMm");
  });

  it("rejects a circular spline whose root is not larger than its tip", () => {
    expect(() =>
      parseInvolute({ ...VALID, circularSpline: { ...VALID.circularSpline, rootDiameterMm: 72.8 } }),
    ).toThrowError("circularSpline.rootDiameterMm must be larger than tipDiameterMm");
  });

  it("rejects a circular spline whose outside is not larger than its root", () => {
    expect(() =>
      parseInvolute({ ...VALID, circularSpline: { ...VALID.circularSpline, outsideDiameterMm: 76.5 } }),
    ).toThrowError("circularSpline.outsideDiameterMm must be larger than rootDiameterMm");
  });

  it("rejects teeth that start inside the base circle", () => {
    // base circle: 72 * 1 * cos(20 deg) ≈ 67.66 > 60
    expect(() => parseInvolute(withFlexspline({ ...VALID.flexspline, rootDiameterMm: 60 }))).toThrowError(
      "flexspline: teeth must start outside the base circle",
    );
    // 74 * 1 * cos(20 deg) ≈ 69.54 > 69.4
    expect(() =>
      parseInvolute({ ...VALID, circularSpline: { ...VALID.circularSpline, tipDiameterMm: 69.4 } }),
    ).toThrowError("circularSpline: teeth must start outside the base circle");
  });

  it("rejects a pitch-to-inner-wall that is not larger than the depth of the teeth", () => {
    // depth of the teeth: (72 * 1 - 69.5) / 2 = 1.25
    expect(() => parseInvolute(withFlexspline({ ...VALID.flexspline, pitchToInnerWallMm: 1.25 }))).toThrowError(
      "flexspline.pitchToInnerWallMm must be larger than the depth of the teeth",
    );
    const missing = { ...VALID.flexspline } as Record<string, unknown>;
    delete missing.pitchToInnerWallMm;
    expect(() => parseInvolute(withFlexspline(missing))).toThrowError(
      "flexspline.pitchToInnerWallMm must be a positive number",
    );
  });

  it("rejects a circular spline pitch diameter outside 1 to 1.5 times the flexspline's", () => {
    // flexspline pitch diameter: 72 * 1 = 72
    expect(() =>
      parseInvolute({ ...VALID, circularSpline: { ...VALID.circularSpline, teeth: 72 } }),
    ).toThrowError("circularSpline pitch diameter must be between 1 and 1.5 times the flexspline's");
    expect(() =>
      parseInvolute({ ...VALID, circularSpline: { ...VALID.circularSpline, teeth: 71 } }),
    ).toThrowError("circularSpline pitch diameter must be between 1 and 1.5 times the flexspline's");
    // 108 * 1 = 108 = 1.5 * 72
    expect(() =>
      parseInvolute({
        ...VALID,
        circularSpline: { ...VALID.circularSpline, teeth: 108, tipDiameterMm: 107, rootDiameterMm: 110, outsideDiameterMm: 114 },
      }),
    ).toThrowError("circularSpline pitch diameter must be between 1 and 1.5 times the flexspline's");
  });
});
