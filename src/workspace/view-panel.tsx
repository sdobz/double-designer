import { useEffect, useRef, useState } from "preact/hooks";
import { mountViewer } from "../viewer/viewer.ts";
import { mountable } from "./needs.ts";

export const viewPanel = mountable({
  name: "View",
  needs: ["scene", "view"],
  component: ({ scene, view }) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [error, setError] = useState<string | null>(null);
    useEffect(() => mountViewer(canvasRef.current!, scene, view, setError), [scene, view]);
    return (
      <>
        {error !== null && <p role="alert">{`Can't draw: ${error}`}</p>}
        <canvas ref={canvasRef} aria-label={view.name} />
      </>
    );
  },
});
