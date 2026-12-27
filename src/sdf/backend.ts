import type { ScalarGraph } from "./scalar.ts";

export type Params = Readonly<Record<string, number>>;
export type Field = (xMm: number, yMm: number) => number; // negative inside
export interface Program { bind(params: Params): Field } // cheap; called whenever a parameter changes
export interface Backend { compile(graph: ScalarGraph): Program } // slow; called once per shape
