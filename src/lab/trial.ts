// Runs a procedure on a machine, and records what it does.
import type { Reading } from "./channels.ts";
import type { ControlDriver } from "./driver.ts";
import type { Procedure } from "./procedure.ts";

export interface Sample extends Reading {
  readonly phase: string;
  readonly pass: number; // counts from 1 in the repeated steps, and is 0 outside them
  readonly timeS: number;
  readonly setpoint: number; // the output's speed, in degrees per second
}
interface Recording {
  readonly status: "completed" | "stopped";
  readonly reason?: string; // why it stopped early
  readonly samples: readonly Sample[];
}

export async function runTrial(procedure: Procedure, driver: ControlDriver): Promise<Recording> {
  const { control, sampleS } = procedure;
  const samples: Sample[] = [];
  const plan = [
    ...procedure.before.map((step) => ({ ...step, pass: 0 })),
    ...Array.from({ length: procedure.passes }, (_, i) => procedure.repeat.map((step) => ({ ...step, pass: i + 1 }))).flat(),
    ...procedure.after.map((step) => ({ ...step, pass: 0 })),
  ];
  let count = 0;
  try {
    let reading = await driver.start(control);
    for (const { phase, pass, velocityDegPerS, untilDeg } of plan) {
      const direction = Math.sign(velocityDegPerS);
      const expectedS = Math.abs((untilDeg - reading.actuatorPositionDeg) / velocityDegPerS);
      const lastCount = count + Math.ceil((2 * expectedS + 5) / sampleS);
      while (direction * (untilDeg - reading.actuatorPositionDeg) > 0) {
        if (count >= lastCount) throw new Error(`${phase} took too long: it is at ${reading.actuatorPositionDeg.toFixed(1)}°`);
        reading = await driver.step(velocityDegPerS, sampleS);
        count++;
        samples.push({ phase, pass, timeS: count * sampleS, setpoint: velocityDegPerS, ...reading });
        if (reading.motorTemperatureC >= control.motorTemperatureLimitC) {
          throw new Error(`the motor reached ${reading.motorTemperatureC.toFixed(0)} °C`);
        }
      }
    }
    return { status: "completed", samples };
  } catch (error) {
    return { status: "stopped", reason: error instanceof Error ? error.message : String(error), samples };
  } finally {
    await driver.stop();
  }
}
