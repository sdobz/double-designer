// Operates a prototype through a Python process, tools/actuator/odrive_bridge.py, with one line of JSON per call and per answer.
import { spawn } from "node:child_process";
import { createInterface } from "node:readline";
import { driveSettings } from "../../src/assemblies/actuator/drive.ts";
import type { ActuatorCommand, ActuatorReading } from "../../src/assemblies/actuator/channels.ts";
import type { Control } from "../../src/lab/control.ts";
import type { Inputs } from "../../src/lab/inputs.ts";
import { numberField } from "../../src/lab/markdown.ts";

// ODRIVE_PYTHON is a Python that has the odrive package. The stand-in needs only a plain one.
export function odriveControl(inputs: Inputs, standIn: boolean): Control<ActuatorCommand, ActuatorReading> {
  const { variant, ...fields } = inputs.control.fields;
  if (variant !== "odrive") throw new Error(`unknown control variant: ${String(variant)}`);
  const settings = {
    ...driveSettings(inputs),
    horizontalRev: numberField(fields, "horizontalRev"),
    raisingSign: numberField(fields, "raisingSign"),
  };
  const command = process.env.ODRIVE_PYTHON ?? "python3";
  const args = ["tools/actuator/odrive_bridge.py", ...(standIn ? ["--fake"] : [])];
  const child = spawn(command, args, { stdio: ["pipe", "pipe", "inherit"] });
  const answers = createInterface({ input: child.stdout })[Symbol.asyncIterator]();
  child.on("error", () => {}); // a missing Python also ends the answers, which call reports
  child.stdin.on("error", () => {});
  let open = true;

  async function call(method: string, params: object): Promise<unknown> {
    child.stdin.write(`${JSON.stringify({ method, ...params })}\n`);
    const { value, done } = await answers.next();
    if (done === true) {
      open = false;
      throw new Error("the ODrive bridge stopped");
    }
    const answer = JSON.parse(value) as { result?: unknown; error?: string };
    if (answer.error !== undefined) throw new Error(answer.error);
    return answer.result;
  }

  return {
    start: () => call("start", settings) as Promise<ActuatorReading>,
    step: ({ setpoint }, seconds) => call("step", { velocityDegPerS: setpoint, seconds }) as Promise<ActuatorReading>,
    async stop() {
      if (!open) return;
      open = false;
      try {
        await call("stop", {});
      } finally {
        child.stdin.end(); // the bridge also stops the motor when its input ends
      }
    },
  };
}
