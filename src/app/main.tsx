import { useEffect, useRef } from "preact/hooks";
import { render } from "preact";
import { mountViewport } from "./viewport.ts";
import { createCircles } from "../demos/circles.ts";

function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current!;
    return mountViewport(canvas, createCircles());
  }, []);

  return (
    <main>
      <canvas ref={canvasRef} />
    </main>
  );
}

const app = document.querySelector<HTMLDivElement>("#app")!;

render(<App />, app);
