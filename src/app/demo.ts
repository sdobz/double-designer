import type { ReadonlySignal } from "@preact/signals";
import type { Field } from "../sdf/backend.ts";

export type Move = (dxMm: number, dyMm: number) => void;
export interface Shape {
  readonly fields: ReadonlySignal<{ readonly a: Field; readonly b: Field }>; // a new value whenever the design changes
  grab(xMm: number, yMm: number): Move | null; // what a drag from this point moves; null means the drag pans
}
export interface Demo {
  readonly name: string;
  createShape(): Shape;
}
