export interface Camera {
  readonly centerXMm: number;
  readonly centerYMm: number;
  readonly pxPerMm: number;
}

export interface Size {
  readonly widthPx: number;
  readonly heightPx: number;
}

export interface Point {
  readonly xMm: number;
  readonly yMm: number;
}

export function toWorld(camera: Camera, size: Size, xPx: number, yPx: number): Point {
  return {
    xMm: camera.centerXMm + (xPx - size.widthPx / 2) / camera.pxPerMm,
    yMm: camera.centerYMm - (yPx - size.heightPx / 2) / camera.pxPerMm,
  };
}

export type CameraAction =
  | { kind: "pan"; dxPx: number; dyPx: number } // the picture follows the pointer
  | { kind: "zoom"; size: Size; xPx: number; yPx: number; factor: number }; // the point under the pointer stays put

const PX_PER_MM_MIN = 0.1;
const PX_PER_MM_MAX = 10000; // 0.1 µm per pixel; the drawing is good to about 0.02 µm

export const defaultCamera: Camera = { centerXMm: 0, centerYMm: 0, pxPerMm: 10 };

function clampPxPerMm(pxPerMm: number): number {
  return Math.min(PX_PER_MM_MAX, Math.max(PX_PER_MM_MIN, pxPerMm));
}

export function reduceCamera(camera: Camera, action: CameraAction): Camera {
  if (action.kind === "pan") {
    return {
      ...camera,
      centerXMm: camera.centerXMm - action.dxPx / camera.pxPerMm,
      centerYMm: camera.centerYMm + action.dyPx / camera.pxPerMm,
    };
  }
  const pxPerMm = clampPxPerMm(camera.pxPerMm * action.factor);
  const anchor = toWorld(camera, action.size, action.xPx, action.yPx);
  // Solve for the new centre so that toWorld maps (xPx, yPx) back to the anchor.
  return {
    centerXMm: anchor.xMm - (action.xPx - action.size.widthPx / 2) / pxPerMm,
    centerYMm: anchor.yMm + (action.yPx - action.size.heightPx / 2) / pxPerMm,
    pxPerMm,
  };
}
