export type Ref = number; // index into ScalarGraph.ops

interface OpFields {
  x: {};
  y: {};
  constant: { value: number };
  param: { name: string };
  add: { a: Ref; b: Ref };
  sub: { a: Ref; b: Ref };
  mul: { a: Ref; b: Ref };
  sqrt: { a: Ref };
}
export type OpKind = keyof OpFields;
export type OpOf<K extends OpKind> = { [P in K]: { kind: P } & OpFields[P] }[K];
export type ScalarOp = OpOf<OpKind>;

export interface ScalarGraph { readonly ops: readonly ScalarOp[]; readonly output: Ref }

export interface GraphBuilder {
  x(): Ref;
  y(): Ref;
  constant(value: number): Ref; // throws RangeError("constant must be finite: <value>")
  param(name: string): Ref;
  add(a: Ref, b: Ref): Ref;
  sub(a: Ref, b: Ref): Ref;
  mul(a: Ref, b: Ref): Ref;
  sqrt(a: Ref): Ref;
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
    sqrt: (a) => addOp({ kind: "sqrt", a }),
    build(output: Ref): ScalarGraph {
      if (output < 0 || output >= ops.length) {
        throw new RangeError(`output ${output} is not a ref into this graph`);
      }
      return { ops: [...ops], output };
    },
  };
}
