import type { Params } from "../../../sdf/graph.ts";
import { param, type Shape } from "../../../sdf/shape.ts";
import {
  circle,
  intersection,
  polarRepeat,
  subtract,
  union,
} from "../../../sdf/shapes.ts";
import { involuteTooth } from "./tooth.ts";
import type { Involute } from "./involute.ts";

type Gear = "flexspline" | "circularSpline";

function toothedDisc(gear: Gear): Shape {
  const p = (name: string) => param(`${gear}.${name}`);
  return intersection(
    circle(p("outerRadiusMm")),
    union(
      circle(p("innerRadiusMm")),
      polarRepeat(involuteTooth(p("baseRadiusMm"), p("baseHalfAngleRad")), p("teeth")),
    ),
  );
}

export function flexspline(): Shape {
  return toothedDisc("flexspline");
}

export function circularSpline(): Shape {
  return subtract(circle(param("circularSpline.outsideRadiusMm")), toothedDisc("circularSpline"));
}

export function gearParams(design: Involute): Params {
  const values: Record<string, number> = {};
  for (const gear of ["flexspline", "circularSpline"] as const) {
    const g = design[gear];
    const a = (g.pressureAngleDeg * Math.PI) / 180;
    values[`${gear}.teeth`] = g.teeth;
    values[`${gear}.innerRadiusMm`] = Math.min(g.tipDiameterMm, g.rootDiameterMm) / 2;
    values[`${gear}.outerRadiusMm`] = Math.max(g.tipDiameterMm, g.rootDiameterMm) / 2;
    values[`${gear}.baseRadiusMm`] = (g.teeth * g.moduleMm * Math.cos(a)) / 2;
    values[`${gear}.baseHalfAngleRad`] = Math.PI / (2 * g.teeth) + Math.tan(a) - a;
  }
  values["circularSpline.outsideRadiusMm"] = design.circularSpline.outsideDiameterMm / 2;
  return values;
}
