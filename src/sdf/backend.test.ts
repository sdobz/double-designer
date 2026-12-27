import { describe, expect, it } from "vitest";
import type { Backend } from "./backend.ts";
import { circle, lower, param, translate } from "./geometry.ts";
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
  });
}
