import { describe, expect, it } from "vitest";
import type { Control } from "../../lab/control.ts";
import type { ActuatorCommand, ActuatorReading } from "./channels.ts";
import type { Fields } from "../../lab/markdown.ts";
import { simulatedControl } from "./simulated-control.ts";

const named = (fields: Fields) => ({ name: "test", fields });
const settings = { velocityGainNmPerRevS: 1.5, velocityIntegratorGainNmPerRev: 3, currentLimitA: 7, motorTemperatureLimitC: 55 };
const inputs = (pivotIn: number, change: Fields = {}) => ({
  parts: {
    motor: named({ torqueConstantNmPerA: 0.0827, phaseResistanceOhm: 0.708 }),
    drive: named({ supplyVoltageV: 24, ...settings, ...change }),
    reducer: named({
      variant: "half-path", teeth: 72, displacement: 1, contactEndDeg: 45, engagement: 1.2, clearanceMm: 0.15, wallMm: 1.925, wheelTipMm: 0.4,
    }),
  },
  control: named({ inertiaKgM2: 0.0001, frictionCoefficient: 0.15, toothStiffnessNPerMm: 750, otherDragNm: 0.2 }),
  values: { weightLb: 4.3, balanceIn: 1.21875, pivotIn },
});

async function move(control: Control<ActuatorCommand, ActuatorReading>, velocityDegPerS: number, seconds: number) {
  let reading = await control.step({ setpoint: velocityDegPerS }, 0.05);
  for (let t = 0.05; t < seconds; t += 0.05) reading = await control.step({ setpoint: velocityDegPerS }, 0.05);
  return reading;
}

describe("the simulated actuator", () => {
  it("starts hanging, and turns the motor 37 times per turn of the output", async () => {
    const control = simulatedControl(inputs(10));
    const start = await control.start();
    expect(start.actuatorPositionDeg).toBeCloseTo(-90, 9);
    const end = await move(control, 10, 5);
    expect(end.actuatorPositionDeg).toBeGreaterThan(-75); // it starts late: the integral must first overcome friction
    const turned = (end.actuatorPositionDeg - start.actuatorPositionDeg) / 360;
    expect((end.motorPositionRev - start.motorPositionRev) / turned).toBeCloseTo(37, 6);
  });

  it("without a weight needs just the drag to keep moving", async () => {
    const control = simulatedControl(inputs(1.21875)); // clamped at its balance
    await control.start();
    const reading = await move(control, 10, 6);
    expect(reading.motorCurrentA * 0.0827).toBeCloseTo(0.2, 3);
  });

  it("holds still when the current limit is below its friction", async () => {
    const control = simulatedControl(inputs(10, { currentLimitA: 2 })); // 0.17 N·m
    await control.start();
    expect((await move(control, 10, 3)).actuatorPositionDeg).toBeCloseTo(-90, 9);
  });

  it("doesn't move unless it is started", async () => {
    await expect(simulatedControl(inputs(10)).step({ setpoint: 10 }, 0.05)).rejects.toThrow("the drive is not started");
  });
});
