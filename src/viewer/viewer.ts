import { computed, effect, signal } from "@preact/signals";
import { reduceCamera, toWorld, type Camera, type Size } from "./camera.ts";
import { createPicker } from "./pick.ts";
import { createRenderer } from "./renderer.ts";
import type { Move, Scene, View } from "./scene.ts";

// A drag: what was picked under the pointer (null pans),
// with the pointer position the drag started from (the "last" position).
type Drag = {
  readonly target: Move | null;
  readonly xPx: number;
  readonly yPx: number;
};

// Returns a function that undoes everything. onError gets a message when drawing fails, and null when it works.
export function mountViewer(
  canvas: HTMLCanvasElement,
  scene: Scene,
  view: View,
  onError: (message: string | null) => void,
): () => void {
  const ctx = canvas.getContext("2d")!;
  const pick = createPicker(scene);
  const renderer = createRenderer(scene);

  // The camera's centre is relative to the followed point, and shown adds it.
  const camera = signal<Camera>(view.start);
  const shown = computed<Camera>(() => ({
    ...camera.value,
    centerXMm: camera.value.centerXMm + (view.follow?.value.xMm ?? 0),
    centerYMm: camera.value.centerYMm + (view.follow?.value.yMm ?? 0),
  }));
  const size = signal<Size>({ widthPx: 0, heightPx: 0 });
  const drag = signal<Drag | null>(null);

  // Requests one animation frame if none is pending, whenever something it reads changes.
  let frame = 0;
  const stopPainting = effect(() => {
    void scene.params.value;
    void shown.value;
    void size.value;
    if (frame !== 0) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      // Read again: they may have changed since. The size is 0 while the column is collapsed.
      if (size.value.widthPx === 0 || size.value.heightPx === 0) return;
      try {
        renderer.draw(ctx, shown.value, scene.params.value);
        onError(null);
      } catch (error) {
        onError(error instanceof Error ? error.message : String(error));
      }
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
    stopPainting();
    renderer.dispose();
    canvas.removeEventListener("pointerdown", onPointerDown);
    canvas.removeEventListener("pointermove", onPointerMove);
    canvas.removeEventListener("pointerup", endDrag);
    canvas.removeEventListener("pointercancel", endDrag);
    canvas.removeEventListener("wheel", onWheel);
  };
}
