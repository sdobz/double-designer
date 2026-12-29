// The involute tooth, before it is cut to a tip and a root.
import { valueRef, type Shape, type Value } from "../../../sdf/shape.ts";

// The region between two mirrored involutes of the base circle, centred on +x.
export function involuteTooth(baseRadiusMm: Value, baseHalfAngleRad: Value): Shape {
  return {
    lower(p, g) {
      const rb = valueRef(baseRadiusMm, g);
      const half = valueRef(baseHalfAngleRad, g);
      const t = g.sqrt(g.max(g.sub(g.add(g.mul(p.x, p.x), g.mul(p.y, p.y)), g.mul(rb, rb)), g.constant(0)));
      const angle = g.atan2(p.y, p.x);
      const absAngle = g.max(angle, g.sub(g.constant(0), angle));
      return g.add(g.sub(g.mul(rb, g.sub(absAngle, half)), g.mul(rb, g.atan2(t, rb))), t);
    },
  };
}
