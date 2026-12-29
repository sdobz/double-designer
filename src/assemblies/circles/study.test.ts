import { describe, expect, it } from "vitest";
import { createPicker } from "../../viewer/pick.ts";
import { circles } from "./study.ts";

// The discs start at (-6, 0) and (6, 0) with radius 10, so they overlap where x is between -4 and 4.
function open() {
  const { scene } = circles.open();
  const picker = createPicker(scene);
  const [a, b] = scene.solids;
  return { a, b, pick: (xMm: number, yMm: number) => picker(scene.params.value, xMm, yMm) };
}

describe("dragging the circles", () => {
  it("picks the disc under the pointer, and the front one in the overlap", () => {
    const { a, b, pick } = open();
    expect(pick(-6, 0)).toBe(a.drag);
    expect(pick(6, 0)).toBe(b.drag);
    expect(pick(0, 0)).toBe(b.drag);
  });

  it("picks nothing outside both", () => {
    const { pick } = open();
    expect(pick(0, 20)).toBeNull();
    expect(pick(-30, 0)).toBeNull();
  });

  it("moves the picked disc and leaves the other", () => {
    const { a, b, pick } = open();
    pick(-6, 0)!(0, 20);
    pick(-6, 20)!(1, 0);
    expect(pick(4, 20)).toBe(a.drag);
    expect(pick(-6, 0)).toBeNull();
    expect(pick(6, 0)).toBe(b.drag);
  });

  it("starts afresh each time it is opened", () => {
    open().pick(-6, 0)!(0, 20);
    const again = open();
    expect(again.pick(-6, 0)).toBe(again.a.drag);
  });
});
