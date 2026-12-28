// The general shapes, and ways to move and combine any shape. docs/interfaces.md has the formulas.
import { valueRef, type Shape, type Value } from "./shape.ts";

export function circle(radiusMm: Value): Shape { // centred on the origin
  return {
    lower: (p, g) => g.sub(g.sqrt(g.add(g.mul(p.x, p.x), g.mul(p.y, p.y))), valueRef(radiusMm, g)),
  };
}

export function ellipse(semiMajorMm: Value, semiMinorMm: Value): Shape { // centred on the origin, major axis on x
  return {
    lower(p, g) {
      const b = valueRef(semiMinorMm, g);
      const u = g.div(p.x, valueRef(semiMajorMm, g));
      const v = g.div(p.y, b);
      return g.mul(g.sub(g.sqrt(g.add(g.mul(u, u), g.mul(v, v))), g.constant(1)), b);
    },
  };
}

export function translate(child: Shape, xMm: Value, yMm: Value): Shape {
  return {
    lower: (p, g) => child.lower({ x: g.sub(p.x, valueRef(xMm, g)), y: g.sub(p.y, valueRef(yMm, g)) }, g),
  };
}

export function rotate(child: Shape, angleRad: Value): Shape { // counterclockwise about the origin
  return {
    lower(p, g) {
      const a = valueRef(angleRad, g);
      const c = g.cos(a);
      const s = g.sin(a);
      return child.lower({
        x: g.add(g.mul(p.x, c), g.mul(p.y, s)),
        y: g.sub(g.mul(p.y, c), g.mul(p.x, s)),
      }, g);
    },
  };
}

export function union(a: Shape, b: Shape): Shape {
  return { lower: (p, g) => g.min(a.lower(p, g), b.lower(p, g)) };
}

export function intersection(a: Shape, b: Shape): Shape {
  return { lower: (p, g) => g.max(a.lower(p, g), b.lower(p, g)) };
}

export function subtract(a: Shape, b: Shape): Shape { // a without b
  return { lower: (p, g) => g.max(a.lower(p, g), g.sub(g.constant(0), b.lower(p, g))) };
}

export function polarRepeat(child: Shape, count: Value): Shape { // copies about the origin; the child sits on +x
  return {
    lower(p, g) {
      const r = g.sqrt(g.add(g.mul(p.x, p.x), g.mul(p.y, p.y)));
      const angle = g.atan2(p.y, p.x);
      const sector = g.div(g.constant(2 * Math.PI), valueRef(count, g));
      const folded = g.sub(angle, g.mul(sector, g.floor(g.add(g.div(angle, sector), g.constant(0.5)))));
      return child.lower({ x: g.mul(r, g.cos(folded)), y: g.mul(r, g.sin(folded)) }, g);
    },
  };
}
