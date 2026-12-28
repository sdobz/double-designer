import type { Demo } from "../app/demo.ts";
import { createCircles } from "./circles.ts";
import { createGears } from "./gears.ts";
import { createStrainWave } from "./strain-wave.ts";

export const demos: readonly Demo[] = [
  { name: "Circles", createShape: createCircles },
  { name: "Gears", createShape: createGears },
  { name: "Strain wave", createShape: createStrainWave },
];
