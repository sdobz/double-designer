// gears.ts: the baseline strain-wave design, drawn statically.
import baseline from "../../designs/baseline.json";
import { signal } from "@preact/signals";
import { parseDesign } from "../mechanism/design.ts";
import { circularSpline, flexspline, gearParams } from "../mechanism/gears.ts";
import type { Shape } from "../app/demo.ts";
import type { Field } from "../sdf/backend.ts";
import { lower } from "../sdf/geometry.ts";
import { typescriptBackend } from "../sdf/typescript.ts";

const design = parseDesign(baseline);
const params = gearParams(design);

export function createGears(): Shape {
  const fields = signal<{ readonly a: Field; readonly b: Field }>({
    a: typescriptBackend.compile(lower(flexspline())).bind(params),
    b: typescriptBackend.compile(lower(circularSpline())).bind(params),
  });
  return {
    fields,
    // The baseline is fixed; every drag pans.
    grab() {
      return null;
    },
  };
}
