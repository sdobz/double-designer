// The torque that sliding teeth cost the motor, against the torque on the output. See docs/friction.md.
import { numberField, type Fields } from "../../../lab/markdown.ts";
import type { GearPair } from "./configuration.ts";
import { contactTable, MAX_TURN_MM } from "./tooth-contact.ts";

export interface ToothFriction {
  readonly lossNm: number; // at the motor
  readonly turnMm: number; // how far the load turns the ring, at its pitch radius
  readonly teethTouching: number;
}

const PHASES = 5; // of the wave generator, spread over the angle between two teeth

export function toothFriction(gears: GearPair, simulation: Fields): (loadNm: number) => ToothFriction {
  const contact = contactTable(gears);
  const stiffness = numberField(simulation, "toothStiffnessNPerMm");
  const coefficient = numberField(simulation, "frictionCoefficient");
  const pitchDeg = 360 / gears.teeth;
  const allTeeth = Array.from({ length: gears.teeth }, (_, n) => n * pitchDeg);

  const atPhase = (phaseDeg: number, loadNm: number): ToothFriction => {
    const touching = (turnMm: number) => allTeeth.map((deg) => contact(deg + phaseDeg, turnMm)).filter((c) => c.depthMm > 0);
    const energy = (turnMm: number) => touching(turnMm).reduce((sum, c) => sum + (stiffness * c.depthMm ** 2) / 2, 0);
    // What the teeth push back with is how fast their energy grows as the ring turns.
    const h = 1e-3;
    const torqueNm = (turnMm: number) => (((energy(turnMm + h) - energy(turnMm - h)) / (2 * h)) * gears.ringPitchMm) / 1000;
    let lo = -MAX_TURN_MM + h;
    let hi = MAX_TURN_MM - h;
    if (torqueNm(hi) < loadNm) throw new Error(`the teeth can't carry ${loadNm} N·m within ${MAX_TURN_MM} mm`);
    for (let i = 0; i < 40; i++) {
      const middle = (lo + hi) / 2;
      if (torqueNm(middle) < loadNm) lo = middle;
      else hi = middle;
    }
    const turnMm = (lo + hi) / 2;
    const contacts = touching(turnMm);
    const lossNmm = contacts.reduce((sum, c) => sum + coefficient * stiffness * c.depthMm * c.slideMmPerRad, 0);
    return { lossNm: lossNmm / 1000, turnMm, teethTouching: contacts.length };
  };

  return (loadNm) => {
    const phases = Array.from({ length: PHASES }, (_, i) => atPhase((i * pitchDeg) / PHASES, loadNm));
    const mean = (pick: (f: ToothFriction) => number) => phases.reduce((sum, f) => sum + pick(f), 0) / PHASES;
    return { lossNm: mean((f) => f.lossNm), turnMm: mean((f) => f.turnMm), teethTouching: mean((f) => f.teethTouching) };
  };
}
