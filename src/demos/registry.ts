import type { Demo } from "../app/demo.ts";
import { createCircles } from "./circles.ts";

export const demos: readonly Demo[] = [{ name: "Circles", createShape: createCircles }];
