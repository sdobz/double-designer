// Runs a scalar graph as JavaScript, in 64-bit. This is the reference: tests, measurement and picking use it.
import { constantPerDrawing, type OpKind, type OpOf, type Params, type Ref, type ScalarGraph } from "./graph.ts";

export type Field = (xMm: number, yMm: number) => number; // negative inside
export interface Program { bind(params: Params): Field } // cheap; call it whenever a parameter changes

// One JavaScript expression per op kind; jsOf dispatches into the table without a cast.
const ops: { [K in OpKind]: (op: OpOf<K>) => string } = {
  x: () => "x",
  y: () => "y",
  constant: (op) => String(op.value),
  param: (op) => `p[${JSON.stringify(op.name)}]`,
  add: (op) => `(v${op.a} + v${op.b})`,
  sub: (op) => `(v${op.a} - v${op.b})`,
  mul: (op) => `(v${op.a} * v${op.b})`,
  div: (op) => `(v${op.a} / v${op.b})`,
  min: (op) => `Math.min(v${op.a}, v${op.b})`,
  max: (op) => `Math.max(v${op.a}, v${op.b})`,
  atan2: (op) => `Math.atan2(v${op.a}, v${op.b})`,
  sqrt: (op) => `Math.sqrt(v${op.a})`,
  floor: (op) => `Math.floor(v${op.a})`,
  sin: (op) => `Math.sin(v${op.a})`,
  cos: (op) => `Math.cos(v${op.a})`,
};
function jsOf<K extends OpKind>(op: OpOf<K>): string {
  return ops[op.kind](op);
}

// A function of the parameters: runs every op that is constant per drawing, then returns `result`, which can use them.
function overParameters<T>(graph: ScalarGraph, result: string): (params: Params) => T {
  const names = graph.ops.flatMap((op) => (op.kind === "param" ? [op.name] : []));
  const constant = constantPerDrawing(graph);
  const lines = graph.ops.flatMap((op, i) => (constant[i] ? [`const v${i} = ${jsOf(op)};`] : []));
  const run = new Function("p", `${lines.join("\n")}\nreturn ${result};`) as (params: Params) => T;
  return (params) => {
    for (const name of names) {
      if (!(name in params)) throw new Error(`missing parameter: ${name}`);
    }
    return run(params);
  };
}

// Slow; call it once per shape.
export function toJs(graph: ScalarGraph): Program {
  const constant = constantPerDrawing(graph);
  const lines = graph.ops.flatMap((op, i) => (constant[i] ? [] : [`const v${i} = ${jsOf(op)};`]));
  return { bind: overParameters<Field>(graph, `function (x, y) { ${lines.join(" ")} return v${graph.output}; }`) };
}

// The values of ops that are constant per drawing, for a backend that can't work them out as precisely.
export function parameterValues(graph: ScalarGraph, refs: readonly Ref[]): (params: Params) => number[] {
  return overParameters(graph, `[${refs.map((ref) => `v${ref}`).join(", ")}]`);
}
