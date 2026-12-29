// A tooth made from its own motion: each flank advances at half the speed of the tooth, so the two gears' flanks
// touch all along it. The reasoning is in docs/flex-spline-geometry.md; § As built has the details.
import type { Params } from "../../../sdf/graph.ts";
import { param, valueRef, type Shape, type Value } from "../../../sdf/shape.ts";
import { circle, intersection, polarRepeat, rotate, subtract } from "../../../sdf/shapes.ts";
import { alongEllipse } from "./flex-path.ts";
import { flexPath, pitchCurveParams, toothPose, wallInside } from "./flexed.ts";

export interface HalfPathDesign {
  readonly teeth: number; // of the flexspline, even; the ring has two more
  readonly displacement: number; // of the wall at the major axis, in modules
  readonly contactEndDeg: number; // arc from the major axis
  readonly engagement: number; // how far seated teeth reach past each other, in modules
  readonly clearanceMm: number; // between flanks that would otherwise touch
  readonly wallMm: number; // under the teeth
  readonly wheelTipMm: number; // no hollow is tighter
}

export const proposedTooth: HalfPathDesign = {
  teeth: 72,
  displacement: 0.75,
  contactEndDeg: 45,
  engagement: 1.2,
  clearanceMm: 0.03,
  wallMm: 0.8,
  wheelTipMm: 0.3,
};

const PITCH_RADIUS_MM = 36; // where the flexspline's working flanks start
const ROOT_CLEARANCE = 0.15; // beyond the other gear's tips, in modules
const RIM_MM = 1.75; // of the ring, outside its roots
const DEGREE = 4; // of the polynomial that stands for a flank

// --- shapes ---

type Gear = "flexTooth" | "ringTooth";

function toothValue(gear: Gear): (name: string) => Value {
  return (name) => param(`${gear}.${name}`);
}

// A tooth that points along +x, symmetrical about the x axis: a flank, a straight run down to the root and a round tip.
function profiledTooth(gear: Gear): Shape {
  const value = toothValue(gear);
  return {
    lower(p, g) {
      const v = (name: string) => valueRef(value(name), g);
      const zero = g.constant(0);
      const y = g.max(p.y, g.sub(zero, p.y));
      const along = g.sub(p.x, v("startMm"));
      const u = g.min(g.max(g.div(along, v("lengthMm")), zero), g.constant(1));
      let half = v(`c${DEGREE}`);
      let slope = zero;
      for (let i = DEGREE - 1; i >= 0; i--) { // Horner, for the polynomial and its derivative
        slope = g.add(g.mul(slope, u), half);
        half = g.add(g.mul(half, u), v(`c${i}`));
      }
      slope = g.div(slope, v("lengthMm"));
      half = g.add(half, g.mul(v("startSlope"), g.min(along, zero))); // carry on straight, past both ends
      half = g.add(half, g.mul(v("endSlope"), g.max(g.sub(along, v("lengthMm")), zero)));
      const flank = g.div(g.sub(y, half), g.sqrt(g.add(g.constant(1), g.mul(slope, slope))));
      const below = g.max(g.add(flank, v("insetMm")), g.sub(along, v("lengthMm")));
      const dx = g.max(g.sub(p.x, v("tipXMm")), zero);
      const dy = g.max(g.sub(y, v("tipYMm")), zero);
      const tip = g.sub(g.sqrt(g.add(g.mul(dx, dx), g.mul(dy, dy))), g.sub(v("tipRadiusMm"), v("insetMm")));
      return g.min(below, tip);
    },
  };
}

// The union of a tooth and the floor it stands on, with an arc in the corner. sinFlank is the sine of the flank angle there.
function filletedUnion(tooth: Shape, floor: Shape, radiusMm: Value, sinFlank: Value): Shape {
  return {
    lower(p, g) {
      const zero = g.constant(0);
      const r = valueRef(radiusMm, g);
      const k = valueRef(sinFlank, g);
      const a = tooth.lower(p, g);
      const b = floor.lower(p, g);
      const v = g.sub(r, b);
      const u = g.max(g.max(g.sub(r, a), g.mul(k, v)), zero);
      const across = g.div(g.max(g.sub(v, g.mul(k, u)), zero), g.sqrt(g.sub(g.constant(1), g.mul(k, k))));
      return g.sub(g.max(r, g.min(a, b)), g.sqrt(g.add(g.mul(u, u), g.mul(across, across))));
    },
  };
}

