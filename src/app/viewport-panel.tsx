import { signal, type ReadonlySignal } from "@preact/signals";
import { useEffect, useRef } from "preact/hooks";
import { initialView } from "./state.ts";
import { type Point } from "../render/view.ts";
import { mountable } from "./needs.ts";
import { mountViewport } from "./viewport.ts";

// The viewport follows nothing, so its anchor stays at (0, 0).
const noAnchor: ReadonlySignal<Point> = signal<Point>({ xMm: 0, yMm: 0 });

export const viewportPanel = mountable({
  name: "Viewport",
  needs: ["shape"],
  component: ({ shape }) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
      const canvas = canvasRef.current!;
      return mountViewport(canvas, shape, initialView, noAnchor);
    }, [shape]);

    return <canvas ref={canvasRef} aria-label="Viewport" />;
  },
});
