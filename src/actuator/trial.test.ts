import { describe, expect, it } from "vitest";
import type { Reading } from "./channels.ts";
import type { Control } from "./control.ts";
import { frictionLoss } from "./friction-loss.ts";
import type { Procedure } from "./procedure.ts";
import { runTrial } from "./trial.ts";

// An assembly that moves exactly as told. The weight takes 2 A when horizontal, and friction 3 A.
function perfectControl(change: (reading: Reading) => Reading = (r) => r): Control & { stops: number } {
  let deg = -90;
  let speed = 0;
  const read = () => change({
    motorPositionRev: (deg / 360) * 37,
    actuatorPositionDeg: deg,
    motorCurrentA: 2 * Math.cos((deg * Math.PI) / 180) + 3 * Math.sign(speed),
    supplyCurrentA: 0,
    supplyVoltageV: 24,
    motorTemperatureC: 22,
    driveTemperatureC: 22,
  });
  return {
    stops: 0,
    async start() { return read(); },
    async step(velocityDegPerS, seconds) {
      speed = velocityDegPerS;
      deg += speed * seconds;
      return read();
    },
    async stop() { this.stops++; },
  };
}

const procedure: Procedure = {
  before: [{ phase: "approaching", velocityDegPerS: 10, untilDeg: -45 }],
  repeat: [
    { phase: "raising", velocityDegPerS: 10, untilDeg: 45 },
    { phase: "lowering", velocityDegPerS: -10, untilDeg: -45 },
  ],
  after: [{ phase: "returning", velocityDegPerS: -10, untilDeg: -85 }],
  passes: 2,
  sampleS: 0.05,
  control: { velocityGainNmPerRevS: 1, velocityIntegratorGainNmPerRev: 1, currentLimitA: 7, motorTemperatureLimitC: 55 },
};

describe("runTrial", () => {
  it("goes through the steps in order, labels every sample, and stops", async () => {
    const control = perfectControl();
    const { status, samples } = await runTrial(procedure, control);
    expect(status).toBe("completed");
    expect([...new Set(samples.map((s) => `${s.pass} ${s.phase}`))])
      .toEqual(["0 approaching", "1 raising", "1 lowering", "2 raising", "2 lowering", "0 returning"]);
    expect(samples[samples.length - 1].actuatorPositionDeg).toBeLessThanOrEqual(-85);
    expect(samples[9].timeS).toBeCloseTo(0.5, 9);
    expect(control.stops).toBe(1);
  });

  it("stops and says why when the assembly is stuck, hot, or fails", async () => {
    const stuck = perfectControl((r) => ({ ...r, actuatorPositionDeg: -90 }));
    expect(await runTrial(procedure, stuck)).toMatchObject({ status: "stopped", reason: "approaching took too long: it is at -90.0°" });
    expect(stuck.stops).toBe(1);

    const hot = perfectControl((r) => ({ ...r, motorTemperatureC: 60 }));
    expect(await runTrial(procedure, hot)).toMatchObject({ status: "stopped", reason: "the motor reached 60 °C" });

    const broken = perfectControl();
    broken.step = async () => { throw new Error("unplugged"); };
    expect(await runTrial(procedure, broken)).toMatchObject({ status: "stopped", reason: "unplugged", samples: [] });
    expect(broken.stops).toBe(1);
  });
});

describe("frictionLoss", () => {
  it("separates friction from the weight", async () => {
    const { samples } = await runTrial(procedure, perfectControl());
    const loss = frictionLoss(samples, 0.1);
    expect(loss.passesNm).toHaveLength(2);
    expect(loss.meanNm).toBeCloseTo(0.3, 3); // 3 A at 0.1 N·m/A
    // 2 A times the average cosine over ±40°
    expect(loss.weightNm).toBeCloseTo((0.2 * Math.sin((40 * Math.PI) / 180)) / ((40 * Math.PI) / 180), 2);
  });

  it("needs both directions", async () => {
    const { samples } = await runTrial(procedure, perfectControl());
    expect(() => frictionLoss(samples.filter((s) => s.phase !== "lowering"), 0.1)).toThrow("pass 1 needs both raising and lowering");
    expect(() => frictionLoss(samples.filter((s) => s.pass === 0), 0.1)).toThrow("the trial has no passes");
  });
});
