// How deep a tooth presses into the ring, and how fast it slides there, for each place on its path and each small turn
// of the ring. Teeth are rigid here; docs/friction.md turns the depth into a force.
import { lower } from "../../../sdf/shape.ts";
import { toJs, type Field } from "../../../sdf/to-js.ts";
import type { GearPair } from "./configuration.ts";
import { toothPose } from "./flexed.ts";

interface Contact {
  readonly depthMm: number; // negative is a gap
  readonly slideMmPerRad: number; // per radian of the motor
}
export type ContactTable = (arcDeg: number, turnMm: number) => Contact; // turnMm is the ring's turn, at its pitch radius

const ARC_STEP_DEG = 1;
const TURN_STEP_MM = 0.01;
export const MAX_TURN_MM = 0.3;
const OUTLINE_STEP_MM = 0.025;

type Vec = readonly [number, number];
interface Box { readonly x0: number; readonly x1: number; readonly halfY: number }

// Points where a grid crosses the outline, each refined by bisection.
function outlinePoints(field: Field, { x0, x1, halfY }: Box): Vec[] {
  const nx = Math.round((x1 - x0) / OUTLINE_STEP_MM);
  const ny = Math.round((2 * halfY) / OUTLINE_STEP_MM);
  const at = (i: number, j: number): Vec => [x0 + i * OUTLINE_STEP_MM, -halfY + j * OUTLINE_STEP_MM];
  const inside = (p: Vec) => field(p[0], p[1]) < 0;
  const points: Vec[] = [];
  const cross = (a: Vec, b: Vec) => {
    const side = inside(a);
    if (inside(b) === side) return;
    let [near, far] = [a, b];
    for (let k = 0; k < 30; k++) {
      const middle: Vec = [(near[0] + far[0]) / 2, (near[1] + far[1]) / 2];
      if (inside(middle) === side) near = middle;
      else far = middle;
    }
    points.push(near);
  };
  for (let i = 0; i <= nx; i++) {
    for (let j = 0; j <= ny; j++) {
      if (i < nx) cross(at(i, j), at(i + 1, j));
      if (j < ny) cross(at(i, j), at(i, j + 1));
    }
  }
  return points;
}

export function contactTable(gears: GearPair): ContactTable {
  const { moduleMm: m, toothMm, ringPitchMm } = gears;
  const poseAt = (arcRad: number) => toothPose(gears.paramsAt(arcRad), 0);
  const ring = toJs(lower(gears.ring)).bind(gears.paramsAt(0));
  const seated = poseAt(0); // on +x, pointing along +x
  const flexspline = toJs(lower(gears.flexspline)).bind(gears.paramsAt(0));
  const tooth: Field = (u, v) => flexspline(seated.xMm + u, seated.yMm + v); // in its own frame a tooth never changes
  const toothBox = { x0: toothMm - 1.3 * m, x1: toothMm + 1.6 * m, halfY: 1.5 * m };
  const toothPoints = outlinePoints(tooth, toothBox);
  const ringPoints = outlinePoints(ring, { x0: ringPitchMm - 1.5 * m, x1: ringPitchMm + 1.2 * m, halfY: 2.4 * m });

  const turns = Math.round(MAX_TURN_MM / TURN_STEP_MM);
  const rows: Contact[][] = [];
  for (let deg = 0; deg <= 90; deg += ARC_STEP_DEG) {
    const arc = (deg * Math.PI) / 180;
    const h = 1e-4;
    const [before, pose, after] = [poseAt(arc - h), poseAt(arc), poseAt(arc + h)];
    // The cup stands still, so teeth pass the wave generator exactly as fast as it turns.
    const rate = (a: number, b: number) => (b - a) / (2 * h);
    const [vx, vy] = [rate(before.xMm, after.xMm), rate(before.yMm, after.yMm)];
    const spin = rate(before.normalRad, after.normalRad);
    const [c, s] = [Math.cos(pose.normalRad), Math.sin(pose.normalRad)];
    const row: Contact[] = [];
    for (let i = -turns; i <= turns; i++) {
      const turn = (i * TURN_STEP_MM) / ringPitchMm;
      const [ct, st] = [Math.cos(turn), Math.sin(turn)];
      const turnedRing: Field = (x, y) => ring(ct * x + st * y, ct * y - st * x);
      let depth = -Infinity;
      let where: Vec = [0, 0];
      const consider = (d: number, x: number, y: number) => {
        if (d > depth) [depth, where] = [d, [x, y]];
      };
      for (const [u, v] of toothPoints) {
        const [x, y] = [pose.xMm + c * u - s * v, pose.yMm + s * u + c * v];
        consider(-turnedRing(x, y), x, y);
      }
      for (const [px, py] of ringPoints) {
        const [x, y] = [ct * px - st * py, st * px + ct * py];
        const [dx, dy] = [x - pose.xMm, y - pose.yMm];
        const [u, v] = [c * dx + s * dy, c * dy - s * dx];
        if (u > toothBox.x0 && Math.abs(v) < toothBox.halfY) consider(-tooth(u, v), x, y);
      }
      // Sliding is the part of the velocity along the surface.
      const [x, y] = where;
      const e = 1e-4;
      const nx = turnedRing(x + e, y) - turnedRing(x - e, y);
      const ny = turnedRing(x, y + e) - turnedRing(x, y - e);
      const length = Math.hypot(nx, ny) || 1;
      const [atX, atY] = [vx - spin * (y - pose.yMm), vy + spin * (x - pose.xMm)];
      row.push({ depthMm: depth, slideMmPerRad: Math.abs(atY * nx - atX * ny) / length });
    }
    rows.push(row);
  }

  return (arcDeg, turnMm) => {
    // The two lobes are alike, and one side of a lobe mirrors the other with the ring turned the other way.
    let deg = ((arcDeg % 180) + 180) % 180;
    let turn = turnMm;
    if (deg > 90) [deg, turn] = [180 - deg, -turn];
    const a = Math.min(deg / ARC_STEP_DEG, rows.length - 1.000001);
    const b = Math.min(Math.max((turn + MAX_TURN_MM) / TURN_STEP_MM, 0), 2 * turns - 0.000001);
    const [i, j] = [Math.floor(a), Math.floor(b)];
    const between = (key: keyof Contact) => {
      const along = (row: Contact[]) => row[j][key] * (1 - (b - j)) + row[j + 1][key] * (b - j);
      return along(rows[i]) * (1 - (a - i)) + along(rows[i + 1]) * (a - i);
    };
    return { depthMm: between("depthMm"), slideMmPerRad: between("slideMmPerRad") };
  };
}
