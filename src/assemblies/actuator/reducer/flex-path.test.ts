import { describe, expect, it } from "vitest";
import { lower } from "../../../sdf/shape.ts";
import { circle, translate } from "../../../sdf/shapes.ts";
import { toJs } from "../../../sdf/to-js.ts";
import { alongEllipse, arcSeries, solveSemiMinorMm } from "./flex-path.ts";

// Baseline figures from docs/mechanism.md: semi-major axis 37, perimeter 72π.
const A = 37;
const PERIMETER = 72 * Math.PI;

function speedAt(t: number, semiMinorMm: number): number {
  return Math.hypot(A * Math.sin(t), semiMinorMm * Math.cos(t));
}

describe("ellipse helpers", () => {
  it("solves the semi-minor axis whose numerically integrated perimeter matches", () => {
    const B = solveSemiMinorMm(A, PERIMETER);
    const steps = 4096;
    let sum = 0;
    for (let i = 0; i < steps; i++) sum += speedAt((2 * Math.PI * i) / steps, B);
    const perimeter = 2 * Math.PI * (sum / steps);
    expect(perimeter).toBeCloseTo(PERIMETER, 6);
  });

  it("gives a circle back for a circle's perimeter", () => {
    expect(solveSemiMinorMm(5, 10 * Math.PI)).toBeCloseTo(5, 9);
    const series = arcSeries(5, 5);
    expect(series.toArc).toBeCloseTo(0, 9);
    for (const value of series.toAngle) expect(value).toBeCloseTo(0, 9);
  });

  it("maps each arc back to an angle at the right arc length", () => {
    // docs: arc is arc length scaled so the whole curve is 2π
    const meanSpeed = PERIMETER / (2 * Math.PI);
    const B = solveSemiMinorMm(A, PERIMETER);
    const s = arcSeries(A, B);
    for (const arc of [Math.PI / 8, Math.PI / 4, Math.PI / 2, (3 * Math.PI) / 4]) {
      const t =
        arc +
        s.toAngle[0] * Math.sin(2 * arc) +
        s.toAngle[1] * Math.sin(4 * arc) +
        s.toAngle[2] * Math.sin(6 * arc);
      const steps = 4096;
      const h = t / steps;
      let sum = 0.5 * speedAt(0, B);
      for (let i = 1; i < steps; i++) sum += speedAt(i * h, B);
      sum += 0.5 * speedAt(t, B);
      const length = sum * h;
      expect(length).toBeCloseTo(arc * meanSpeed, 4);
    }
  });
});

describe("alongEllipse", () => {
  it("places alongEllipse copies at equal angles, shifted by half a pitch", () => {
    const path = { semiMajorMm: 10, semiMinorMm: 10, toArc: 0, toAngle: [0, 0, 0] as const };
    const f = toJs(lower(alongEllipse(circle(2), path, 8, 0))).bind({});
    for (let k = 0; k < 8; k++) {
      const a = (k * Math.PI) / 4;
      expect(f(10 * Math.cos(a), 10 * Math.sin(a))).toBeCloseTo(-2, 9);
    }
    expect(f(10 * Math.cos(Math.PI / 8), 10 * Math.sin(Math.PI / 8))).toBeGreaterThan(0);
    const half = toJs(lower(alongEllipse(circle(2), path, 8, 0.5))).bind({});
    expect(half(10 * Math.cos(Math.PI / 8), 10 * Math.sin(Math.PI / 8))).toBeCloseTo(-2, 9);
    expect(half(10, 0)).toBeGreaterThan(0);
  });

  it("points the alongEllipse child's +x outward and +y counterclockwise", () => {
    const path = { semiMajorMm: 10, semiMinorMm: 10, toArc: 0, toAngle: [0, 0, 0] as const };
    const outward = toJs(lower(alongEllipse(translate(circle(2), 4, 0), path, 1, 0))).bind({});
    expect(outward(14, 0)).toBeCloseTo(-2, 9);
    expect(outward(6, 0)).toBeGreaterThan(0);
    const sideways = toJs(lower(alongEllipse(translate(circle(2), 0, 4), path, 1, 0))).bind({});
    expect(sideways(10, 4)).toBeCloseTo(-2, 9);
    expect(sideways(10, -4)).toBeGreaterThan(0);
  });
});
