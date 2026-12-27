import { useEffect, useRef } from "preact/hooks";
import { mountable } from "./needs.ts";
import { mountViewport } from "./viewport.ts";

export const viewportPanel = mountable({
  name: "Viewport",
  needs: ["shape"],
  component: ({ shape }) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
      const canvas = canvasRef.current!;
      return mountViewport(canvas, shape);
    }, [shape]);

    return <canvas ref={canvasRef} />;
  },
});
