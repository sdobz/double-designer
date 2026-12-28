export type Ref = number; // index into ScalarGraph.ops

interface OpFields {
  x: {};
  y: {};
  constant: { value: number };
  param: { name: string };
  add: { a: Ref; b: Ref };
  sub: { a: Ref; b: Ref };
  mul: { a: Ref; b: Ref };
  div: { a: Ref; b: Ref };
  min: { a: Ref; b: Ref };
  max: { a: Ref; b: Ref };
  atan2: { a: Ref; b: Ref }; // a is y, b is x; result in -π ... π
  sqrt: { a: Ref };
  floor: { a: Ref };
  sin: { a: Ref };
  cos: { a: Ref };
}
export type OpKind = keyof OpFields;
export type OpOf<K extends OpKind> = { [P in K]: { kind: P } & OpFields[P] }[K];
type ScalarOp = OpOf<OpKind>;

export interface ScalarGraph { readonly ops: readonly ScalarOp[]; readonly output: Ref }

export type Params = Readonly<Record<string, number>>; // a value for every `param` op, by name

export interface GraphBuilder {
  x(): Ref;
  y(): Ref;
  constant(value: number): Ref; // throws RangeError("constant must be finite: <value>")
  param(name: string): Ref;
  add(a: Ref, b: Ref): Ref;
  sub(a: Ref, b: Ref): Ref;
  mul(a: Ref, b: Ref): Ref;
  div(a: Ref, b: Ref): Ref;
  min(a: Ref, b: Ref): Ref;
  max(a: Ref, b: Ref): Ref;
  atan2(y: Ref, x: Ref): Ref;
  sqrt(a: Ref): Ref;
  floor(a: Ref): Ref;
  sin(a: Ref): Ref;
  cos(a: Ref): Ref;
  build(output: Ref): ScalarGraph;
}

export function createGraphBuilder(): GraphBuilder {
  const ops: ScalarOp[] = [];
  const index = new Map<string, Ref>();

  const addOp = (op: ScalarOp): Ref => {
    const key = JSON.stringify(op);
    const existing = index.get(key);
    if (existing !== undefined) return existing;
    index.set(key, ops.length);
    ops.push(op);
    return ops.length - 1;
  };

  return {
    x: () => addOp({ kind: "x" }),
    y: () => addOp({ kind: "y" }),
    constant(value: number): Ref {
      if (!Number.isFinite(value)) throw new RangeError(`constant must be finite: ${value}`);
      return addOp({ kind: "constant", value });
    },
    param(name: string): Ref {
      return addOp({ kind: "param", name });
    },
    add: (a, b) => addOp({ kind: "add", a, b }),
    sub: (a, b) => addOp({ kind: "sub", a, b }),
    mul: (a, b) => addOp({ kind: "mul", a, b }),
    div: (a, b) => addOp({ kind: "div", a, b }),
    min: (a, b) => addOp({ kind: "min", a, b }),
    max: (a, b) => addOp({ kind: "max", a, b }),
    atan2: (y, x) => addOp({ kind: "atan2", a: y, b: x }),
    sqrt: (a) => addOp({ kind: "sqrt", a }),
    floor: (a) => addOp({ kind: "floor", a }),
    sin: (a) => addOp({ kind: "sin", a }),
    cos: (a) => addOp({ kind: "cos", a }),
    build(output: Ref): ScalarGraph {
      if (output < 0 || output >= ops.length) {
        throw new RangeError(`output ${output} is not a ref into this graph`);
      }
      return { ops: [...ops], output };
    },
  };
}

// For each op, whether it is the same at every point: a constant, a parameter, or worked out from those alone.
export function constantPerDrawing(graph: ScalarGraph): readonly boolean[] {
  const constant: boolean[] = [];
  for (const op of graph.ops) {
    const inputs = "b" in op ? [op.a, op.b] : "a" in op ? [op.a] : [];
    constant.push(op.kind !== "x" && op.kind !== "y" && inputs.every((ref) => constant[ref]));
  }
  return constant;
}
