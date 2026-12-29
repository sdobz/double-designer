// Runs a procedure on an assembly, and records what it does.
import type { Command, Control, Reading } from "./control.ts";
import type { Inputs } from "./inputs.ts";
import type { Procedure } from "./procedure.ts";

interface SampleLabels {
  readonly phase: string;
  readonly pass: number; // counts from 1 in the repeated steps, and is 0 outside them
  readonly timeS: number;
}
export type Sample<C extends Command = Command, R extends Reading = Reading> = SampleLabels & C & R;
interface Outcome {
  readonly status: "completed" | "stopped";
  readonly reason?: string; // why it stopped early
}
export interface Trial extends Outcome { // trial.json, beside its samples in signals.jsonl
  readonly startedAt: string;
  readonly standIn?: true; // something pretended to be the hardware, so it measures nothing
  readonly code: { readonly commit: string; readonly changed: boolean }; // changed: src/ or tools/ had uncommitted changes
  readonly inputs: Inputs;
}

export async function runTrial<C extends Command, R extends Reading>(
  { steps, sampleS, stopReason }: Procedure<C, R>, control: Control<C, R>,
): Promise<Outcome & { readonly samples: readonly Sample<C, R>[] }> {
  const samples: Sample<C, R>[] = [];
  let count = 0;
  try {
    let reading = await control.start();
    for (const { phase, pass, step } of steps) {
      const lastCount = count + Math.ceil((2 * step.expectedS(reading) + 5) / sampleS);
      while (!step.done(reading)) {
        if (count >= lastCount) throw new Error(`${phase} took too long: ${step.progress(reading)}`);
        reading = await control.step(step.command, sampleS);
        count++;
        samples.push({ phase, pass, timeS: count * sampleS, ...step.command, ...reading });
        const reason = stopReason(reading);
        if (reason !== undefined) throw new Error(reason);
      }
    }
    return { status: "completed", samples };
  } catch (error) {
    return { status: "stopped", reason: error instanceof Error ? error.message : String(error), samples };
  } finally {
    await control.stop();
  }
}
