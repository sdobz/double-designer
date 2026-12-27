import { effect, signal } from "@preact/signals";
import { paint } from "../render/paint.ts";
import { toWorld, type Size, type View } from "../render/view.ts";
import type { Field } from "../sdf/backend.ts";
import { typescriptBackend } from "../sdf/typescript.ts";
import {
  compileDiscs,
  designParams,
  initialDesign,
  pickDisc,
  reduceDesign,
  type Design,
  type DiscId,
} from "../demos/circles.ts";
import { initialView, reduceView } from "./state.ts";

// A drag: the primary button holds either a disc or the whole view,
// with the pointer position the drag started from (the "last" position).
type Drag = {
  readonly target: DiscId | "view";
  readonly xPx: number;
  readonly yPx: number;
};

export function mountViewport(canvas: HTMLCanvasElement): () => void {
  const programs = compileDiscs(typescriptBackend); // once per mount
  const ctx = canvas.getContext("2d")!;

  // Four separate signals.
  const design = signal<Design>(initialDesign);
  const view = signal<View>(initialView);
  const size = signal<Size>({ widthPx: 0, heightPx: 0 });
  const drag = signal<Drag | null>(null);

  // Changing the design only re-binds; it never compiles again.
  let fields: Record<DiscId, Field>;
  const fieldsEffect = effect(() => {
    const params = designParams(design.value);
    fields = {
      a: programs.a.bind(params),
      b: programs.b.bind(params),
    };
  });

  // Reads design, view and size; requests one animation frame if none
  // is pending. The frame paints into an ImageData and calls putImageData;
  // the ImageData is kept until the size changes.
  let image: ImageData | null = null;
  let frame = 0;
  const paintEffect = effect(() => {
    void design.value; // tracked, so a design change repaints
    void view.value; // tracked, so a pan or zoom repaints
    void size.value; // tracked, so a resize repaints
    if (frame !== 0) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      const s = size.value; // fresh: the first frame fires before applySize ran
      if (s.widthPx === 0 || s.heightPx === 0) return;
      if (image === null || image.width !== s.widthPx || image.height !== s.heightPx) {
        image = new ImageData(s.widthPx, s.heightPx);
      }
      paint(image, view.value, fields.a, fields.b);
      ctx.putImageData(image, 0, 0);
    });
  });

  function onPointerDown(event: PointerEvent): void {
    if (event.button !== 0) return;
    const { xMm, yMm } = toWorld(view.value, size.value, event.offsetX, event.offsetY);
    drag.value = {
      target: pickDisc(fields.a, fields.b, xMm, yMm) ?? "view",
      xPx: event.offsetX,
      yPx: event.offsetY,
    };
    canvas.setPointerCapture(event.pointerId);
  }

  function onPointerMove(event: PointerEvent): void {
    const d = drag.value;
    if (d === null) return;
    const dxPx = event.offsetX - d.xPx;
    const dyPx = event.offsetY - d.yPx;
    drag.value = { ...d, xPx: event.offsetX, yPx: event.offsetY };
    if (d.target === "view") {
      view.value = reduceView(view.value, { kind: "pan", dxPx, dyPx });
    } else {
      design.value = reduceDesign(design.value, {
        kind: "moveDisc",
        id: d.target,
        dxMm: dxPx / view.value.pxPerMm,
        dyMm: -dyPx / view.value.pxPerMm,
      });
    }
  }

  function endDrag(event: PointerEvent): void {
    if (canvas.hasPointerCapture(event.pointerId)) {
      canvas.releasePointerCapture(event.pointerId);
    }
    drag.value = null;
  }

  function onWheel(event: WheelEvent): void {
    event.preventDefault();
    view.value = reduceView(view.value, {
      kind: "zoom",
      size: size.value,
      xPx: event.offsetX,
      yPx: event.offsetY,
      factor: Math.exp(-event.deltaY * 0.001),
    });
  }

  // One canvas pixel per CSS pixel; a ResizeObserver keeps the size current.
  function applySize(): void {
    const widthPx = canvas.clientWidth;
    const heightPx = canvas.clientHeight;
    canvas.width = widthPx;
    canvas.height = heightPx;
    size.value = { widthPx, heightPx };
  }
  const observer = new ResizeObserver(applySize);
  observer.observe(canvas);
  applySize();

  canvas.addEventListener("pointerdown", onPointerDown);
  canvas.addEventListener("pointermove", onPointerMove);
  canvas.addEventListener("pointerup", endDrag);
  canvas.addEventListener("pointercancel", endDrag);
  canvas.addEventListener("wheel", onWheel, { passive: false });

  return () => {
    observer.disconnect();
    if (frame !== 0) cancelAnimationFrame(frame);
    paintEffect();
    fieldsEffect();
    canvas.removeEventListener("pointerdown", onPointerDown);
    canvas.removeEventListener("pointermove", onPointerMove);
    canvas.removeEventListener("pointerup", endDrag);
    canvas.removeEventListener("pointercancel", endDrag);
    canvas.removeEventListener("wheel", onWheel);
  };
}
