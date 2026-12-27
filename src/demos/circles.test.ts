import { describe, expect, it } from "vitest";
import { compileDiscs, designParams, initialDesign, pickDisc, reduceDesign } from "./circles.ts";
import { typescriptBackend } from "../sdf/typescript.ts";
import type { Field } from "../sdf/backend.ts";

describe("reduceDesign", () => {
  it("moves one disc, leaves the other and the original design unchanged", () => {
    const moved = reduceDesign(initialDesign, { kind: "moveDisc", id: "a", dxMm: 1, dyMm: -2 });

    expect(moved.a.xMm).toBeCloseTo(-5);
    expect(moved.a.yMm).toBeCloseTo(-2);
    expect(moved.a.radiusMm).toBeCloseTo(10);
    expect(moved.b).toEqual(initialDesign.b);
    // the original design is untouched
    expect(initialDesign.a.xMm).toBe(-6);
    expect(initialDesign.a.yMm).toBe(0);
  });

  it("moves the other disc too", () => {
    const moved = reduceDesign(initialDesign, { kind: "moveDisc", id: "b", dxMm: -3, dyMm: 4 });
    expect(moved.b.xMm).toBeCloseTo(3);
    expect(moved.b.yMm).toBeCloseTo(4);
    expect(moved.a).toEqual(initialDesign.a);
  });
});

// initialDesign: a at (-6, 0), b at (6, 0), both radius 10 — they overlap
// where x is between -4 and 4.
describe("pickDisc", () => {
  const programs = compileDiscs(typescriptBackend);
  const fields = {
    a: programs.a.bind(designParams(initialDesign)),
    b: programs.b.bind(designParams(initialDesign)),
  };

  it("finds a", () => {
    expect(pickDisc(fields.a, fields.b, -6, 0)).toBe("a");
  });

  it("finds b", () => {
    expect(pickDisc(fields.a, fields.b, 6, 0)).toBe("b");
  });

  it("prefers b in the overlap", () => {
    expect(pickDisc(fields.a, fields.b, 0, 0)).toBe("b");
    expect(pickDisc(fields.a, fields.b, -2, 0)).toBe("b");
  });

  it("returns null outside both discs", () => {
    expect(pickDisc(fields.a, fields.b, 0, 20)).toBeNull();
    expect(pickDisc(fields.a, fields.b, -30, 0)).toBeNull();
  });
});

describe("moving a disc", () => {
  it("needs only a new bind, not a new compileDiscs", () => {
    const programs = compileDiscs(typescriptBackend);
    let a: Field = programs.a.bind(designParams(initialDesign));
    let b: Field = programs.b.bind(designParams(initialDesign));
    expect(pickDisc(a, b, -6, 0)).toBe("a");

    // move disc a up, then rebind from the same program
    const moved = reduceDesign(initialDesign, { kind: "moveDisc", id: "a", dxMm: 0, dyMm: 20 });
    a = programs.a.bind(designParams(moved));
    b = programs.b.bind(designParams(moved));

    // the new position is picked; the old position is now in neither disc
    expect(pickDisc(a, b, -6, 20)).toBe("a");
    expect(pickDisc(a, b, -6, 0)).toBeNull();
  });
});
