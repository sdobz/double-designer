import { createGraphBuilder, type GraphBuilder, type Ref, type ScalarGraph } from "./scalar.ts";

export type Value = number | { readonly param: string }; // a literal, or a named parameter

interface NodeFields {
  circle: { readonly radiusMm: Value };                                     // centred on the origin
  translate: { readonly child: Node; readonly xMm: Value; readonly yMm: Value };
  union: { readonly a: Node; readonly b: Node };
  intersection: { readonly a: Node; readonly b: Node };
  subtract: { readonly a: Node; readonly b: Node };                         // a without b
  polarRepeat: { readonly child: Node; readonly count: Value };             // copies about the origin; the child sits on +x
  involuteTooth: { readonly baseRadiusMm: Value; readonly baseHalfAngleRad: Value }; // centred on +x, no tip or root
  rotate: { readonly child: Node; readonly angleRad: Value };               // counterclockwise about the origin
  ellipse: { readonly semiMajorMm: Value; readonly semiMinorMm: Value };    // centred on the origin, major axis on x
  alongEllipse: { readonly child: Node; readonly path: EllipsePath; readonly count: Value; readonly phase: Value };
}
interface EllipsePath { // an ellipse, with the series that turn arc length into angle: see mechanism.md
  readonly semiMajorMm: Value;
  readonly semiMinorMm: Value;
  readonly toArc: Value;
  readonly toAngle: readonly [Value, Value, Value];
}
type NodeKind = keyof NodeFields;
type NodeOf<K extends NodeKind> = { [P in K]: { readonly kind: P } & NodeFields[P] }[K];
export type Node = NodeOf<NodeKind>;

export function param(name: string): Value {
  return { param: name };
}

export function circle(radiusMm: Value): Node {
  return { kind: "circle", radiusMm };
}

export function translate(child: Node, xMm: Value, yMm: Value): Node {
  return { kind: "translate", child, xMm, yMm };
}

export function union(a: Node, b: Node): Node {
  return { kind: "union", a, b };
}

export function intersection(a: Node, b: Node): Node {
  return { kind: "intersection", a, b };
}

export function subtract(a: Node, b: Node): Node {
  return { kind: "subtract", a, b };
}

export function polarRepeat(child: Node, count: Value): Node {
  return { kind: "polarRepeat", child, count };
}

export function involuteTooth(baseRadiusMm: Value, baseHalfAngleRad: Value): Node {
  return { kind: "involuteTooth", baseRadiusMm, baseHalfAngleRad };
}

export function rotate(child: Node, angleRad: Value): Node {
  return { kind: "rotate", child, angleRad };
}

export function ellipse(semiMajorMm: Value, semiMinorMm: Value): Node {
  return { kind: "ellipse", semiMajorMm, semiMinorMm };
}

export function alongEllipse(child: Node, path: EllipsePath, count: Value, phase: Value): Node {
  return { kind: "alongEllipse", child, path, count, phase };
}

function valueRef(value: Value, g: GraphBuilder): Ref {
  return typeof value === "number" ? g.constant(value) : g.param(value.param);
}

