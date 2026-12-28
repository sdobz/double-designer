import type { Params } from "../sdf/graph.ts";
import { lower } from "../sdf/shape.ts";
import { toJs } from "../sdf/to-js.ts";
import type { Move, Scene } from "./scene.ts";

// What a drag from a point moves: the front solid there, or null if there is none or it stays put.
export function createPicker(scene: Scene): (params: Params, xMm: number, yMm: number) => Move | null {
  const solids = scene.solids.map(({ shape, drag }) => ({ program: toJs(lower(shape)), drag })).reverse();
  return (params, xMm, yMm) =>
    solids.find(({ program }) => program.bind(params)(xMm, yMm) < 0)?.drag ?? null;
}
