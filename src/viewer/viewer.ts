import { computed, effect, signal } from "@preact/signals";
import { lower } from "../sdf/shape.ts";
import { toJs } from "../sdf/to-js.ts";
import { reduceCamera, toWorld, type Camera, type Size } from "./camera.ts";
import { paint } from "./paint.ts";
import { createPicker } from "./pick.ts";
import type { Move, Scene, View } from "./scene.ts";

// A drag: what was picked under the pointer (null pans),
// with the pointer position the drag started from (the "last" position).
type Drag = {
  readonly target: Move | null;
  readonly xPx: number;
  readonly yPx: number;
};

export function mountViewer(canvas: HTMLCanvasElement, scene: Scene, view: View): () => void {
  const ctx = canvas.getContext("2d")!;
  const pick = createPicker(scene);
  const [first, second, backdrop] = [...scene.solids, ...scene.backdrops].map(({ shape }) => toJs(lower(shape)));

  // The camera's centre is relative to the followed point, and shown adds it.
  const camera = signal<Camera>(view.start);
  const shown = computed<Camera>(() => ({
    ...camera.value,
    centerXMm: camera.value.centerXMm + (view.follow?.value.xMm ?? 0),
    centerYMm: camera.value.centerYMm + (view.follow?.value.yMm ?? 0),
  }));
  const size = signal<Size>({ widthPx: 0, heightPx: 0 });
  const drag = signal<Drag | null>(null);

  // Reads the scene's parameters, the camera and the size; requests one animation frame
  // if none is pending. The frame paints into an ImageData and calls
  // putImageData; the ImageData is kept until the size changes.
  let image: ImageData | null = null;
  let frame = 0;
  const paintEffect = effect(() => {
    void scene.params.value; // tracked, so a design change repaints
    void shown.value; // tracked, so a pan, zoom or followed move repaints
    void size.value; // tracked, so a resize repaints
    if (frame !== 0) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      const s = size.value; // fresh: the first frame fires before applySize ran
      if (s.widthPx === 0 || s.heightPx === 0) return;
      if (image === null || image.width !== s.widthPx || image.height !== s.heightPx) {
        image = new ImageData(s.widthPx, s.heightPx);
      }
      const params = scene.params.value; // fresh: it may have changed since the effect ran
      paint(image, shown.value, { a: first.bind(params), b: second.bind(params), backdrop: backdrop?.bind(params) });
      ctx.putImageData(image, 0, 0);
    });
  });

  function onPointerDown(event: PointerEvent): void {
    if (event.button !== 0) return;
    const { xMm, yMm } = toWorld(shown.value, size.value, event.offsetX, event.offsetY);
    drag.value = {
      target: pick(scene.params.value, xMm, yMm),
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
    if (d.target === null) {
      camera.value = reduceCamera(camera.value, { kind: "pan", dxPx, dyPx });
    } else {
      d.target(dxPx / camera.value.pxPerMm, -dyPx / camera.value.pxPerMm);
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
    camera.value = reduceCamera(camera.value, {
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
    canvas.removeEventListener("pointerdown", onPointerDown);
    canvas.removeEventListener("pointermove", onPointerMove);
    canvas.removeEventListener("pointerup", endDrag);
    canvas.removeEventListener("pointercancel", endDrag);
    canvas.removeEventListener("wheel", onWheel);
  };
}
