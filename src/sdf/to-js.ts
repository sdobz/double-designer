// Runs a scalar graph as JavaScript, in 64-bit. This is the reference: tests, measurement and picking use it.
import type { OpKind, OpOf, Params, ScalarGraph, ScalarOp } from "./graph.ts";

export type Field = (xMm: number, yMm: number) => number; // negative inside
export interface Program { bind(params: Params): Field } // cheap; call it whenever a parameter changes

// One table holds the scope and JavaScript expression for each op kind;
// jsOf dispatches into it without a cast, as geometry.ts does in lowerNode.
interface OpDef<K extends OpKind> {
  scope: "bind" | "point";
  js(op: OpOf<K>): string;
}
const ops: { [K in OpKind]: OpDef<K> } = {
  x: { scope: "point", js: () => "x" },
  y: { scope: "point", js: () => "y" },
  constant: { scope: "bind", js: (op) => String(op.value) },
  param: { scope: "bind", js: (op) => `p[${JSON.stringify(op.name)}]` },
  add: { scope: "point", js: (op) => `(v${op.a} + v${op.b})` },
  sub: { scope: "point", js: (op) => `(v${op.a} - v${op.b})` },
  mul: { scope: "point", js: (op) => `(v${op.a} * v${op.b})` },
  div: { scope: "point", js: (op) => `(v${op.a} / v${op.b})` },
  min: { scope: "point", js: (op) => `Math.min(v${op.a}, v${op.b})` },
  max: { scope: "point", js: (op) => `Math.max(v${op.a}, v${op.b})` },
  atan2: { scope: "point", js: (op) => `Math.atan2(v${op.a}, v${op.b})` },
  sqrt: { scope: "point", js: (op) => `Math.sqrt(v${op.a})` },
  floor: { scope: "point", js: (op) => `Math.floor(v${op.a})` },
  sin: { scope: "point", js: (op) => `Math.sin(v${op.a})` },
  cos: { scope: "point", js: (op) => `Math.cos(v${op.a})` },
};

function scopeOf(op: ScalarOp): "bind" | "point" {
  return ops[op.kind].scope;
}
function jsOf<K extends OpKind>(op: OpOf<K>): string {
  return ops[op.kind].js(op);
}

// Slow; call it once per shape.
export function toJs(graph: ScalarGraph): Program {
  const paramNames: string[] = [];
  const bindLines: string[] = [];
  const pointLines: string[] = [];
  graph.ops.forEach((op, i) => {
    if (op.kind === "param") paramNames.push(op.name);
    const line = `const v${i} = ${jsOf(op)};`;
    if (scopeOf(op) === "bind") bindLines.push(line);
    else pointLines.push(line);
  });
  const source = [
    "return function (p) {",
    ...bindLines,
    "return function (x, y) {",
    pointLines.join(" "),
    `return v${graph.output};`,
    "};",
    "};",
  ].join("\n");
  const factory = new Function(source);
  return {
    bind(params: Params): Field {
      for (const name of paramNames) {
        if (!(name in params)) throw new Error(`missing parameter: ${name}`);
      }
      return factory()(params);
    },
  };
}
