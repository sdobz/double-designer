import { describe, expect, it } from "vitest";
import { kettle, kettleControl, kettleInputs } from "./kettle.ts";
import { fillIn } from "./procedure.ts";
import { runTrial } from "./trial.ts";

const procedure = fillIn(kettle, kettleInputs());

describe("runTrial", () => {
  it("goes through the steps in order, labels every sample, and stops", async () => {
    const control = kettleControl();
    const { status, samples } = await runTrial(procedure, control);
    expect(status).toBe("completed");
    expect([...new Set(samples.map((s) => `${s.pass} ${s.phase}`))])
      .toEqual(["0 warming", "1 heating", "1 cooling", "2 heating", "2 cooling", "0 resting"]);
    expect(samples[0]).toEqual({ phase: "warming", pass: 0, timeS: 0.5, powerW: 10, waterC: 25 });
    expect(samples[samples.length - 1].waterC).toBe(30);
    expect(control.stops).toBe(1);
  });

  it("stops and says why when the assembly is stuck, unsafe, or fails", async () => {
    const stuck = kettleControl(() => 20);
    expect(await runTrial(procedure, stuck)).toMatchObject({ status: "stopped", reason: "warming took too long: it is at 20 °C" });
    expect(stuck.stops).toBe(1);

    const unsafe = kettleControl((c) => (c > 30 ? 99 : c));
    const { samples, ...outcome } = await runTrial(procedure, unsafe);
    expect(outcome).toEqual({ status: "stopped", reason: "it boils" });
    expect(samples[samples.length - 1].waterC).toBe(99); // what stopped it is recorded

    const broken = kettleControl();
    broken.step = async () => { throw new Error("unplugged"); };
    expect(await runTrial(procedure, broken)).toMatchObject({ status: "stopped", reason: "unplugged", samples: [] });
    expect(broken.stops).toBe(1);
  });
});
