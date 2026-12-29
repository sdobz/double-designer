// Study: how much torque does the assembly lose to friction? Needs raising and lowering over the same angles.
import type { Sample } from "./trial.ts";

export interface FrictionLoss {
  readonly passesNm: readonly number[]; // at the motor, one per pass
  readonly meanNm: number;
  readonly spreadNm: number; // the standard deviation of the passes
  readonly weightNm: number; // what the weight itself needed, to check the calibration
}

const MARGIN_DEG = 5; // at each end, where the speed changes

// The average torque over an angle, whichever way it was passed.
function averageTorque(samples: readonly Sample[], fromDeg: number, toDeg: number, torqueConstantNmPerA: number): number {
  let area = 0;
  let width = 0;
  for (let i = 1; i < samples.length; i++) {
    const a = samples[i - 1];
    const b = samples[i];
    const middle = (a.actuatorPositionDeg + b.actuatorPositionDeg) / 2;
    if (middle < fromDeg || middle > toDeg) continue;
    const moved = b.actuatorPositionDeg - a.actuatorPositionDeg;
    area += ((a.motorCurrentA + b.motorCurrentA) / 2) * torqueConstantNmPerA * moved;
    width += moved;
  }
  return area / width;
}

export function frictionLoss(samples: readonly Sample[], torqueConstantNmPerA: number): FrictionLoss {
  const passes = [...new Set(samples.map((s) => s.pass))].filter((pass) => pass > 0);
  const results = passes.map((pass) => {
    const of = (phase: string) => samples.filter((s) => s.pass === pass && s.phase === phase);
    const raising = of("raising");
    const lowering = of("lowering");
    if (raising.length < 2 || lowering.length < 2) throw new Error(`pass ${pass} needs both raising and lowering`);
    const angles = [raising, lowering].map((list) => list.map((s) => s.actuatorPositionDeg));
    const from = Math.max(...angles.map((list) => Math.min(...list))) + MARGIN_DEG;
    const to = Math.min(...angles.map((list) => Math.max(...list))) - MARGIN_DEG;
    if (to <= from) throw new Error(`pass ${pass} is too short`);
    const up = averageTorque(raising, from, to, torqueConstantNmPerA);
    const down = averageTorque(lowering, from, to, torqueConstantNmPerA);
    return { loss: (up - down) / 2, weight: (up + down) / 2 };
  });
  if (results.length === 0) throw new Error("the trial has no passes");
  return { ...summarize(results.map((r) => r.loss)), weightNm: results.reduce((sum, r) => sum + r.weight, 0) / results.length };
}

// Several trials of the same thing, taken together.
export function summarize(passesNm: readonly number[]): Omit<FrictionLoss, "weightNm"> {
  const meanNm = passesNm.reduce((sum, x) => sum + x, 0) / passesNm.length;
  const squares = passesNm.reduce((sum, x) => sum + (x - meanNm) ** 2, 0);
  return { passesNm, meanNm, spreadNm: passesNm.length > 1 ? Math.sqrt(squares / (passesNm.length - 1)) : 0 };
}
