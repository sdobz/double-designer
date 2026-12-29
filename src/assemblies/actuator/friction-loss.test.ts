import { describe, expect, it } from "vitest";
import type { Control } from "../../lab/control.ts";
import type { Inputs } from "../../lab/inputs.ts";
import { fillIn } from "../../lab/procedure.ts";
import { runTrial } from "../../lab/trial.ts";
import { actuator } from "./assembly.ts";
import type { ActuatorCommand, ActuatorReading } from "./channels.ts";
import { frictionLoss } from "./friction-loss.ts";

// An actuator that moves exactly as told. The weight takes 2 A when horizontal, and friction 3 A.
function perfectControl(motorTemperatureC = 22): Control<ActuatorCommand, ActuatorReading> {
  let deg = -90;
  let speed = 0;
  const read = () => ({
    motorPositionRev: (deg / 360) * 37,
    actuatorPositionDeg: deg,
    motorCurrentA: 2 * Math.cos((deg * Math.PI) / 180) + 3 * Math.sign(speed),
    supplyCurrentA: 0,
    supplyVoltageV: 24,
    motorTemperatureC,
    driveTemperatureC: 22,
  });
  return {
    async start() { return read(); },
    async step({ setpoint }, seconds) {
      speed = setpoint;
      deg += speed * seconds;
      return read();
    },
    async stop() {},
  };
}

const inputs: Inputs = {
  experiment: {
    name: "raise and lower",
    fields: {
      parameters: ["passes", "sampleS"],
      needs: ["motorCurrentA"],
      before: [{ phase: "approaching", velocity: 10, until: -45 }],
      repeat: [{ phase: "raising", velocity: 10, until: 45 }, { phase: "lowering", velocity: -10, until: -45 }],
      after: [{ phase: "returning", velocity: -10, until: -85 }],
    },
  },
  parts: {
    drive: { name: "test", fields: { velocityGainNmPerRevS: 1, velocityIntegratorGainNmPerRev: 1, currentLimitA: 7, motorTemperatureLimitC: 55 } },
  },
  control: { name: "test", fields: {} },
  values: { passes: 2, sampleS: 0.05 },
};
const procedure = fillIn(actuator, inputs);

describe("the actuator's steps", () => {
  it("turn it past each angle, and stop when the motor is hot", async () => {
    const { status, samples } = await runTrial(procedure, perfectControl());
    expect(status).toBe("completed");
    expect(samples[0]).toMatchObject({ phase: "approaching", setpoint: 10, actuatorPositionDeg: -89.5 });
    expect(samples[samples.length - 1].actuatorPositionDeg).toBeLessThanOrEqual(-85);
    expect(await runTrial(procedure, perfectControl(60))).toMatchObject({ status: "stopped", reason: "the motor reached 60 °C" });
  });
});

describe("frictionLoss", () => {
  it("separates friction from the weight", async () => {
    const { samples } = await runTrial(procedure, perfectControl());
    const { lossNm, weightNm } = frictionLoss(samples, 0.1);
    expect(lossNm.values).toHaveLength(2);
    expect(lossNm.mean).toBeCloseTo(0.3, 3); // 3 A at 0.1 N·m/A
    // 2 A times the average cosine over ±40°
    expect(weightNm).toBeCloseTo((0.2 * Math.sin((40 * Math.PI) / 180)) / ((40 * Math.PI) / 180), 2);
  });

  it("needs both directions", async () => {
    const { samples } = await runTrial(procedure, perfectControl());
    expect(() => frictionLoss(samples.filter((s) => s.phase !== "lowering"), 0.1)).toThrow("pass 1 needs both raising and lowering");
    expect(() => frictionLoss(samples.filter((s) => s.pass === 0), 0.1)).toThrow("the trial has no passes");
  });
});
