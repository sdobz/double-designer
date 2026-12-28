import { useEffect, useRef } from "preact/hooks";
import { mountViewport } from "../viewer/viewport.ts";
import { mountable } from "./needs.ts";
import type { View } from "../viewer/view.ts";

// The tooth view follows the tooth, so it starts at 100 px/mm on it.
const toothView: View = { centerXMm: 0, centerYMm: 0, pxPerMm: 100 };

export const toothPanel = mountable({
  name: "Tooth",
  needs: ["shape", "motion"],
  component: ({ shape, motion }) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
      const canvas = canvasRef.current!;
      return mountViewport(canvas, shape, toothView, motion.tooth);
    }, [shape]);

    return <canvas ref={canvasRef} aria-label="Tooth" />;
  },
});
