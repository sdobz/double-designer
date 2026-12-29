// An experiment with its parameters filled in.
import { channels, type Channel } from "./channels.ts";
import type { ControlSettings } from "./control.ts";
import type { Inputs } from "../lab/inputs.ts";
import { numberField, textField, type Fields } from "../lab/markdown.ts";

interface Step {
  readonly phase: string;
  readonly velocityDegPerS: number;
  readonly untilDeg: number;
}
export interface Procedure {
  readonly before: readonly Step[];
  readonly repeat: readonly Step[]; // done `passes` times
  readonly after: readonly Step[];
  readonly passes: number;
  readonly sampleS: number;
  readonly control: ControlSettings;
}

// A number, or the name of a parameter, with a minus sign or not.
function resolve(value: unknown, values: Fields, where: string): number {
  if (typeof value === "number") return value;
  if (typeof value !== "string") throw new Error(`${where} must be a number or the name of a parameter`);
  const negative = value.startsWith("-");
  const number = numberField(values, negative ? value.slice(1) : value);
  return negative ? -number : number;
}

function steps(experiment: Fields, name: string, values: Fields): Step[] {
  const list = experiment[name];
  if (!Array.isArray(list)) throw new Error(`${name} must be a list of steps`);
  return list.map((step: Fields, i) => ({
    phase: textField(step, "phase"),
    velocityDegPerS: resolve(step.velocity, values, `${name}[${i}].velocity`),
    untilDeg: resolve(step.until, values, `${name}[${i}].until`),
  }));
}

// Every parameter the experiment names must be given, and no others.
export function fillIn(inputs: Pick<Inputs, "experiment" | "parts" | "values">): Procedure {
  const { values, experiment: { fields: experiment }, parts: { drive } } = inputs;
  const wanted = experiment.parameters;
  if (!Array.isArray(wanted)) throw new Error("parameters must be a list of names");
  for (const name of wanted) numberField(values, String(name));
  for (const name of Object.keys(values)) if (!wanted.includes(name)) throw new Error(`${name} is not a parameter of the experiment`);
  if (!Array.isArray(experiment.needs)) throw new Error("needs must be a list of channels");
  for (const name of experiment.needs) if (!channels.includes(name as Channel)) throw new Error(`no assembly has a channel ${String(name)}`);
  const passes = numberField(values, "passes");
  const sampleS = numberField(values, "sampleS");
  if (!Number.isInteger(passes) || passes < 1) throw new Error("passes must be a whole number of at least 1");
  if (sampleS <= 0) throw new Error("sampleS must be above 0");
  return {
    before: steps(experiment, "before", values),
    repeat: steps(experiment, "repeat", values),
    after: steps(experiment, "after", values),
    passes,
    sampleS,
    control: {
      velocityGainNmPerRevS: numberField(drive.fields, "velocityGainNmPerRevS"),
      velocityIntegratorGainNmPerRev: numberField(drive.fields, "velocityIntegratorGainNmPerRev"),
      currentLimitA: numberField(drive.fields, "currentLimitA"),
      motorTemperatureLimitC: numberField(drive.fields, "motorTemperatureLimitC"),
    },
  };
}
