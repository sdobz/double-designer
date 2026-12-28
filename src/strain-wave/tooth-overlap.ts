// The overlap of the two gears, measured around one tooth. See docs/mechanism.md, "Overlap".
import type { Design } from "./design.ts";
import { angleParams, flexParams, flexedFlexspline, toothPose } from "./flexed.ts";
import { circularSpline, gearParams } from "./gears.ts";
import type { Backend, Field } from "../sdf/backend.ts";
import { lower } from "../sdf/shapes.ts";
import { penetrationMm, type Box } from "../sdf/penetration.ts";

// For a design and a backend, an arc angle from the major axis gives the overlap at tooth 0, in mm.
export function toothOverlap(design: Design, backend: Backend): (arcAngleRad: number) => number {
  const flexProgram = backend.compile(lower(flexedFlexspline()));
  const circularField = backend.compile(lower(circularSpline())).bind(gearParams(design));
  const base = { ...gearParams(design), ...flexParams(design) };
  const m = design.flexspline.moduleMm;
  const box: Box = { x0: -1.25 * m, x1: 1.6 * m, y0: -1.5 * m, y1: 1.5 * m };
  return (arcAngleRad: number) => {
    const A = (design.circularSpline.teeth * design.circularSpline.moduleMm) / 2;
    const params = { ...base, ...angleParams(design, (-arcAngleRad * design.flexspline.teeth * m) / (2 * A)) };
    const flexField = flexProgram.bind(params);
    const pose = toothPose(params, 0);
    const cn = Math.cos(pose.normalRad);
    const sn = Math.sin(pose.normalRad);
    const ownFrame = (f: Field): Field => (u, v) => f(pose.xMm + u * cn - v * sn, pose.yMm + u * sn + v * cn);
    return Math.max(
      penetrationMm(ownFrame(flexField), ownFrame(circularField), box, 0.02),
      penetrationMm(ownFrame(circularField), ownFrame(flexField), box, 0.02),
    );
  };
}
