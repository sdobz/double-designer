// An experiment with its parameters filled in.
import type { Assembly, Step } from "./assembly.ts";
import type { Command, Reading } from "./control.ts";
import type { Inputs } from "./inputs.ts";
import { numberField, textField, type Fields } from "./markdown.ts";

interface PlannedStep<C extends Command, R extends Reading> {
  readonly phase: string;
  readonly pass: number; // counts from 1 in the repeated steps, and is 0 outside them
  readonly step: Step<C, R>;
}
export interface Procedure<C extends Command = Command, R extends Reading = Reading> {
  readonly steps: readonly PlannedStep<C, R>[]; // in order, with the repeated ones written out
  readonly sampleS: number;
  stopReason(reading: R): string | undefined;
}

// A number, or the name of a parameter, with a minus sign or not.
function resolve(value: unknown, values: Fields, where: string): number {
  if (typeof value === "number") return value;
  if (typeof value !== "string") throw new Error(`${where} must be a number or the name of a parameter`);
  const negative = value.startsWith("-");
  const number = numberField(values, negative ? value.slice(1) : value);
  return negative ? -number : number;
}

// Every parameter the experiment names must be given, and no others. All experiments have `passes` and `sampleS`.
export function fillIn<C extends Command, R extends Reading>(assembly: Assembly<C, R>, inputs: Inputs): Procedure<C, R> {
  const { values, experiment: { fields: experiment } } = inputs;
  const wanted = experiment.parameters;
  if (!Array.isArray(wanted)) throw new Error("parameters must be a list of names");
  for (const name of wanted) numberField(values, String(name));
  for (const name of Object.keys(values)) if (!wanted.includes(name)) throw new Error(`${name} is not a parameter of the experiment`);
  if (!Array.isArray(experiment.needs)) throw new Error("needs must be a list of channels");
  for (const name of experiment.needs) if (!assembly.channels.includes(String(name))) throw new Error(`the assembly has no channel ${String(name)}`);
  const passes = numberField(values, "passes");
  const sampleS = numberField(values, "sampleS");
  if (!Number.isInteger(passes) || passes < 1) throw new Error("passes must be a whole number of at least 1");
  if (sampleS <= 0) throw new Error("sampleS must be above 0");

  const steps = (name: string, pass: number): PlannedStep<C, R>[] => {
    const list = experiment[name];
    if (!Array.isArray(list)) throw new Error(`${name} must be a list of steps`);
    return list.map((fields: Fields, i) => ({
      phase: textField(fields, "phase"),
      pass,
      step: assembly.readStep(fields, (field) => resolve(fields[field], values, `${name}[${i}].${field}`)),
    }));
  };
  return {
    steps: [...steps("before", 0), ...Array.from({ length: passes }, (_, i) => steps("repeat", i + 1)).flat(), ...steps("after", 0)],
    sampleS,
    stopReason: (reading) => assembly.stopReason(inputs, reading),
  };
}
