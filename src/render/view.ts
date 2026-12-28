export interface View {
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

export function toWorld(view: View, size: Size, xPx: number, yPx: number): Point {
  return {
    xMm: view.centerXMm + (xPx - size.widthPx / 2) / view.pxPerMm,
    yMm: view.centerYMm - (yPx - size.heightPx / 2) / view.pxPerMm,
  };
}
