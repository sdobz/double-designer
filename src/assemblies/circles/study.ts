// Two discs to drag over each other: the simplest thing that can overlap.
import { computed, signal } from "@preact/signals";
import { param } from "../../sdf/shape.ts";
import { circle, translate } from "../../sdf/shapes.ts";
import { defaultCamera, type Point } from "../../viewer/camera.ts";
import { colors } from "../../viewer/scene.ts";
import type { Study } from "../../workspace/study.ts";

const radiusMm = 10;

function disc(name: string, start: Point) {
  const centre = signal(start);
  return {
    shape: translate(circle(radiusMm), param(`${name}.xMm`), param(`${name}.yMm`)),
    params: computed(() => ({ [`${name}.xMm`]: centre.value.xMm, [`${name}.yMm`]: centre.value.yMm })),
    drag(dxMm: number, dyMm: number): void {
      centre.value = { xMm: centre.value.xMm + dxMm, yMm: centre.value.yMm + dyMm };
    },
  };
}

export const circles: Study = {
  name: "Circles",
  open() {
    const a = disc("a", { xMm: -6, yMm: 0 });
    const b = disc("b", { xMm: 6, yMm: 0 });
    return {
      scene: {
        solids: [
          { shape: a.shape, color: colors.first, drag: a.drag },
          { shape: b.shape, color: colors.second, drag: b.drag },
        ],
        backdrops: [],
        params: computed(() => ({ ...a.params.value, ...b.params.value })),
      },
      views: [{ name: "Viewport", start: defaultCamera }],
      sliders: [],
      readouts: [],
    };
  },
};
