import { describe, expect, it } from "vitest";
import { constantPerDrawing, createGraphBuilder } from "./graph.ts";

describe("scalar graph", () => {
  it("shares a Ref for identical ops", () => {
    const g = createGraphBuilder();
    const x = g.x();
    expect(g.x()).toBe(x);
    expect(g.y()).not.toBe(x);

    const xx = g.mul(x, x);
    expect(g.mul(g.x(), g.x())).toBe(xx);

    const five = g.constant(5);
    expect(g.constant(5)).toBe(five);
    expect(g.constant(6)).not.toBe(five);

    const r = g.param("r");
    expect(g.param("r")).toBe(r);
    expect(g.param("s")).not.toBe(r);

    expect(g.sqrt(xx)).toBe(g.sqrt(xx));
    expect(g.add(x, g.y())).not.toBe(g.add(g.y(), x));
  });

  it("only refers to earlier ops", () => {
    const g = createGraphBuilder();
    const x = g.x();
    const y = g.y();
    const out = g.sub(g.sqrt(g.add(g.mul(x, x), g.mul(y, y))), g.constant(5));
    const graph = g.build(out);

    graph.ops.forEach((op, i) => {
      if (op.kind === "add" || op.kind === "sub" || op.kind === "mul") {
        expect(op.a, `op ${i} a`).toBeLessThan(i);
        expect(op.b, `op ${i} b`).toBeLessThan(i);
      }
      if (op.kind === "sqrt") {
        expect(op.a, `op ${i} a`).toBeLessThan(i);
      }
    });
    expect(graph.ops[graph.output].kind).toBe("sub");
  });

  it("survives JSON round-trip", () => {
    const g = createGraphBuilder();
    const x = g.x();
    const out = g.add(x, g.param("r"));
    const graph = g.build(out);
    expect(JSON.parse(JSON.stringify(graph))).toEqual(graph);
  });

  it("throws on a non-finite constant", () => {
    const g = createGraphBuilder();
    expect(() => g.constant(NaN)).toThrow(RangeError);
    expect(() => g.constant(NaN)).toThrow("constant must be finite: NaN");
    expect(() => g.constant(Infinity)).toThrow(RangeError);
    expect(() => g.constant(-Infinity)).toThrow(RangeError);
  });
});

describe("constantPerDrawing", () => {
  it("is false for x, y and everything worked out from them", () => {
    const g = createGraphBuilder();
    const x = g.x();
    const r = g.param("r");
    const scaled = g.sqrt(g.mul(r, g.constant(2)));
    const graph = g.build(g.sub(x, scaled));
    const constant = constantPerDrawing(graph);
    expect(constant[x]).toBe(false);
    expect(constant[r]).toBe(true);
    expect(constant[scaled]).toBe(true);
    expect(constant[graph.output]).toBe(false);
  });
});
