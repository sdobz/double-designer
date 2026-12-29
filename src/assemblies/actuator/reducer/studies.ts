// The printed involute reducer as studies, the two gears at rest and the strain wave in motion, and the proposed tooth.
import printed from "../../../../lab/actuator/parts/reducer/involute-printed.md?raw";
import { computed, signal, type Signal } from "@preact/signals";
import { frontmatter } from "../../../lab/markdown.ts";
import { defaultCamera } from "../../../viewer/camera.ts";
import { colors } from "../../../viewer/scene.ts";
import type { Readout, Slider, Study } from "../../../workspace/study.ts";
import { parseInvolute } from "./involute.ts";
import { angleParams, flexParams, flexedFlexspline, toothPose, waveGenerator } from "./flexed.ts";
import { circularSpline, flexspline, gearParams } from "./gears.ts";
import { halfPathFlexspline, halfPathRing, halfPathTooth, proposedTooth, waveAngleParams, type HalfPathTooth } from "./half-path.ts";

const design = parseInvolute(frontmatter(printed));

function waveAngleSlider(value: Signal<number>): Slider {
  return { label: "Wave generator angle", value, min: 0, max: 360, step: 0.1, unit: "°" };
}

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
      sliders: [waveAngleSlider(angleDeg)],
      readouts: [],
    };
  },
};

export const halfPath: Study = {
  name: "Half-path tooth",
  open() {
    const angleDeg = signal(0);
    const teeth = signal(proposedTooth.teeth);
    const displacement = signal(proposedTooth.displacement);
    const contactEndDeg = signal(proposedTooth.contactEndDeg);
    const engagement = signal(proposedTooth.engagement);
    const clearanceMm = signal(proposedTooth.clearanceMm);
    const wallMm = signal(proposedTooth.wallMm);
    const wheelTipMm = signal(proposedTooth.wheelTipMm);

    const tooth = computed(() => halfPathTooth({
      teeth: teeth.value,
      displacement: displacement.value,
      contactEndDeg: contactEndDeg.value,
      engagement: engagement.value,
      clearanceMm: clearanceMm.value,
      wallMm: wallMm.value,
      wheelTipMm: wheelTipMm.value,
    }));
    const params = computed(() => {
      const atRest = tooth.value.params;
      return { ...atRest, ...waveAngleParams(atRest["flexspline.teeth"], (angleDeg.value * Math.PI) / 180) };
    });
    const middleOfTooth = computed(() => {
      const { xMm, yMm, normalRad } = toothPose(params.value, 0);
      const { toothMm } = tooth.value;
      return { xMm: xMm + toothMm * Math.cos(normalRad), yMm: yMm + toothMm * Math.sin(normalRad) };
    });
    const readout = (label: string, text: (tooth: HalfPathTooth) => string): Readout => ({
      label,
      value: computed(() => text(tooth.value)),
    });

    return {
      scene: {
        solids: [
          { shape: halfPathFlexspline(), color: colors.first },
          { shape: halfPathRing(), color: colors.second },
        ],
        backdrops: [{ shape: waveGenerator(), color: colors.backdrop }],
        params,
      },
      views: [
        { name: "Viewport", start: defaultCamera },
        { name: "Tooth", start: { ...defaultCamera, pxPerMm: 100 }, follow: middleOfTooth },
      ],
      sliders: [
        waveAngleSlider(angleDeg),
        { label: "Flexspline teeth", value: teeth, min: 60, max: 120, step: 2, unit: "" },
        { label: "Displacement", value: displacement, min: 0.6, max: 1, step: 0.01, unit: " m" },
        { label: "Contact ends at", value: contactEndDeg, min: 35, max: 60, step: 1, unit: "°" },
        { label: "Engagement", value: engagement, min: 0.8, max: 1.6, step: 0.05, unit: " m" },
        { label: "Clearance per side", value: clearanceMm, min: 0, max: 0.1, step: 0.005, unit: " mm" },
        { label: "Wall under teeth", value: wallMm, min: 0.4, max: 1.6, step: 0.05, unit: " mm" },
        { label: "Wheel tip radius", value: wheelTipMm, min: 0.1, max: 0.5, step: 0.05, unit: " mm" },
      ],
      readouts: [
        readout("Reduction", (t) => `${t.params["flexspline.teeth"] / 2}:1`),
        readout("Module m", (t) => `${t.moduleMm.toFixed(3)} mm`),
        readout("Displacement", (t) => `${t.displacementMm.toFixed(3)} mm`),
        readout("Contact starts at", (t) => `${t.contactStartDeg.toFixed(1)}°`),
        readout("Smallest flank angle", (t) => `${t.smallestFlankDeg.toFixed(1)}°`),
        readout("Bending strain", (t) => `${(100 * t.bendingStrain).toFixed(3)}%`),
        readout("Largest wheel tip that fits", (t) => `${t.largestWheelTipMm.toFixed(2)} mm`),
      ],
    };
  },
};
