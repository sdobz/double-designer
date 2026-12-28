// Writes a scalar graph as a GLSL function, for display. GLSL has only 32-bit numbers, so everything that depends
// on parameters alone is worked out in JavaScript and passed in, and never needs a recompile.
import { constantPerDrawing, type OpKind, type OpOf, type Params, type Ref, type ScalarGraph } from "./graph.ts";
import { parameterValues } from "./to-js.ts";

interface GlslField {
  readonly source: string; // declares the uniform, and `float <name>(float x, float y)`; needs glslMath before it
  readonly uniform: string; // the name of a float array
  values(params: Params): number[]; // what to set it to; cheap
}

// The built-in sin, cos and atan may be off by several µm at the size of a gear, by an amount that depends on the
// graphics driver. These are good to the last digit or two: Cephes' sinf, cosf and atanf.
export const glslMath = `
vec2 sdfSinCos(float a) {
  float turns = floor(a * 0.63661977237 + 0.5);
  float r = ((a - turns * 1.5703125) - turns * 4.837512969970703125e-4) - turns * 7.549789948768648e-8;
  float z = r * r;
  float s = r + r * z * (-1.6666654611e-1 + z * (8.3321608736e-3 - z * 1.9515295891e-4));
  float c = 1.0 - 0.5 * z + z * z * (4.166664568298827e-2 + z * (-1.388731625493765e-3 + z * 2.443315711809948e-5));
  int quarter = int(turns) & 3;
  return quarter == 0 ? vec2(s, c) : quarter == 1 ? vec2(c, -s) : quarter == 2 ? vec2(-s, -c) : vec2(-c, s);
}
float sdfSin(float a) { return sdfSinCos(a).x; }
float sdfCos(float a) { return sdfSinCos(a).y; }
float sdfAtan2(float y, float x) {
  float longer = max(abs(x), abs(y));
  float shorter = min(abs(x), abs(y));
  if (longer == 0.0) return 0.0;
  bool steep = shorter > 0.4142135623730950 * longer;
  float t = steep ? (shorter - longer) / (shorter + longer) : shorter / longer;
  float z = t * t;
  float a = t + t * z * (-3.33329491539e-1 + z * (1.99777106478e-1 + z * (-1.38776856032e-1 + z * 8.05374449538e-2)));
  if (steep) a += 0.78539816339744830962;
  if (abs(y) > abs(x)) a = 1.57079632679489661923 - a;
  if (x < 0.0) a = 3.14159265358979323846 - a;
  return y < 0.0 ? -a : a;
}
`;

// One GLSL expression per op kind; r turns a Ref into the text that stands for it.
type Text = (ref: Ref) => string;
const ops: { [K in OpKind]: (op: OpOf<K>, r: Text) => string } = {
  x: () => "x",
  y: () => "y",
  constant: (op) => literal(op.value),
  param: (op) => { throw new Error(`parameter ${op.name} is not passed in`); }, // unreachable: it is constant per drawing
  add: (op, r) => `${r(op.a)} + ${r(op.b)}`,
  sub: (op, r) => `${r(op.a)} - ${r(op.b)}`,
  mul: (op, r) => `${r(op.a)} * ${r(op.b)}`,
  div: (op, r) => `${r(op.a)} / ${r(op.b)}`,
  min: (op, r) => `min(${r(op.a)}, ${r(op.b)})`,
  max: (op, r) => `max(${r(op.a)}, ${r(op.b)})`,
  atan2: (op, r) => `sdfAtan2(${r(op.a)}, ${r(op.b)})`,
  sqrt: (op, r) => `sqrt(${r(op.a)})`,
  floor: (op, r) => `floor(${r(op.a)})`,
  sin: (op, r) => `sdfSin(${r(op.a)})`,
  cos: (op, r) => `sdfCos(${r(op.a)})`,
};
function glslOf<K extends OpKind>(op: OpOf<K>, r: Text): string {
  return ops[op.kind](op, r);
}

function literal(value: number): string {
  const text = String(value);
  return `(${/[.e]/.test(text) ? text : `${text}.0`})`;
}

export function toGlsl(graph: ScalarGraph, name: string): GlslField {
  const uniform = `${name}Values`;
  const constant = constantPerDrawing(graph);
  const passed: Ref[] = []; // the ops whose values are passed in, in the order of the array
  const text: Text = (ref) => {
    const op = graph.ops[ref];
    if (op.kind === "constant") return literal(op.value);
    if (!constant[ref]) return `v${ref}`;
    if (!passed.includes(ref)) passed.push(ref);
    return `${uniform}[${passed.indexOf(ref)}]`;
  };
  const lines = graph.ops.flatMap((op, i) => (constant[i] ? [] : [`  float v${i} = ${glslOf(op, text)};`]));
  const result = text(graph.output);
  return {
    source: [
      `uniform float ${uniform}[${Math.max(1, passed.length)}];`,
      `float ${name}(float x, float y) {`,
      ...lines,
      `  return ${result};`,
      "}",
    ].join("\n"),
    uniform,
    values: passed.length === 0 ? () => [0] : parameterValues(graph, passed),
  };
}
