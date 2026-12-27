import { render } from "preact";
import { demos } from "../demos/registry.ts";
import { Shell } from "./shell.tsx";

const app = document.querySelector<HTMLDivElement>("#app")!;

render(<Shell demos={demos} />, app);
