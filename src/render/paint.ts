import type { Field } from "../sdf/backend.ts";
import type { View } from "./view.ts";

// Matches ImageData: width * height * 4 bytes, row-major, top row first.
export interface Pixels {
  readonly data: Uint8ClampedArray;
  readonly width: number;
  readonly height: number;
}

export const colors: {
  readonly background: readonly [number, number, number];
  readonly a: readonly [number, number, number];
  readonly b: readonly [number, number, number];
  readonly overlap: readonly [number, number, number];
} = {
  background: [255, 255, 255],
  a: [158, 202, 225],
  b: [199, 233, 192],
  overlap: [214, 40, 40],
};

export function paint(target: Pixels, view: View, a: Field, b: Field): void {
  const { data, width, height } = target;
  const x0 = view.centerXMm - width / (2 * view.pxPerMm);
  const yTop = view.centerYMm + height / (2 * view.pxPerMm);
  let i = 0;
  for (let row = 0; row < height; row++) {
    const yMm = yTop - (row + 0.5) / view.pxPerMm;
    for (let col = 0; col < width; col++) {
      const xMm = x0 + (col + 0.5) / view.pxPerMm;
      const inA = a(xMm, yMm) < 0;
      const inB = b(xMm, yMm) < 0;
      const [r, g, bl] = inA && inB
        ? colors.overlap
        : inA
          ? colors.a
          : inB
            ? colors.b
            : colors.background;
      data[i] = r;
      data[i + 1] = g;
      data[i + 2] = bl;
      data[i + 3] = 255;
      i += 4;
    }
  }
}
