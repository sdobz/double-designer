import type { ReadonlySignal, Signal } from "@preact/signals";
import type { Fields } from "../viewer/paint.ts";
import type { Point } from "../viewer/view.ts";

export type Move = (dxMm: number, dyMm: number) => void;
export interface Motion {
  readonly angleRad: Signal<number>; // the wave generator's angle, 0 ... 2π; the scrubber writes it
  readonly tooth: ReadonlySignal<Point>; // where the followed tooth is at that angle
}
export interface Shape {
  readonly fields: ReadonlySignal<Fields>; // a new value whenever the design or the angle changes
  readonly motion?: Motion; // only for shapes that move
  grab(xMm: number, yMm: number): Move | null; // what a drag from this point moves; null means the drag pans
}
export interface Study {
  readonly name: string;
  createShape(): Shape;
}