// An ellipse whose distance is right near its outline, which a fillet needs.
function rootEllipse(semiMajorMm: Value, semiMinorMm: Value): Shape {
  return {
    lower(p, g) {
      const a = valueRef(semiMajorMm, g);
      const b = valueRef(semiMinorMm, g);
      const u = g.div(p.x, a);
      const v = g.div(p.y, b);
      const q = g.sqrt(g.add(g.mul(u, u), g.mul(v, v)));
      const nx = g.div(u, a);
      const ny = g.div(v, b);
      const slope = g.sqrt(g.add(g.mul(nx, nx), g.mul(ny, ny)));
      // The floor keeps the centre, where q and slope are both 0, finite.
      return g.div(g.mul(q, g.sub(q, g.constant(1))), g.max(slope, g.constant(1e-6)));
    },
  };
}

function outsideCircle(radiusMm: Value): Shape {
  const inside = circle(radiusMm);
  return { lower: (p, g) => g.sub(g.constant(0), inside.lower(p, g)) };
}

function pointingInwards(child: Shape): Shape {
  return { lower: (p, g) => child.lower({ x: g.sub(g.constant(0), p.x), y: p.y }, g) };
}

export function halfPathFlexspline(): Shape {
  const f = toothValue("flexTooth");
  const teeth = alongEllipse(profiledTooth("flexTooth"), flexPath, param("flexspline.teeth"), param("flex.phase"));
  const outside = filletedUnion(teeth, rootEllipse(param("flex.rootMajorMm"), param("flex.rootMinorMm")), f("filletMm"), f("sinStart"));
  return rotate(subtract(outside, wallInside), param("flex.waveAngleRad"));
}

export function halfPathRing(): Shape {
  const r = toothValue("ringTooth");
  const teeth = rotate(polarRepeat(pointingInwards(profiledTooth("ringTooth")), r("count")), r("halfPitchRad"));
  return intersection(
    circle(r("outsideRadiusMm")),
    filletedUnion(teeth, outsideCircle(r("rootRadiusMm")), r("filletMm"), r("sinStart")),
  );
}

// --- the design worked out as parameters ---

// The wave generator turned by an angle. The ring has two teeth more than the flexspline, so a turn moves it back by two.
export function waveAngleParams(teeth: number, angleRad: number): Params {
  return { "flex.waveAngleRad": angleRad, "flex.phase": ((teeth + 2) * angleRad) / (2 * Math.PI) };
}

interface Vec { readonly x: number; readonly y: number }

// Half the thickness of a tooth against the distance along it, as a polynomial through points of the flank.
function fitFlank(points: readonly Vec[]): { startMm: number; lengthMm: number; c: number[] } {
  const startMm = points[0].x;
  const lengthMm = points[points.length - 1].x - startMm;
  const us = points.map((p) => (p.x - startMm) / lengthMm);
  const nodes = Array.from({ length: DEGREE + 1 }, (_, i) => {
    const target = (1 - Math.cos((Math.PI * i) / DEGREE)) / 2;
    return us.reduce((best, u, j) => (Math.abs(u - target) < Math.abs(us[best] - target) ? j : best), 0);
  });
  // Newton's divided differences, then multiplied out.
  const x = nodes.map((j) => us[j]);
  const d = nodes.map((j) => points[j].y);
  for (let k = 1; k <= DEGREE; k++) for (let i = DEGREE; i >= k; i--) d[i] = (d[i] - d[i - 1]) / (x[i] - x[i - k]);
  let c = [d[DEGREE]];
  for (let i = DEGREE - 1; i >= 0; i--) {
    const next = [0, ...c];
    c.forEach((value, j) => { next[j] -= value * x[i]; });
    next[0] += d[i];
    c = next;
  }
  return { startMm, lengthMm, c };
}

