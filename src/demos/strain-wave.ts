// strain-wave.ts: the baseline strain-wave design, flexing with the wave generator.
import baseline from "../../designs/baseline.json";
import { computed, signal } from "@preact/signals";
import { parseDesign } from "../mechanism/design.ts";
import { circularSpline, gearParams } from "../mechanism/gears.ts";
import { angleParams, flexParams, flexedFlexspline, toothPose, waveGenerator } from "../mechanism/flexed.ts";
import type { Shape } from "../app/demo.ts";
import type { Fields } from "../render/paint.ts";
import { lower } from "../sdf/geometry.ts";
import { typescriptBackend } from "../sdf/typescript.ts";

const design = parseDesign(baseline);
const flexProgram = typescriptBackend.compile(lower(flexedFlexspline()));
const waveProgram = typescriptBackend.compile(lower(waveGenerator()));
const circular = typescriptBackend.compile(lower(circularSpline())).bind(gearParams(design));
const staticParams = { ...gearParams(design), ...flexParams(design) };

export function createStrainWave(): Shape {
  const angleRad = signal(0);
  const params = computed(() => ({
    ...staticParams,
    ...angleParams(design, angleRad.value),
  }));
  const fields = computed<Fields>(() => ({
    a: flexProgram.bind(params.value),
    b: circular,
    backdrop: waveProgram.bind(params.value),
  }));
  const tooth = computed(() => toothPose(params.value, 0));
  return {
    fields,
    motion: { angleRad, tooth },
    // The mechanism is fixed; every drag pans.
    grab() {
      return null;
    },
  };
}
