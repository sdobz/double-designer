// How far one shape goes into another, measured along its outline.
import type { Field } from "./backend.ts";

export interface Box {
  readonly x0: number;
  readonly x1: number;
  readonly y0: number;
  readonly y1: number;
}

// The largest -into(point) over outline points of `of` in the box, or -Infinity if the box holds no outline.
// The grid has Math.round((x1 - x0) / stepMm) equal steps across, and the same in y; each crossing of an
// edge of the grid is refined by 30 bisections. `of` is evaluated once per grid point.
export function penetrationMm(of: Field, into: Field, box: Box, stepMm: number): number {
  const nx = Math.round((box.x1 - box.x0) / stepMm);
  const ny = Math.round((box.y1 - box.y0) / stepMm);
  const values: number[] = new Array((nx + 1) * (ny + 1));
  for (let j = 0; j <= ny; j++) {
    const y = box.y0 + (j * (box.y1 - box.y0)) / ny;
    for (let i = 0; i <= nx; i++) {
      values[j * (nx + 1) + i] = of(box.x0 + (i * (box.x1 - box.x0)) / nx, y);
    }
  }
  let best = -Infinity;
  const refine = (x0: number, y0: number, x1: number, y1: number, inside: boolean): number => {
    let ax = x0, ay = y0, bx = x1, by = y1;
    for (let k = 0; k < 30; k++) {
      const mx = (ax + bx) / 2;
      const my = (ay + by) / 2;
      if ((of(mx, my) < 0) === inside) {
        ax = mx;
        ay = my;
      } else {
        bx = mx;
        by = my;
      }
    }
    return -into((ax + bx) / 2, (ay + by) / 2);
  };
  for (let j = 0; j <= ny; j++) {
    for (let i = 0; i <= nx; i++) {
      const x = box.x0 + (i * (box.x1 - box.x0)) / nx;
      const y = box.y0 + (j * (box.y1 - box.y0)) / ny;
      const a = values[j * (nx + 1) + i] < 0;
      if (i < nx && a !== values[j * (nx + 1) + i + 1] < 0) {
        best = Math.max(best, refine(x, y, x + (box.x1 - box.x0) / nx, y, a));
      }
      if (j < ny && a !== values[(j + 1) * (nx + 1) + i] < 0) {
        best = Math.max(best, refine(x, y, x, y + (box.y1 - box.y0) / ny, a));
      }
    }
  }
  return best;
}
