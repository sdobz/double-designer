import { render } from "preact";
import { demos } from "../demos/registry.ts";
import { Mount, Provide } from "./context.tsx";
import { viewportPanel } from "./viewport-panel.tsx";

const shape = demos[0].createShape();

const app = document.querySelector<HTMLDivElement>("#app")!;

render(
  <main>
    <Provide values={{ shape }}>
      <Mount item={viewportPanel} />
    </Provide>
  </main>,
  app
);
