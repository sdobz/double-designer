// The baseline design as studies: the two gears at rest, and the strain wave in motion.
import baseline from "../../designs/baseline.json";
import { computed, signal } from "@preact/signals";
import { parseDesign } from "./design.ts";
import { circularSpline, flexspline, gearParams } from "./gears.ts";
import { angleParams, flexParams, flexedFlexspline, toothPose, waveGenerator } from "./flexed.ts";
import type { Shape } from "../workspace/study.ts";
import type { Fields } from "../viewer/paint.ts";
import { lower } from "../sdf/shapes.ts";
import { typescriptBackend } from "../sdf/to-js.ts";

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

export function createGears(): Shape {
  const params = gearParams(design);
  const fields = signal<Fields>({
    a: typescriptBackend.compile(lower(flexspline())).bind(params),
    b: circular,
  });
  return {
    fields,
    // The baseline is fixed; every drag pans.
    grab() {
      return null;
    },
  };
}
