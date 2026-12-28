import { describe, expect, it } from "vitest";
import { arcSeries, solveSemiMinorMm } from "./flex-path.ts";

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
