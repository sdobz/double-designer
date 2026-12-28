// What a shape is. Anything that can write its signed distance as scalar operations is one, so a study can
// define its own beside those in shapes.ts, and every backend can run it.
import { createGraphBuilder, type GraphBuilder, type Ref, type ScalarGraph } from "./graph.ts";

interface PointRef { readonly x: Ref; readonly y: Ref }
export interface Shape {
  lower(p: PointRef, g: GraphBuilder): Ref; // the distance at p, in mm: negative inside, 0 on the boundary
}

export type Value = number | { readonly param: string }; // a literal, or a named parameter

export function param(name: string): Value {
  return { param: name };
}

export function valueRef(value: Value, g: GraphBuilder): Ref {
  return typeof value === "number" ? g.constant(value) : g.param(value.param);
}

export function lower(shape: Shape): ScalarGraph {
  const g = createGraphBuilder();
  return g.build(shape.lower({ x: g.x(), y: g.y() }, g));
}
