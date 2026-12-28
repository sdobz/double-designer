// The baseline design as studies: the two gears at rest, and the strain wave in motion.
import baseline from "../../designs/baseline.json";
import { computed, signal } from "@preact/signals";
import { defaultCamera } from "../viewer/camera.ts";
import { colors } from "../viewer/scene.ts";
import type { Study } from "../workspace/study.ts";
import { parseDesign } from "./design.ts";
import { angleParams, flexParams, flexedFlexspline, toothPose, waveGenerator } from "./flexed.ts";
import { circularSpline, flexspline, gearParams } from "./gears.ts";

const design = parseDesign(baseline);

// Undeformed, so the gears really do overlap in places. This is the study that is checked against FreeCAD.
export const gears: Study = {
  name: "Gears",
  open: () => ({
    scene: {
      solids: [
        { shape: flexspline(), color: colors.first },
        { shape: circularSpline(), color: colors.second },
      ],
      backdrops: [],
      params: signal(gearParams(design)),
    },
    views: [{ name: "Viewport", start: defaultCamera }],
    sliders: [],
    readouts: [],
  }),
};

export const strainWave: Study = {
  name: "Strain wave",
  open() {
    const angleDeg = signal(0);
    const atRest = { ...gearParams(design), ...flexParams(design) };
    const params = computed(() => ({ ...atRest, ...angleParams(design, (angleDeg.value * Math.PI) / 180) }));
    return {
      scene: {
        solids: [
          { shape: flexedFlexspline(), color: colors.first },
          { shape: circularSpline(), color: colors.second },
        ],
        backdrops: [{ shape: waveGenerator(), color: colors.backdrop }],
        params,
      },
      views: [
        { name: "Viewport", start: defaultCamera },
        { name: "Tooth", start: { ...defaultCamera, pxPerMm: 100 }, follow: computed(() => toothPose(params.value, 0)) },
      ],
      sliders: [{ label: "Wave generator angle", value: angleDeg, min: 0, max: 360, step: 0.1, unit: "°" }],
      readouts: [],
    };
  },
};
