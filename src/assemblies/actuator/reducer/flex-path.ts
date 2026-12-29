// The flexspline's pitch curve: an ellipse with teeth at equal arc lengths. The maths is in docs/mechanism.md.
import { valueRef, type Shape, type Value } from "../../../sdf/shape.ts";

interface EllipsePath { // an ellipse, with the series that turn arc length into angle
  readonly semiMajorMm: Value;
  readonly semiMinorMm: Value;
  readonly toArc: Value;
  readonly toAngle: readonly [Value, Value, Value];
}

// Copies of a child whose origin sits on the curve and whose +x points outward along the normal.
export function alongEllipse(child: Shape, path: EllipsePath, count: Value, phase: Value): Shape {
  return {
    lower(p, g) {
      const a = valueRef(path.semiMajorMm, g);
      const b = valueRef(path.semiMinorMm, g);
      const guess = g.atan2(g.mul(p.y, a), g.mul(p.x, b));
      const pitch = g.div(g.constant(2 * Math.PI), valueRef(count, g));
      const index = g.floor(g.add(
        g.div(g.add(guess, g.mul(valueRef(path.toArc, g), g.sin(g.mul(g.constant(2), guess)))), pitch),
        g.add(valueRef(phase, g), g.constant(0.5)),
      ));
      const arc = g.mul(g.sub(index, valueRef(phase, g)), pitch);
      const t = path.toAngle.reduce<number>(
        (sum, c, i) => g.add(sum, g.mul(valueRef(c, g), g.sin(g.mul(g.constant(2 * (i + 1)), arc)))),
        arc,
      );
      const bcos = g.mul(b, g.cos(t)); // normal x, over len
      const asin = g.mul(a, g.sin(t)); // normal y, over len
      const len = g.sqrt(g.add(g.mul(bcos, bcos), g.mul(asin, asin)));
      const nx = g.div(bcos, len);
      const ny = g.div(asin, len);
      const dx = g.sub(p.x, g.mul(a, g.cos(t))); // point on the curve: (a cos t, b sin t)
      const dy = g.sub(p.y, g.mul(b, g.sin(t)));
      return child.lower({
        x: g.add(g.mul(dx, nx), g.mul(dy, ny)),
        y: g.sub(g.mul(dy, nx), g.mul(dx, ny)),
      }, g);
    },
  };
}

export interface ArcSeries {
  readonly toArc: number;
  readonly toAngle: readonly [number, number, number];
}

const STEPS = 256;

function mean(f: (t: number) => number): number {
  let sum = 0;
  for (let i = 0; i < STEPS; i++) sum += f((2 * Math.PI * i) / STEPS);
  return sum / STEPS;
}

function speed(semiMajorMm: number, semiMinorMm: number): (t: number) => number {
  const { A, B } = { A: semiMajorMm, B: semiMinorMm };
  return (t: number) => Math.hypot(A * Math.sin(t), B * Math.cos(t));
}

export function solveSemiMinorMm(semiMajorMm: number, perimeterMm: number): number {
  let lo = 0;
  let hi = perimeterMm / (2 * Math.PI);
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2;
    const midPerimeter = 2 * Math.PI * mean(speed(semiMajorMm, mid));
    if (midPerimeter < perimeterMm) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

export function arcSeries(semiMajorMm: number, semiMinorMm: number): ArcSeries {
  const v = speed(semiMajorMm, semiMinorMm);
  const meanSpeed = mean(v);
  const forward: number[] = [0];
  for (let j = 1; j <= 6; j++) {
    forward.push(mean((t) => v(t) * Math.cos(2 * j * t)) / (j * meanSpeed));
  }
  const arcOf = (t: number): number =>
    t + forward.reduce((sum, c, j) => (j === 0 ? sum : sum + c * Math.sin(2 * j * t)), 0);
  const toAngle: [number, number, number] = [0, 0, 0];
  for (let j = 1; j <= 3; j++) {
    toAngle[j - 1] = mean((t) => Math.cos(2 * j * arcOf(t))) / j;
  }
  return { toArc: forward[1], toAngle };
}
