import { describe, expect, it } from "vitest";
import { simulatedActuator } from "./simulated-actuator.ts";

const files = {
  machine: { supplyVoltageV: 24, motor: { torqueConstantNmPerA: 0.0827, phaseResistanceOhm: 0.708, inertiaKgM2: 0.0001 } },
  configuration: {
    design: "half-path", teeth: 72, displacement: 1, contactEndDeg: 45, engagement: 1.2, clearanceMm: 0.15, wallMm: 1.925, wheelTipMm: 0.4,
  },
  assumptions: { frictionCoefficient: 0.15, toothStiffnessNPerMm: 750, otherDragNm: 0.2 },
  fixture: { weightLb: 4.3, balanceIn: 1.21875 },
};
const settings = { velocityGainNmPerRevS: 1.5, velocityIntegratorGainNmPerRev: 3, currentLimitA: 7, motorTemperatureLimitC: 55 };

async function move(driver: ReturnType<typeof simulatedActuator>, velocityDegPerS: number, seconds: number) {
  let reading = await driver.step(velocityDegPerS, 0.05);
  for (let t = 0.05; t < seconds; t += 0.05) reading = await driver.step(velocityDegPerS, 0.05);
  return reading;
}

describe("the simulated actuator", () => {
  it("starts hanging, and turns the motor 37 times per turn of the output", async () => {
    const driver = simulatedActuator(files, 10);
    const start = await driver.start(settings);
    expect(start.actuatorPositionDeg).toBeCloseTo(-90, 9);
    const end = await move(driver, 10, 5);
    expect(end.actuatorPositionDeg).toBeGreaterThan(-75); // it starts late: the integral must first overcome friction
    const turned = (end.actuatorPositionDeg - start.actuatorPositionDeg) / 360;
    expect((end.motorPositionRev - start.motorPositionRev) / turned).toBeCloseTo(37, 6);
  });

  it("without a weight needs just the drag to keep moving", async () => {
    const driver = simulatedActuator(files, 1.21875); // clamped at its balance
    await driver.start(settings);
    const reading = await move(driver, 10, 6);
    expect(reading.motorCurrentA * 0.0827).toBeCloseTo(0.2, 3);
  });

  it("holds still when the current limit is below its friction", async () => {
    const driver = simulatedActuator(files, 10);
    await driver.start({ ...settings, currentLimitA: 2 }); // 0.17 N·m
    expect((await move(driver, 10, 3)).actuatorPositionDeg).toBeCloseTo(-90, 9);
  });

  it("doesn't move unless it is started", async () => {
    await expect(simulatedActuator(files, 10).step(10, 0.05)).rejects.toThrow("the drive is not started");
  });
});
