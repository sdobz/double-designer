import { toWorld, type Size, type View } from "../render/view.ts";

export type ViewAction =
  | { kind: "pan"; dxPx: number; dyPx: number } // the picture follows the pointer
  | { kind: "zoom"; size: Size; xPx: number; yPx: number; factor: number }; // the point under the pointer stays put

const PX_PER_MM_MIN = 0.1;
const PX_PER_MM_MAX = 100000;

export const initialView: View = { centerXMm: 0, centerYMm: 0, pxPerMm: 10 };

function clampPxPerMm(pxPerMm: number): number {
  return Math.min(PX_PER_MM_MAX, Math.max(PX_PER_MM_MIN, pxPerMm));
}

export function reduceView(view: View, action: ViewAction): View {
  if (action.kind === "pan") {
    return {
      ...view,
      centerXMm: view.centerXMm - action.dxPx / view.pxPerMm,
      centerYMm: view.centerYMm + action.dyPx / view.pxPerMm,
    };
  }
  const pxPerMm = clampPxPerMm(view.pxPerMm * action.factor);
  const anchor = toWorld(view, action.size, action.xPx, action.yPx);
  // Solve for the new centre so that toWorld maps (xPx, yPx) back to the anchor.
  return {
    centerXMm: anchor.xMm - (action.xPx - action.size.widthPx / 2) / pxPerMm,
    centerYMm: anchor.yMm + (action.yPx - action.size.heightPx / 2) / pxPerMm,
    pxPerMm,
  };
}