interface Point { x: Ref; y: Ref }
interface NodeDef<K extends NodeKind> { lower(node: NodeOf<K>, p: Point, g: GraphBuilder): Ref }
const nodes: { [K in NodeKind]: NodeDef<K> } = {
  circle: {
    lower(node, p, g) {
      const r = valueRef(node.radiusMm, g);
      return g.sub(g.sqrt(g.add(g.mul(p.x, p.x), g.mul(p.y, p.y))), r);
    },
  },
  translate: {
    lower(node, p, g) {
      return lowerNode(node.child, {
        x: g.sub(p.x, valueRef(node.xMm, g)),
        y: g.sub(p.y, valueRef(node.yMm, g)),
      }, g);
    },
  },
  union: {
    lower(node, p, g) {
      return g.min(lowerNode(node.a, p, g), lowerNode(node.b, p, g));
    },
  },
  intersection: {
    lower(node, p, g) {
      return g.max(lowerNode(node.a, p, g), lowerNode(node.b, p, g));
    },
  },
  subtract: {
    lower(node, p, g) {
      return g.max(lowerNode(node.a, p, g), g.sub(g.constant(0), lowerNode(node.b, p, g)));
    },
  },
  polarRepeat: {
    lower(node, p, g) {
      const r = g.sqrt(g.add(g.mul(p.x, p.x), g.mul(p.y, p.y)));
      const angle = g.atan2(p.y, p.x);
      const sector = g.div(g.constant(2 * Math.PI), valueRef(node.count, g));
      const folded = g.sub(angle, g.mul(sector, g.floor(g.add(g.div(angle, sector), g.constant(0.5)))));
      return lowerNode(node.child, {
        x: g.mul(r, g.cos(folded)),
        y: g.mul(r, g.sin(folded)),
      }, g);
    },
  },
  involuteTooth: {
    lower(node, p, g) {
      const rb = valueRef(node.baseRadiusMm, g);
      const half = valueRef(node.baseHalfAngleRad, g);
      const t = g.sqrt(g.max(g.sub(g.add(g.mul(p.x, p.x), g.mul(p.y, p.y)), g.mul(rb, rb)), g.constant(0)));
      const angle = g.atan2(p.y, p.x);
      const absAngle = g.max(angle, g.sub(g.constant(0), angle));
      return g.add(g.sub(g.mul(rb, g.sub(absAngle, half)), g.mul(rb, g.atan2(t, rb))), t);
    },
  },
  rotate: {
    lower(node, p, g) {
      const a = valueRef(node.angleRad, g);
      const c = g.cos(a);
      const s = g.sin(a);
      return lowerNode(node.child, {
        x: g.add(g.mul(p.x, c), g.mul(p.y, s)),
        y: g.sub(g.mul(p.y, c), g.mul(p.x, s)),
      }, g);
    },
  },
  ellipse: {
    lower(node, p, g) {
      const a = valueRef(node.semiMajorMm, g);
      const b = valueRef(node.semiMinorMm, g);
      const u = g.div(p.x, a);
      const v = g.div(p.y, b);
      return g.mul(g.sub(g.sqrt(g.add(g.mul(u, u), g.mul(v, v))), g.constant(1)), b);
    },
  },
  alongEllipse: {
    lower(node, p, g) {
      const a = valueRef(node.path.semiMajorMm, g);
      const b = valueRef(node.path.semiMinorMm, g);
      const toArc = valueRef(node.path.toArc, g);
      const toAngle0 = valueRef(node.path.toAngle[0], g);
      const toAngle1 = valueRef(node.path.toAngle[1], g);
      const toAngle2 = valueRef(node.path.toAngle[2], g);
      const guess = g.atan2(g.mul(p.y, a), g.mul(p.x, b));
      const pitch = g.div(g.constant(2 * Math.PI), valueRef(node.count, g));
      const index = g.floor(g.add(
        g.div(g.add(guess, g.mul(toArc, g.sin(g.mul(g.constant(2), guess)))), pitch),
        g.add(valueRef(node.phase, g), g.constant(0.5)),
      ));
      const arc = g.mul(g.sub(index, valueRef(node.phase, g)), pitch);
      const t = g.add(g.add(g.add(arc,
        g.mul(toAngle0, g.sin(g.mul(g.constant(2), arc)))),
        g.mul(toAngle1, g.sin(g.mul(g.constant(4), arc)))),
        g.mul(toAngle2, g.sin(g.mul(g.constant(6), arc))));
      const bcos = g.mul(b, g.cos(t)); // normal x, over len
      const asin = g.mul(a, g.sin(t)); // normal y, over len
      const len = g.sqrt(g.add(g.mul(bcos, bcos), g.mul(asin, asin)));
      const nx = g.div(bcos, len);
      const ny = g.div(asin, len);
      const dx = g.sub(p.x, g.mul(a, g.cos(t))); // point on the curve: (a cos t, b sin t)
      const dy = g.sub(p.y, g.mul(b, g.sin(t)));
      return lowerNode(node.child, {
        x: g.add(g.mul(dx, nx), g.mul(dy, ny)),
        y: g.sub(g.mul(dy, nx), g.mul(dx, ny)),
      }, g);
    },
  },
};

function lowerNode<K extends NodeKind>(node: NodeOf<K>, p: Point, g: GraphBuilder): Ref {
  // The table is exhaustively typed per kind, but the node arrives as the Node
  // union; the per-kind signature is safe. One cast, as the spec allows.
  return nodes[node.kind].lower(node, p, g);
}

export function lower(node: Node): ScalarGraph {
  const g = createGraphBuilder();
  return g.build(lowerNode(node, { x: g.x(), y: g.y() }, g));
}
