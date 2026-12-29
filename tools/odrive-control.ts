// Operates a prototype through a Python process, tools/odrive_bridge.py, with one line of JSON per call and per answer.
import { spawn } from "node:child_process";
import { createInterface } from "node:readline";
import type { Reading } from "../src/actuator/channels.ts";
import type { Control } from "../src/actuator/control.ts";

interface Mounting { readonly horizontalRev: number; readonly raisingSign: number }

export function odriveControl([command, ...args]: string[], mounting: Mounting): Control {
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
    start: (settings) => call("start", { ...settings, ...mounting }) as Promise<Reading>,
    step: (velocityDegPerS, seconds) => call("step", { velocityDegPerS, seconds }) as Promise<Reading>,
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
