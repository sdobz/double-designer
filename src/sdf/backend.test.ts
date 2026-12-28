import { describe, expect, it } from "vitest";
import type { Backend } from "./backend.ts";
import { alongEllipse, circle, ellipse, intersection, involuteTooth, lower, param, polarRepeat, rotate, subtract, translate, union } from "./geometry.ts";
import { typescriptBackend } from "./typescript.ts";

// Every backend joins this list; the suite below runs once per entry.
const backends: [string, Backend][] = [["typescript", typescriptBackend]];

for (const [name, backend] of backends) {
  describe(`backend: ${name}`, () => {
    it("gives the distance to a circle inside, on and outside", () => {
      const f = backend.compile(lower(circle(5))).bind({});
      expect(f(0, 0)).toBe(-5);
      expect(f(3, 4)).toBe(0);
      expect(f(12, 16)).toBe(15);
    });

    it("translates a circle", () => {
      const f = backend.compile(lower(translate(circle(5), param("cx"), param("cy")))).bind({ cx: 10, cy: 0 });
      expect(f(10, 0)).toBe(-5);
      expect(f(13, 4)).toBe(0);
      expect(f(22, 16)).toBe(15);
    });

    it("adds nested translates up", () => {
      const f = backend.compile(lower(translate(translate(circle(5), 3, 0), param("x"), 4))).bind({ x: 5 });
      // centre is at (8, 4)
      expect(f(8, 4)).toBe(-5);
      expect(f(8, 9)).toBe(0);
      expect(f(13, 16)).toBe(8);
    });

    it("binds two parameter sets to one program", () => {
      const program = backend.compile(lower(translate(circle(param("r")), param("cx"), param("cy"))));
      const inner = program.bind({ r: 5, cx: 0, cy: 0 });
      const outer = program.bind({ r: 10, cx: 50, cy: 0 });
      expect(inner(0, 0)).toBe(-5);
      expect(inner(50, 0)).toBe(45);
      expect(outer(50, 0)).toBe(-10);
      expect(outer(0, 0)).toBe(40);
      // still independent afterwards
      expect(inner(0, 0)).toBe(-5);
      expect(outer(50, 0)).toBe(-10);
    });

    it("handles a parameter name with a quote and a dot", () => {
      const name = "disc 'a'.xMm";
      const f = backend.compile(lower(translate(circle(5), param(name), 0))).bind({ [name]: 4 });
      expect(f(4, 0)).toBe(-5);
      expect(f(9, 0)).toBe(0);
      expect(f(19, 0)).toBe(10);
    });

    it("throws on a missing parameter", () => {
      const program = backend.compile(lower(circle(param("r"))));
      expect(() => program.bind({})).toThrow(new Error("missing parameter: r"));
    });

    it("unions two overlapping circles", () => {
      const f = backend.compile(lower(union(circle(5), translate(circle(5), 6, 0)))).bind({});
      expect(f(3, 0)).toBeCloseTo(-2, 9); // inside both
      expect(f(0, 0)).toBeCloseTo(-5, 9); // inside a only
      expect(f(12, 0)).toBeCloseTo(1, 9); // inside b only
      expect(f(20, 0)).toBeCloseTo(9, 9); // outside both
    });

    it("intersects two overlapping circles", () => {
      const f = backend.compile(lower(intersection(circle(5), translate(circle(5), 6, 0)))).bind({});
      expect(f(3, 0)).toBeCloseTo(-2, 9); // inside both
      expect(f(0, 0)).toBeCloseTo(1, 9); // inside a only
      expect(f(12, 0)).toBeCloseTo(7, 9); // inside b only
      expect(f(20, 0)).toBeCloseTo(15, 9); // outside both
    });

    it("subtracts one overlapping circle from another", () => {
      const f = backend.compile(lower(subtract(circle(5), translate(circle(5), 6, 0)))).bind({});
      expect(f(3, 0)).toBeCloseTo(2, 9); // inside both (cut away by b)
      expect(f(0, 0)).toBeCloseTo(-1, 9); // inside a only (1mm from b's edge)
      expect(f(12, 0)).toBeCloseTo(7, 9); // inside b only
      expect(f(20, 0)).toBeCloseTo(15, 9); // outside both
    });

    it("rotates a translated circle counterclockwise", () => {
      const f = backend.compile(lower(rotate(translate(circle(5), 10, 0), param("a")))).bind({ a: 0.8 });
      // the circle centre moved to angle 0.8 counterclockwise from (10, 0)
      expect(f(10 * Math.cos(0.8), 10 * Math.sin(0.8))).toBeCloseTo(-5, 9);
      expect(f(10, 0)).toBeGreaterThan(0);
    });

    it("gives the signed distance to an ellipse", () => {
      const f = backend.compile(lower(ellipse(5, 3))).bind({});
      expect(f(5, 0)).toBeCloseTo(0, 9);
      expect(f(0, 3)).toBeCloseTo(0, 9);
      expect(f(0, 0)).toBeLessThan(0);
      expect(f(10, 0)).toBeGreaterThan(0);
    });

    it("places alongEllipse copies at equal angles, shifted by half a pitch", () => {
      const path = { semiMajorMm: 10, semiMinorMm: 10, toArc: 0, toAngle: [0, 0, 0] as const };
      const f = backend.compile(lower(alongEllipse(circle(2), path, 8, 0))).bind({});
      for (let k = 0; k < 8; k++) {
        const a = (k * Math.PI) / 4;
        expect(f(10 * Math.cos(a), 10 * Math.sin(a))).toBeCloseTo(-2, 9);
      }
      expect(f(10 * Math.cos(Math.PI / 8), 10 * Math.sin(Math.PI / 8))).toBeGreaterThan(0);
      const half = backend.compile(lower(alongEllipse(circle(2), path, 8, 0.5))).bind({});
      expect(half(10 * Math.cos(Math.PI / 8), 10 * Math.sin(Math.PI / 8))).toBeCloseTo(-2, 9);
      expect(half(10, 0)).toBeGreaterThan(0);
    });

    it("points the alongEllipse child's +x outward and +y counterclockwise", () => {
      const path = { semiMajorMm: 10, semiMinorMm: 10, toArc: 0, toAngle: [0, 0, 0] as const };
      const outward = backend.compile(lower(alongEllipse(translate(circle(2), 4, 0), path, 1, 0))).bind({});
      expect(outward(14, 0)).toBeCloseTo(-2, 9);
      expect(outward(6, 0)).toBeGreaterThan(0);
      const sideways = backend.compile(lower(alongEllipse(translate(circle(2), 0, 4), path, 1, 0))).bind({});
      expect(sideways(10, 4)).toBeCloseTo(-2, 9);
      expect(sideways(10, -4)).toBeGreaterThan(0);
    });

    it("repeats a translated circle sixfold about the origin", () => {
      const f = backend.compile(lower(polarRepeat(translate(circle(5), 10, 0), 6))).bind({});
      const r = Math.hypot(11, 4);
      const angle = Math.atan2(4, 11);
      const expected = Math.hypot(11 - 10, 4) - 5; // (11, 4) folds onto the child
      expect(f(11, 4)).toBeCloseTo(expected, 9);
      for (let k = 1; k < 6; k++) {
        const a = angle + (k * Math.PI) / 3;
        expect(f(r * Math.cos(a), r * Math.sin(a))).toBeCloseTo(expected, 9);
      }
    });

    it("polarRepeats with the count as a parameter", () => {
      const program = backend.compile(lower(polarRepeat(translate(circle(5), 10, 0), param("n"))));
      const r3 = program.bind({ n: 3 });
      const r4 = program.bind({ n: 4 });
      const r = Math.hypot(11, 4);
      const angle = Math.atan2(4, 11);
      const v3 = r3(11, 4);
      for (const k of [1, 2]) {
        const a = angle + (k * 2 * Math.PI) / 3;
        expect(r3(r * Math.cos(a), r * Math.sin(a))).toBeCloseTo(v3, 9);
      }
      const v4 = r4(11, 4);
      for (const k of [1, 2, 3]) {
        const a = angle + (k * Math.PI) / 2;
        expect(r4(r * Math.cos(a), r * Math.sin(a))).toBeCloseTo(v4, 9);
      }
      // the two counts really differ: at 50 degrees the sectors fold differently
      const a50 = (50 * Math.PI) / 180;
      const x50 = 11 * Math.cos(a50);
      const y50 = 11 * Math.sin(a50);
      expect(r3(x50, y50)).not.toBeCloseTo(r4(x50, y50), 9);
    });

    it("measures the involute flank by its signed distance", () => {
      const rb = 10;
      const h = 0.7;
      const f = backend.compile(lower(involuteTooth(rb, h))).bind({});
      for (const u of [0.1, 0.2, 0.3, 0.4, 0.5]) {
        for (const d of [-0.1, 0, 0.1]) {
          const phi = h - u;
          const s = rb * u + d;
          const x = rb * Math.cos(phi) - s * Math.sin(phi);
          const y = rb * Math.sin(phi) + s * Math.cos(phi);
          expect(f(x, y)).toBeCloseTo(d, 9);
          expect(f(x, -y)).toBeCloseTo(d, 9);
        }
      }
    });
  });
}
