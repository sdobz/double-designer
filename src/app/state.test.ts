import { describe, expect, it } from "vitest";
import { initialView, reduceView } from "./state.ts";
import { toWorld, type Size } from "../render/view.ts";

describe("reduceView", () => {
  it("pan follows the pointer", () => {
    // dragging the pointer 20px right and 10px down moves the picture with it,
    // so the centre moves the opposite way in world coordinates
    const panned = reduceView(initialView, { kind: "pan", dxPx: 20, dyPx: 10 });
    expect(panned.pxPerMm).toBeCloseTo(initialView.pxPerMm);
    expect(panned.centerXMm).toBeCloseTo(-2);
    expect(panned.centerYMm).toBeCloseTo(1);
  });

  it("zoom keeps the point under the pointer fixed", () => {
    const size: Size = { widthPx: 200, heightPx: 100 };
    const pointer = { xPx: 150, yPx: 40 };
    const anchor = toWorld(initialView, size, pointer.xPx, pointer.yPx);
    expect(anchor.xMm).toBeCloseTo(5);
    expect(anchor.yMm).toBeCloseTo(1);

    const zoomed = reduceView(initialView, { kind: "zoom", size, ...pointer, factor: 2 });
    expect(zoomed.pxPerMm).toBeCloseTo(20);
    const back = toWorld(zoomed, size, pointer.xPx, pointer.yPx);
    expect(back.xMm).toBeCloseTo(anchor.xMm);
    expect(back.yMm).toBeCloseTo(anchor.yMm);
  });

  it("zooming far in stops at the upper limit, point still fixed", () => {
    const size: Size = { widthPx: 200, heightPx: 100 };
    const pointer = { xPx: 30, yPx: 70 };
    const anchor = toWorld(initialView, size, pointer.xPx, pointer.yPx);

    const zoomed = reduceView(initialView, { kind: "zoom", size, ...pointer, factor: 1e9 });
    expect(zoomed.pxPerMm).toBeCloseTo(100000);
    const back = toWorld(zoomed, size, pointer.xPx, pointer.yPx);
    expect(back.xMm).toBeCloseTo(anchor.xMm);
    expect(back.yMm).toBeCloseTo(anchor.yMm);
  });

  it("zooming far out stops at the lower limit, point still fixed", () => {
    const size: Size = { widthPx: 200, heightPx: 100 };
    const pointer = { xPx: 30, yPx: 70 };
    const anchor = toWorld(initialView, size, pointer.xPx, pointer.yPx);

    const zoomed = reduceView(initialView, { kind: "zoom", size, ...pointer, factor: 1e-9 });
    expect(zoomed.pxPerMm).toBeCloseTo(0.1);
    const back = toWorld(zoomed, size, pointer.xPx, pointer.yPx);
    expect(back.xMm).toBeCloseTo(anchor.xMm);
    expect(back.yMm).toBeCloseTo(anchor.yMm);
  });
});