function toothParams(gear: Gear, points: readonly Vec[], tipMm: number, insetMm: number): Record<string, number> {
  const { startMm, lengthMm, c } = fitFlank(points);
  const startSlope = c[1] / lengthMm;
  const endSlope = c.reduce((sum, value, i) => sum + i * value, 0) / lengthMm;
  const end = { x: startMm + lengthMm, y: c.reduce((sum, value) => sum + value, 0) };
  const sin = -endSlope / Math.hypot(1, endSlope); // of the flank angle where the tip begins
  const cos = 1 / Math.hypot(1, endSlope);
  const tipRadiusMm = Math.min(tipMm / (1 - sin), end.y / cos);
  return {
    [`${gear}.startMm`]: startMm,
    [`${gear}.lengthMm`]: lengthMm,
    ...Object.fromEntries(c.map((value, i) => [`${gear}.c${i}`, value])),
    [`${gear}.startSlope`]: startSlope,
    [`${gear}.endSlope`]: endSlope,
    [`${gear}.sinStart`]: -startSlope / Math.hypot(1, startSlope),
    [`${gear}.tipXMm`]: end.x - tipRadiusMm * sin,
    [`${gear}.tipYMm`]: end.y - tipRadiusMm * cos,
    [`${gear}.tipRadiusMm`]: tipRadiusMm,
    [`${gear}.insetMm`]: insetMm,
  };
}

// The largest fillet that fits between two teeth, given half the width of the gap where the flank starts.
function largestFillet(params: Record<string, number>, gear: Gear, halfGapMm: number, depthMm: number): number {
  const angle = Math.asin(params[`${gear}.sinStart`]);
  const halfFloor = halfGapMm + params[`${gear}.insetMm`] / Math.cos(angle) - depthMm * Math.tan(angle);
  return Math.max(0, halfFloor / Math.tan((Math.PI / 2 - angle) / 2));
}

export interface HalfPathTooth {
  readonly params: Params; // everything that doesn't depend on the wave generator's angle
  readonly toothMm: number; // from the pitch curve to where the flank starts
  readonly moduleMm: number;
  readonly displacementMm: number;
  readonly contactStartDeg: number;
  readonly smallestFlankDeg: number;
  readonly bendingStrain: number;
  readonly largestWheelTipMm: number; // that still reaches the bottom of the flexspline's gaps
}

