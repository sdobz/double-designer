// The actuator as numbers only: motor, drive, reducer and the weight on the test stand. See docs/friction.md.
import type { Control } from "../../lab/control.ts";
import type { Inputs } from "../../lab/inputs.ts";
import { numberField } from "../../lab/markdown.ts";
import type { ActuatorCommand, ActuatorReading } from "./channels.ts";
import { driveSettings } from "./drive.ts";
import { gearPair } from "./reducer/configuration.ts";
import { toothFriction } from "./reducer/tooth-friction.ts";

const STEP_S = 0.0005;
const HANGING_DEG = -90;
const ROOM_C = 22; // nothing heats up yet

export function simulatedControl(inputs: Pick<Inputs, "parts" | "control" | "values">): Control<ActuatorCommand, ActuatorReading> {
  const { parts: { motor, drive, reducer }, control, values } = inputs;
  const settings = driveSettings(inputs);
  const torqueConstant = numberField(motor.fields, "torqueConstantNmPerA");
  const resistance = numberField(motor.fields, "phaseResistanceOhm");
  const supplyV = numberField(drive.fields, "supplyVoltageV");
  const inertia = numberField(control.fields, "inertiaKgM2");
  const otherDrag = numberField(control.fields, "otherDragNm");
  const leverM = (numberField(values, "pivotIn") - numberField(values, "balanceIn")) * 0.0254;
  const weightNm = numberField(values, "weightLb") * 4.44822 * leverM;
  const gears = gearPair(reducer.fields);
  const ratio = gears.ringTeeth / (gears.ringTeeth - gears.teeth); // the cup is fixed, and the ring turns

  // Friction for ten loads up to the weight's, and straight lines between them.
  const friction = toothFriction(gears, control.fields);
  const LOADS = 10;
  const losses = Array.from({ length: LOADS + 1 }, (_, i) => friction((i * Math.abs(weightNm)) / LOADS).lossNm);
  const dragAt = (loadNm: number) => {
    const at = weightNm === 0 ? 0 : Math.min((Math.abs(loadNm) / Math.abs(weightNm)) * LOADS, LOADS - 1e-9);
    const i = Math.floor(at);
    return otherDrag + losses[i] + (losses[i + 1] - losses[i]) * (at - i);
  };

  let running = false;
  let motorRad = ((HANGING_DEG * Math.PI) / 180) * ratio;
  let speed = 0; // of the motor, in rad/s
  let integralNm = 0;
  let currentA = 0;

  const read = (): ActuatorReading => {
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
    async start() {
      running = true;
      integralNm = 0;
      return read();
    },
    async step({ setpoint }, seconds) {
      if (!running) throw new Error("the drive is not started");
      const limitNm = settings.currentLimitA * torqueConstant;
      const clamp = (nm: number) => Math.min(Math.max(nm, -limitNm), limitNm);
      for (let i = 0; i < Math.round(seconds / STEP_S); i++) {
        const errorRevS = setpoint / 360 - speed / ratio / (2 * Math.PI);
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
      running = false;
      speed = 0;
      currentA = 0;
    },
  };
}
