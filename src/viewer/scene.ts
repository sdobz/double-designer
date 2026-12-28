// What there is to see, and where to look at it from.
import type { ReadonlySignal } from "@preact/signals";
import type { Params } from "../sdf/graph.ts";
import type { Shape } from "../sdf/shape.ts";
import type { Camera, Point } from "./camera.ts";

type Rgb = readonly [number, number, number]; // 0 ... 255
interface Layer {
  readonly shape: Shape;
  readonly color: Rgb;
}
export type Move = (dxMm: number, dyMm: number) => void;
interface Solid extends Layer {
  readonly drag?: Move; // called as the solid is dragged; without it, the drag pans
}
export interface Scene { // later layers are in front
  readonly solids: readonly Solid[]; // where two or more are, there is overlap
  readonly backdrops: readonly Layer[]; // seen only where no solid is
  readonly params: ReadonlySignal<Params>; // for every shape
}
export interface View {
  readonly name: string;
  readonly start: Camera;
  readonly follow?: ReadonlySignal<Point>; // the camera is relative to this point
}

export const colors = {
  background: [255, 255, 255],
  first: [158, 202, 225],
  second: [199, 233, 192],
  overlap: [214, 40, 40],
  backdrop: [217, 217, 217],
} as const satisfies Record<string, Rgb>;