export function halfPathTooth(design: HalfPathDesign): HalfPathTooth {
  const teeth = 2 * Math.round(design.teeth / 2);
  const moduleMm = (2 * PITCH_RADIUS_MM) / teeth;
  const w = design.displacement * moduleMm;
  const outOfGap = (rad: number) => w * (1 - Math.cos(2 * rad));

  // Depths, from the simple formulas: only the flanks need the exact motion.
  const startOut = w * (1 - Math.min(1, design.displacement));
  const endOut = outOfGap((design.contactEndDeg * Math.PI) / 180);
  const engagedMm = Math.max(design.engagement * moduleMm, endOut + 0.1 * moduleMm);
  const depthMm = (engagedMm + startOut) / 2 + ROOT_CLEARANCE * moduleMm;
  const tipMm = (engagedMm - endOut) / 2;

  // The middle of the wall keeps its length, so that is the curve the teeth ride on.
  const neutralMm = PITCH_RADIUS_MM - depthMm - design.wallMm / 2;
  const toothMm = PITCH_RADIUS_MM - neutralMm;
  const curve = { "flexspline.teeth": teeth, ...pitchCurveParams(neutralMm + w, 2 * Math.PI * neutralMm) };
  const A = curve["flex.semiMajorMm"];
  const B = curve["flex.semiMinorMm"];

  // Where tooth 0 is when it is at an arc angle from the major axis. The ring's gap for it is on +x.
  const poseAt = (arcRad: number) => toothPose({ ...curve, ...waveAngleParams(teeth, (-arcRad * teeth) / (teeth + 2)) }, 0);
  const toRing = (arcRad: number, p: Vec): Vec => {
    const pose = poseAt(arcRad);
    const c = Math.cos(pose.normalRad);
    const s = Math.sin(pose.normalRad);
    return { x: pose.xMm + c * p.x - s * p.y, y: pose.yMm + s * p.x + c * p.y };
  };
  const toTooth = (arcRad: number, p: Vec): Vec => {
    const pose = poseAt(arcRad);
    const c = Math.cos(pose.normalRad);
    const s = Math.sin(pose.normalRad);
    const dx = p.x - pose.xMm;
    const dy = p.y - pose.yMm;
    return { x: c * dx + s * dy, y: c * dy - s * dx };
  };
  // The velocity of the tooth's material that currently sits at a point of the ring, in mm per radian of arc. Includes the tilt.
  const velocity = (arcRad: number, at: Vec): Vec => {
    const h = 1e-4;
    const before = poseAt(arcRad - h);
    const after = poseAt(arcRad + h);
    const now = poseAt(arcRad);
    const turn = (after.normalRad - before.normalRad) / (2 * h);
    return {
      x: (after.xMm - before.xMm) / (2 * h) - turn * (at.y - now.yMm),
      y: (after.yMm - before.yMm) / (2 * h) + turn * (at.x - now.xMm),
    };
  };
  const flankAngle = (arcRad: number, at: Vec) => {
    const v = velocity(arcRad, at);
    return Math.atan2(v.y, -v.x);
  };

  // Contact starts where the path is steepest: a flank can't follow it any closer to the seat.
  const guess: Vec = { x: toothMm, y: (Math.PI * moduleMm) / 4 };
  const latest = design.contactEndDeg - 5;
  let startDeg = latest;
  let smallest = Infinity;
  for (let deg = 0.5; deg <= latest; deg += 0.25) {
    const arc = (deg * Math.PI) / 180;
    const angle = flankAngle(arc, toRing(arc, guess));
    if (angle < 0.03) smallest = Infinity; // with a large displacement the path first swings back: start after that
    else if (angle < smallest) {
      smallest = angle;
      startDeg = deg;
    }
  }
  const start = (startDeg * Math.PI) / 180;
  const end = (design.contactEndDeg * Math.PI) / 180;

  // Teeth are as thick as the ring's, where their flanks start.
  const centre = toRing(start, { x: toothMm, y: 0 });
  const halfThickMm = ((Math.PI * centre.x) / (teeth + 2) - centre.y) / 2;

  // Follow the point of contact: it advances along the ring at half the tooth's velocity, and along the tooth at minus half.
  const STEPS = 60;
  const h = (end - start) / STEPS;
  let contact = toRing(start, { x: toothMm, y: halfThickMm });
  const flexPoints: Vec[] = [];
  const ringPoints: Vec[] = [];
  const halfPitchRad = Math.PI / (teeth + 2);
  for (let i = 0; i <= STEPS; i++) {
    const arc = start + i * h;
    flexPoints.push(toTooth(arc, contact));
    const c = Math.cos(halfPitchRad);
    const s = Math.sin(halfPitchRad);
    ringPoints.push({ x: -(c * contact.x + s * contact.y), y: s * contact.x - c * contact.y }); // in the ring tooth's frame
    const v1 = velocity(arc, contact);
    const v2 = velocity(arc + h / 2, { x: contact.x + (h / 4) * v1.x, y: contact.y + (h / 4) * v1.y });
    contact = { x: contact.x + (h / 2) * v2.x, y: contact.y + (h / 2) * v2.y };
  }

  const params: Record<string, number> = {
    ...curve,
    ...toothParams("flexTooth", flexPoints, tipMm, design.clearanceMm / 2),
    ...toothParams("ringTooth", ringPoints, tipMm, design.clearanceMm / 2),
  };
  const ringRootMm = -ringPoints[0].x + depthMm;
  const largestWheelTipMm = largestFillet(params, "flexTooth", (Math.PI * PITCH_RADIUS_MM) / teeth - flexPoints[0].y, depthMm);
  const largestRingFillet = largestFillet(params, "ringTooth", halfPitchRad * -ringPoints[0].x - ringPoints[0].y, depthMm);
  Object.assign(params, {
    "flexTooth.filletMm": Math.min(design.wheelTipMm, largestWheelTipMm),
    "ringTooth.filletMm": Math.min(design.wheelTipMm, largestRingFillet),
    "ringTooth.count": teeth + 2,
    "ringTooth.halfPitchRad": halfPitchRad,
    "ringTooth.rootRadiusMm": ringRootMm,
    "ringTooth.outsideRadiusMm": ringRootMm + RIM_MM,
    "flex.rootMajorMm": A + design.wallMm / 2,
    "flex.rootMinorMm": B + design.wallMm / 2,
    "flex.wallMajorMm": A - design.wallMm / 2,
    "flex.wallMinorMm": B - design.wallMm / 2,
  });
  return {
    params,
    toothMm,
    moduleMm,
    displacementMm: w,
    contactStartDeg: startDeg,
    smallestFlankDeg: (Math.asin(params["flexTooth.sinStart"]) * 180) / Math.PI,
    bendingStrain: (1.5 * w * design.wallMm) / neutralMm ** 2,
    largestWheelTipMm,
  };
}
