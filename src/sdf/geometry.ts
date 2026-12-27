import { createGraphBuilder, type GraphBuilder, type Ref, type ScalarGraph } from "./scalar.ts";

export type Value = number | { readonly param: string }; // a literal, or a named parameter

interface NodeFields {
  circle: { readonly radiusMm: Value };                                     // centred on the origin
  translate: { readonly child: Node; readonly xMm: Value; readonly yMm: Value };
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
