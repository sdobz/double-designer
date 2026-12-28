import type { Field } from "../sdf/to-js.ts";
import type { Camera } from "./camera.ts";

// Matches ImageData: width * height * 4 bytes, row-major, top row first.
export interface Pixels {
  readonly data: Uint8ClampedArray;
  readonly width: number;
  readonly height: number;
}

export interface Fields {
  readonly a: Field;
  readonly b: Field;
  readonly backdrop?: Field; // painted where neither a nor b is
}

export const colors: {
  readonly background: readonly [number, number, number];
  readonly a: readonly [number, number, number];
  readonly b: readonly [number, number, number];
  readonly overlap: readonly [number, number, number];
  readonly backdrop: readonly [number, number, number];
} = {
  background: [255, 255, 255],
  a: [158, 202, 225],
  b: [199, 233, 192],
  overlap: [214, 40, 40],
  backdrop: [217, 217, 217],
};

export function paint(target: Pixels, view: Camera, fields: Fields): void {
  const { a, b, backdrop } = fields;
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
      const inBackdrop = backdrop !== undefined && backdrop(xMm, yMm) < 0;
      const [r, g, bl] = inA && inB
        ? colors.overlap
        : inA
          ? colors.a
          : inB
            ? colors.b
            : inBackdrop
              ? colors.backdrop
              : colors.background;
      data[i] = r;
      data[i + 1] = g;
      data[i + 2] = bl;
      data[i + 3] = 255;
      i += 4;
    }
  }
}
