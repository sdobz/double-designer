import type { Params } from "../../../sdf/graph.ts";
import { param, type Shape } from "../../../sdf/shape.ts";
import {
  circle,
  ellipse,
  intersection,
  rotate,
  subtract,
  translate,
  union,
} from "../../../sdf/shapes.ts";
import { alongEllipse, arcSeries, solveSemiMinorMm } from "./flex-path.ts";
import { involuteTooth } from "./tooth.ts";
import type { Involute } from "./involute.ts";

const p = (name: string) => param(`flex.${name}`);
const f = (name: string) => param(`flexspline.${name}`);

const tooth = translate(
  intersection(
    circle(f("outerRadiusMm")),
    involuteTooth(f("baseRadiusMm"), f("baseHalfAngleRad")),
  ),
  p("toothShiftMm"),
  0,
);
export const flexPath = { // the pitch curve, for alongEllipse
  semiMajorMm: p("semiMajorMm"),
  semiMinorMm: p("semiMinorMm"),
  toArc: p("toArc"),
  toAngle: [p("toAngle1"), p("toAngle2"), p("toAngle3")] as const,
};
const teeth = alongEllipse(tooth, flexPath, f("teeth"), p("phase"));
const body = ellipse(p("rootMajorMm"), p("rootMinorMm"));
export const wallInside = ellipse(p("wallMajorMm"), p("wallMinorMm"));

export function flexedFlexspline(): Shape {
  return rotate(subtract(union(teeth, body), wallInside), p("waveAngleRad"));
}

export function waveGenerator(): Shape {
  return rotate(wallInside, p("waveAngleRad"));
}

// A pitch curve of a given length.
export function pitchCurveParams(semiMajorMm: number, perimeterMm: number) {
  const semiMinorMm = solveSemiMinorMm(semiMajorMm, perimeterMm);
  const series = arcSeries(semiMajorMm, semiMinorMm);
  return {
    "flex.semiMajorMm": semiMajorMm,
    "flex.semiMinorMm": semiMinorMm,
    "flex.toArc": series.toArc,
    "flex.toAngle1": series.toAngle[0],
    "flex.toAngle2": series.toAngle[1],
    "flex.toAngle3": series.toAngle[2],
  };
}

export function flexParams(design: Involute): Params {
  const flex = design.flexspline;
  const circ = design.circularSpline;
  const A = (circ.teeth * circ.moduleMm) / 2;
  const curve = pitchCurveParams(A, Math.PI * flex.teeth * flex.moduleMm);
  const B = curve["flex.semiMinorMm"];
  const pitchRadius = (flex.teeth * flex.moduleMm) / 2;
  const rootOffset = pitchRadius - flex.rootDiameterMm / 2;
  return {
    ...curve,
    "flex.toothShiftMm": -pitchRadius,
    "flex.rootMajorMm": A - rootOffset,
    "flex.rootMinorMm": B - rootOffset,
    "flex.wallMajorMm": A - flex.pitchToInnerWallMm,
    "flex.wallMinorMm": B - flex.pitchToInnerWallMm,
  };
}

export function angleParams(design: Involute, angleRad: number): Params {
  const A = (design.circularSpline.teeth * design.circularSpline.moduleMm) / 2;
  return {
    "flex.waveAngleRad": angleRad,
    "flex.phase": (A * angleRad) / (Math.PI * design.flexspline.moduleMm),
  };
}

interface ToothPose {
  readonly xMm: number;
  readonly yMm: number;
  readonly normalRad: number;
}

export function toothPose(params: Params, index: number): ToothPose {
  const A = params["flex.semiMajorMm"];
  const B = params["flex.semiMinorMm"];
  const arc = (2 * Math.PI * (index - params["flex.phase"])) / params["flexspline.teeth"];
  const t = arc
    + params["flex.toAngle1"] * Math.sin(2 * arc)
    + params["flex.toAngle2"] * Math.sin(4 * arc)
    + params["flex.toAngle3"] * Math.sin(6 * arc);
  const ex = A * Math.cos(t);
  const ey = B * Math.sin(t);
  const c = Math.cos(params["flex.waveAngleRad"]);
  const s = Math.sin(params["flex.waveAngleRad"]);
  return {
    xMm: c * ex - s * ey,
    yMm: s * ex + c * ey,
    normalRad: Math.atan2(A * Math.sin(t), B * Math.cos(t)) + params["flex.waveAngleRad"],
  };
}
