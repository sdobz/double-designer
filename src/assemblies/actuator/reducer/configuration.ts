// A configuration of either variant of the reducer, as the pair of gears it describes.
import type { Params } from "../../../sdf/graph.ts";
import type { Shape } from "../../../sdf/shape.ts";
import { numberField, textField, type Fields } from "../../../lab/markdown.ts";
import { parseInvolute } from "./involute.ts";
import { angleParams, flexParams, flexedFlexspline } from "./flexed.ts";
import { circularSpline, gearParams } from "./gears.ts";
import { halfPathFlexspline, halfPathRing, halfPathTooth, waveAngleParams } from "./half-path.ts";

export interface GearPair {
  readonly flexspline: Shape;
  readonly ring: Shape;
  readonly teeth: number; // of the flexspline
  readonly ringTeeth: number;
  readonly moduleMm: number;
  readonly toothMm: number; // from the pitch curve to the middle of a tooth
  readonly ringPitchMm: number; // the ring's pitch radius
  paramsAt(arcRad: number): Params; // with tooth 0 at an arc angle from the major axis
}

export function gearPair(configuration: Fields): GearPair {
  const variant = textField(configuration, "variant");
  if (variant === "involute") {
    const parsed = parseInvolute(configuration);
    const { flexspline: flex, circularSpline: ring } = parsed;
    const atRest = { ...gearParams(parsed), ...flexParams(parsed) };
    const ringPitchMm = (ring.teeth * ring.moduleMm) / 2;
    return {
      flexspline: flexedFlexspline(),
      ring: circularSpline(),
      teeth: flex.teeth,
      ringTeeth: ring.teeth,
      moduleMm: flex.moduleMm,
      toothMm: 0,
      ringPitchMm,
      paramsAt: (arcRad) => ({ ...atRest, ...angleParams(parsed, (-arcRad * flex.teeth * flex.moduleMm) / (2 * ringPitchMm)) }),
    };
  }
  if (variant === "half-path") {
    const tooth = halfPathTooth({
      teeth: numberField(configuration, "teeth"),
      displacement: numberField(configuration, "displacement"),
      contactEndDeg: numberField(configuration, "contactEndDeg"),
      engagement: numberField(configuration, "engagement"),
      clearanceMm: numberField(configuration, "clearanceMm"),
      wallMm: numberField(configuration, "wallMm"),
      wheelTipMm: numberField(configuration, "wheelTipMm"),
    });
    const teeth = tooth.params["flexspline.teeth"];
    return {
      flexspline: halfPathFlexspline(),
      ring: halfPathRing(),
      teeth,
      ringTeeth: teeth + 2,
      moduleMm: tooth.moduleMm,
      toothMm: tooth.toothMm,
      ringPitchMm: ((teeth + 2) * tooth.moduleMm) / 2,
      paramsAt: (arcRad) => ({ ...tooth.params, ...waveAngleParams(teeth, (-arcRad * teeth) / (teeth + 2)) }),
    };
  }
  throw new Error(`unknown reducer variant: ${variant}`);
}
