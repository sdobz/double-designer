import { useEffect, useRef } from "preact/hooks";
import { mountViewer } from "../viewer/viewer.ts";
import { mountable } from "./needs.ts";

export const viewPanel = mountable({
  name: "View",
  needs: ["scene", "view"],
  component: ({ scene, view }) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    useEffect(() => mountViewer(canvasRef.current!, scene, view), [scene, view]);
    return <canvas ref={canvasRef} aria-label={view.name} />;
  },
});
