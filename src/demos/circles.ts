import { computed, signal } from "@preact/signals";
import type { Shape } from "../app/demo.ts";
import type { Backend, Field, Params, Program } from "../sdf/backend.ts";
import { circle, lower, param, translate } from "../sdf/geometry.ts";
import { typescriptBackend } from "../sdf/typescript.ts";

export type DiscId = "a" | "b";
interface Disc {
  readonly xMm: number;
  readonly yMm: number;
  readonly radiusMm: number;
}
export type Design = Readonly<Record<DiscId, Disc>>;
export type DesignAction = { kind: "moveDisc"; id: DiscId; dxMm: number; dyMm: number };

export const initialDesign: Design = {
  a: { xMm: -6, yMm: 0, radiusMm: 10 },
  b: { xMm: 6, yMm: 0, radiusMm: 10 },
};

export function reduceDesign(design: Design, action: DesignAction): Design {
  const disc = design[action.id];
  return {
    ...design,
    [action.id]: {
      ...disc,
      xMm: disc.xMm + action.dxMm,
      yMm: disc.yMm + action.dyMm,
    },
  };
}

const DISC_IDS: readonly DiscId[] = ["a", "b"];

function discGraph(id: DiscId) {
  return translate(circle(param(`${id}.radiusMm`)), param(`${id}.xMm`), param(`${id}.yMm`));
}

export function compileDiscs(backend: Backend): Readonly<Record<DiscId, Program>> {
  return {
    a: backend.compile(lower(discGraph("a"))),
    b: backend.compile(lower(discGraph("b"))),
  };
}

export function designParams(design: Design): Params {
  const params: Record<string, number> = {};
  for (const id of DISC_IDS) {
    const disc = design[id];
    params[`${id}.xMm`] = disc.xMm;
    params[`${id}.yMm`] = disc.yMm;
    params[`${id}.radiusMm`] = disc.radiusMm;
  }
  return params;
}

export function pickDisc(a: Field, b: Field, xMm: number, yMm: number): DiscId | null {
  if (b(xMm, yMm) < 0) return "b";
  return a(xMm, yMm) < 0 ? "a" : null;
}

export function createCircles(): Shape {
  const programs = compileDiscs(typescriptBackend); // compiled once
  const design = signal<Design>(initialDesign);
  // A new fields object whenever the design changes; it only re-binds.
  const fields = computed(() => {
    const params = designParams(design.value);
    return {
      a: programs.a.bind(params),
      b: programs.b.bind(params),
    };
  });
  return {
    fields,
    grab(xMm, yMm) {
      const id = pickDisc(fields.value.a, fields.value.b, xMm, yMm);
      if (id === null) return null;
      return (dxMm, dyMm) => {
        design.value = reduceDesign(design.value, {
          kind: "moveDisc",
          id,
          dxMm,
          dyMm,
        });
      };
    },
  };
}
