// The overlap of the two gears, measured around one tooth. See docs/mechanism.md, "Overlap".
import type { Involute } from "./involute.ts";
import { angleParams, flexParams, flexedFlexspline, toothPose } from "./flexed.ts";
import { circularSpline, gearParams } from "./gears.ts";
import { halfPathFlexspline, halfPathRing, halfPathTooth, waveAngleParams, type HalfPathDesign } from "./half-path.ts";
import type { Params } from "../../../sdf/graph.ts";
import { toJs, type Field } from "../../../sdf/to-js.ts";
import { lower, type Shape } from "../../../sdf/shape.ts";
import { penetrationMm, type Box } from "../../../sdf/penetration.ts";

type OverlapAt = (arcAngleRad: number) => number; // an arc angle from the major axis gives the overlap at tooth 0, in mm

// The box is in the tooth's own frame, which toothPose places.
function overlapAroundTooth(flexspline: Shape, ring: Shape, paramsAt: (arcAngleRad: number) => Params, box: Box): OverlapAt {
  const flexProgram = toJs(lower(flexspline));
  const ringProgram = toJs(lower(ring));
  return (arcAngleRad) => {
    const params = paramsAt(arcAngleRad);
    const pose = toothPose(params, 0);
    const cn = Math.cos(pose.normalRad);
    const sn = Math.sin(pose.normalRad);
    const ownFrame = (f: Field): Field => (u, v) => f(pose.xMm + u * cn - v * sn, pose.yMm + u * sn + v * cn);
    const flexField = ownFrame(flexProgram.bind(params));
    const ringField = ownFrame(ringProgram.bind(params));
    return Math.max(penetrationMm(flexField, ringField, box, 0.02), penetrationMm(ringField, flexField, box, 0.02));
  };
}

export function toothOverlap(design: Involute): OverlapAt {
  const base = { ...gearParams(design), ...flexParams(design) };
  const m = design.flexspline.moduleMm;
  const A = (design.circularSpline.teeth * design.circularSpline.moduleMm) / 2;
  return overlapAroundTooth(
    flexedFlexspline(),
    circularSpline(),
    (arc) => ({ ...base, ...angleParams(design, (-arc * design.flexspline.teeth * m) / (2 * A)) }),
    { x0: -1.25 * m, x1: 1.6 * m, y0: -1.5 * m, y1: 1.5 * m },
  );
}

export function halfPathOverlap(design: HalfPathDesign): OverlapAt {
  const { params, toothMm, moduleMm } = halfPathTooth(design);
  const teeth = params["flexspline.teeth"];
  return overlapAroundTooth(
    halfPathFlexspline(),
    halfPathRing(),
    (arc) => ({ ...params, ...waveAngleParams(teeth, (-arc * teeth) / (teeth + 2)) }),
    { x0: toothMm - 1.6 * moduleMm, x1: toothMm + 1.6 * moduleMm, y0: -1.5 * moduleMm, y1: 1.5 * moduleMm },
  );
}
