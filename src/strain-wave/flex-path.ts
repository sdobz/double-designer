// ellipse.ts: pure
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
