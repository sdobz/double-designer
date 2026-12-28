import { render } from "preact";
import { studies } from "./studies.ts";
import { Shell } from "./workspace/shell.tsx";

const app = document.querySelector<HTMLDivElement>("#app")!;

render(<Shell studies={studies} />, app);
