import { describe, expect, it } from "vitest";
import { colors, paint, type Pixels } from "./paint.ts";
import type { Camera } from "./camera.ts";
import type { Field } from "../sdf/to-js.ts";

function makePixels(width: number, height: number): Pixels {
  return { data: new Uint8ClampedArray(width * height * 4), width, height };
}

function rgba(p: Pixels, row: number, col: number): [number, number, number, number] {
  const i = (row * p.width + col) * 4;
  return [p.data[i], p.data[i + 1], p.data[i + 2], p.data[i + 3]];
}

describe("paint", () => {
  it("puts the four colors in the right quadrants for two half-planes", () => {
    const a: Field = (x, _y) => x; // inside where x < 0 (left)
    const b: Field = (_x, y) => y; // inside where y < 0 (below the centre)
    const view: Camera = { centerXMm: 0, centerYMm: 0, pxPerMm: 1 };
    const p = makePixels(4, 4);
    paint(p, view, { a, b });

    // pixel centres: x in {-1.5, -0.5, 0.5, 1.5}, y in {1.5, 0.5, -0.5, -1.5} top to bottom
    expect(rgba(p, 0, 0)).toEqual([...colors.a, 255]); // top-left: a only
    expect(rgba(p, 0, 3)).toEqual([...colors.background, 255]); // top-right: neither
    expect(rgba(p, 2, 0)).toEqual([...colors.overlap, 255]); // bottom-left: a and b
    expect(rgba(p, 2, 3)).toEqual([...colors.b, 255]); // bottom-right: b only
    expect(rgba(p, 1, 1)).toEqual([...colors.a, 255]);
    expect(rgba(p, 3, 2)).toEqual([...colors.b, 255]);

    // alpha is 255 everywhere
    for (let i = 3; i < p.data.length; i += 4) {
      expect(p.data[i]).toBe(255);
    }
  });

  it("paints a backdrop only where neither a nor b is", () => {
    const a: Field = (x, _y) => x; // inside where x < 0 (left)
    const b: Field = (_x, y) => y; // inside where y < 0 (below the centre)
    const backdrop: Field = (_x: number, _y: number) => -1; // inside everywhere
    const view: Camera = { centerXMm: 0, centerYMm: 0, pxPerMm: 1 };
    const p = makePixels(2, 2);
    paint(p, view, { a, b, backdrop });

    // only the top-right quadrant is inside neither a nor b
    expect(rgba(p, 0, 0)).toEqual([...colors.a, 255]); // a only: no backdrop
    expect(rgba(p, 1, 0)).toEqual([...colors.overlap, 255]); // overlap: no backdrop
    expect(rgba(p, 1, 1)).toEqual([...colors.b, 255]); // b only: no backdrop
    expect(rgba(p, 0, 1)).toEqual([...colors.backdrop, 255]); // neither: backdrop

    // without a backdrop the same pixel stays background
    const q = makePixels(2, 2);
    paint(q, view, { a, b });
    expect(rgba(q, 0, 1)).toEqual([...colors.background, 255]);
  });

  it("world y points up: a half-plane below the centre paints the bottom rows", () => {
    const a: Field = (_x, y) => y + 100; // nowhere
    const b: Field = (_x, y) => y; // inside where y < 0
    const view: Camera = { centerXMm: 0, centerYMm: 0, pxPerMm: 1 };
    const p = makePixels(2, 2);
    paint(p, view, { a, b });

    // top rows hold y > 0, bottom rows hold y < 0
    expect(rgba(p, 0, 0)).toEqual([...colors.background, 255]);
    expect(rgba(p, 0, 1)).toEqual([...colors.background, 255]);
    expect(rgba(p, 1, 0)).toEqual([...colors.b, 255]);
    expect(rgba(p, 1, 1)).toEqual([...colors.b, 255]);
  });

  it("samples pixels at their centres", () => {
    // one pixel spans x in [-0.5, 0.5]; its centre is at x = 0.
    // The half-plane boundary at x = -0.25 is crossed only if the sample
    // point is not the centre (a corner sample at x = -0.5 would be inside).
    const a: Field = (x, _y) => x + 0.25;
    const b: Field = () => 1; // never inside
    const view: Camera = { centerXMm: 0, centerYMm: 0, pxPerMm: 1 };
    const p = makePixels(1, 1);
    paint(p, view, { a, b });
    expect(rgba(p, 0, 0)).toEqual([...colors.background, 255]);
  });

  it("respects the view centre and scale", () => {
    const a: Field = (x, _y) => x - 10; // inside where x < 10
    const b: Field = () => 1;
    const view: Camera = { centerXMm: 10, centerYMm: 0, pxPerMm: 2 };
    const p = makePixels(4, 1);
    paint(p, view, { a, b });

    // pixel centres: x in {9, 10, 11, 12} — first two inside, last two outside
    expect(rgba(p, 0, 0)).toEqual([...colors.a, 255]);
    expect(rgba(p, 0, 1)).toEqual([...colors.a, 255]);
    expect(rgba(p, 0, 2)).toEqual([...colors.background, 255]);
    expect(rgba(p, 0, 3)).toEqual([...colors.background, 255]);
  });
});
