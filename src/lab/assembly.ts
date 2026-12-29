// What an assembly's code supplies, so that the program can run experiments on it.
import type { Command, Control, Reading } from "./control.ts";
import type { Inputs } from "./inputs.ts";
import type { Fields } from "./markdown.ts";

export interface Step<C extends Command = Command, R extends Reading = Reading> {
  readonly command: C; // held until the step is done
  done(reading: R): boolean;
  expectedS(from: R): number; // it fails if it takes much longer
  progress(reading: R): string; // how far it got, for when it fails
}

export interface Assembly<C extends Command = Command, R extends Reading = Reading> {
  readonly channels: readonly string[]; // the names in a reading
  // One step of an experiment. `numberAt` gives a field that is a number, or that names a parameter.
  readStep(step: Fields, numberAt: (field: string) => number): Step<C, R>;
  stopReason(inputs: Inputs, reading: R): string | undefined; // why it isn't safe to go on
  simulate(inputs: Inputs): Control<C, R>;
}
