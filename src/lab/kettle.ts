// The smallest assembly that experiments can run on, for tests. It heats at the commanded power, and cools when that is negative.
import type { Assembly } from "./assembly.ts";
import type { Control } from "./control.ts";
import type { Inputs } from "./inputs.ts";
import { frontmatter, type Fields } from "./markdown.ts";

type Power = { readonly powerW: number };
type Water = { readonly waterC: number };

export const kettle: Assembly<Power, Water> = {
  channels: ["waterC"],
  readStep(_, numberAt) {
    const powerW = numberAt("power");
    const untilC = numberAt("until");
    return {
      command: { powerW },
      done: ({ waterC }) => Math.sign(powerW) * (untilC - waterC) <= 0,
      expectedS: ({ waterC }) => Math.abs((untilC - waterC) / powerW),
      progress: ({ waterC }) => `it is at ${waterC} °C`,
    };
  },
  stopReason: (_, { waterC }) => (waterC >= 95 ? "it boils" : undefined),
  simulate: () => kettleControl(),
};

// One degree per watt and second.
export function kettleControl(change: (waterC: number) => number = (c) => c): Control<Power, Water> & { stops: number } {
  let waterC = 20;
  return {
    stops: 0,
    async start() { return { waterC: change(waterC) }; },
    async step({ powerW }, seconds) {
      waterC += powerW * seconds;
      return { waterC: change(waterC) };
    },
    async stop() { this.stops++; },
  };
}

const EXPERIMENT = `---
parameters: [hotC, powerW, passes, sampleS]
needs: [waterC]
before:
  - { phase: warming, power: powerW, until: 40 }
repeat:
  - { phase: heating, power: powerW, until: hotC }
  - { phase: cooling, power: -powerW, until: 40 }
after:
  - { phase: resting, power: -powerW, until: 30 }
---
`;
export const kettleValues = { hotC: 60, powerW: 10, passes: 2, sampleS: 0.5 };
export function kettleInputs(values: Fields = kettleValues, change: Fields = {}): Inputs {
  return {
    experiment: { name: "boil", fields: { ...frontmatter(EXPERIMENT), ...change } },
    parts: {},
    control: { name: "guess", fields: { variant: "simulated" } },
    values,
  };
}
