import type { Study } from "./workspace/study.ts";
import { createCircles } from "./circles/study.ts";
import { createGears, createStrainWave } from "./strain-wave/studies.ts";

export const studies: readonly Study[] = [
  { name: "Circles", createShape: createCircles },
  { name: "Gears", createShape: createGears },
  { name: "Strain wave", createShape: createStrainWave },
];
