import { describe, expect, it } from "vitest";
import { gearPair } from "./configuration.ts";
import { contactTable } from "./tooth-contact.ts";
import { toothFriction } from "./tooth-friction.ts";
import { toothOverlap } from "./tooth-overlap.ts";
import { parseDesign } from "./design.ts";

const gear = { moduleMm: 1, pressureAngleDeg: 20 };
const involute = {
  design: "involute",
  flexspline: { ...gear, teeth: 72, tipDiameterMm: 74, rootDiameterMm: 69.5, pitchToInnerWallMm: 2.675 },
  circularSpline: { ...gear, teeth: 74, tipDiameterMm: 72.8, rootDiameterMm: 76.5, outsideDiameterMm: 80 },
};
const halfPath = {
  design: "half-path", teeth: 72, displacement: 1, contactEndDeg: 45, engagement: 1.2, clearanceMm: 0.15, wallMm: 1.925, wheelTipMm: 0.4,
};
const assumptions = { frictionCoefficient: 0.15, toothStiffnessNPerMm: 750, otherDragNm: 0.2 };

describe("contactTable", () => {
  it("agrees with the overlap measured for baseline.md", () => {
    const contact = contactTable(gearPair(involute));
    const overlap = toothOverlap(parseDesign({ version: 1, ...involute }));
    for (const deg of [5, 57, 60, 90]) {
      expect(Math.abs(contact(deg, 0).depthMm - overlap((deg * Math.PI) / 180))).toBeLessThan(0.005);
    }
  });

  it("repeats every half turn and mirrors about the major axis", () => {
    const contact = contactTable(gearPair(halfPath));
    expect(contact(200, 0.05).depthMm).toBeCloseTo(contact(20, 0.05).depthMm, 9);
    expect(contact(-20, 0.05).depthMm).toBeCloseTo(contact(20, -0.05).depthMm, 9);
  });
});

describe("toothFriction", () => {
  it("drags without a load only where teeth overlap", () => {
    expect(toothFriction(gearPair(involute), assumptions)(0).lossNm).toBeGreaterThan(0.02);
    expect(toothFriction(gearPair(halfPath), assumptions)(0).lossNm).toBe(0);
  });

  it("grows with the load, and in proportion to the friction coefficient", () => {
    const friction = toothFriction(gearPair(halfPath), assumptions);
    const doubled = toothFriction(gearPair(halfPath), { ...assumptions, frictionCoefficient: 0.3 });
    const losses = [2, 5, 10].map((load) => friction(load).lossNm);
    expect(losses[0]).toBeGreaterThan(0);
    expect(losses[1]).toBeGreaterThan(losses[0]);
    expect(losses[2]).toBeGreaterThan(losses[1]);
    expect(doubled(5).lossNm).toBeCloseTo(2 * losses[1], 9);
    expect(friction(10).teethTouching).toBeGreaterThan(5);
  });

  it("says so when the teeth can't carry the load", () => {
    expect(() => toothFriction(gearPair(halfPath), { ...assumptions, toothStiffnessNPerMm: 1 })(10)).toThrow("the teeth can't carry 10 N·m");
  });
});

describe("gearPair", () => {
  it("rejects an unknown design", () => {
    expect(() => gearPair({ design: "worm" })).toThrow("unknown design: worm");
  });
});
