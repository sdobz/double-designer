// A machine that exists only as numbers: motor, drive, reducer and the weight on the test stand. See docs/friction.md.
import type { Reading } from "../lab/channels.ts";
import type { ControlDriver, ControlSettings } from "../lab/driver.ts";
import { groupField, numberField, type Fields } from "../lab/markdown.ts";
import { gearPair } from "./configuration.ts";
import { toothFriction } from "./tooth-friction.ts";

const STEP_S = 0.0005;
const HANGING_DEG = -90;
const ROOM_C = 22; // nothing heats up yet

// The arguments are frontmatter, apart from the clamp's distance from the joint.
export function simulatedActuator(files: { machine: Fields; configuration: Fields; assumptions: Fields; fixture: Fields }, pivotIn: number): ControlDriver {
  const motor = groupField(files.machine, "motor");
  const torqueConstant = numberField(motor, "torqueConstantNmPerA");
  const resistance = numberField(motor, "phaseResistanceOhm");
  const inertia = numberField(motor, "inertiaKgM2");
  const supplyV = numberField(files.machine, "supplyVoltageV");
  const otherDrag = numberField(files.assumptions, "otherDragNm");
  const weightNm = numberField(files.fixture, "weightLb") * 4.44822 * (pivotIn - numberField(files.fixture, "balanceIn")) * 0.0254;
  const gears = gearPair(files.configuration);
  const ratio = gears.ringTeeth / (gears.ringTeeth - gears.teeth); // the cup is fixed, and the ring turns

  // Friction for ten loads up to the weight's, and straight lines between them.
  const friction = toothFriction(gears, files.assumptions);
  const LOADS = 10;
  const losses = Array.from({ length: LOADS + 1 }, (_, i) => friction((i * Math.abs(weightNm)) / LOADS).lossNm);
  const dragAt = (loadNm: number) => {
    const at = weightNm === 0 ? 0 : Math.min((Math.abs(loadNm) / Math.abs(weightNm)) * LOADS, LOADS - 1e-9);
    const i = Math.floor(at);
    return otherDrag + losses[i] + (losses[i + 1] - losses[i]) * (at - i);
  };

  let settings: ControlSettings | null = null;
  let motorRad = ((HANGING_DEG * Math.PI) / 180) * ratio;
  let speed = 0; // of the motor, in rad/s
  let integralNm = 0;
  let currentA = 0;

  const read = (): Reading => {
    const supplyA = (currentA * torqueConstant * speed + 1.5 * resistance * currentA ** 2) / supplyV;
    return {
      motorPositionRev: motorRad / (2 * Math.PI),
      actuatorPositionDeg: ((motorRad / ratio) * 180) / Math.PI,
      motorCurrentA: currentA,
      supplyCurrentA: supplyA,
      supplyVoltageV: supplyV,
      motorTemperatureC: ROOM_C,
      driveTemperatureC: ROOM_C,
    };
  };

  return {
    async start(given) {
      settings = given;
      integralNm = 0;
      return read();
    },
    async step(velocityDegPerS, seconds) {
      if (settings === null) throw new Error("the drive is not started");
      const limitNm = settings.currentLimitA * torqueConstant;
      const clamp = (nm: number) => Math.min(Math.max(nm, -limitNm), limitNm);
      for (let i = 0; i < Math.round(seconds / STEP_S); i++) {
        const errorRevS = velocityDegPerS / 360 - speed / ratio / (2 * Math.PI);
        integralNm = clamp(integralNm + settings.velocityIntegratorGainNmPerRev * errorRevS * STEP_S);
        const torque = clamp(settings.velocityGainNmPerRevS * errorRevS + integralNm);
        currentA = torque / torqueConstant;
        const loadNm = weightNm * Math.cos(motorRad / ratio);
        const push = torque - loadNm / ratio;
        const drag = dragAt(loadNm);
        // Friction opposes motion. At rest it holds against anything smaller than itself, and it never reverses the motion.
        const direction = speed !== 0 ? Math.sign(speed) : Math.sign(push);
        if (speed === 0 && Math.abs(push) <= drag) continue;
        const next = speed + ((push - direction * drag) / inertia) * STEP_S;
        speed = next * direction < 0 ? 0 : next;
        motorRad += speed * STEP_S;
      }
      return read();
    },
    async stop() {
      settings = null;
      speed = 0;
      currentA = 0;
    },
  };
}
