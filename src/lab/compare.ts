// Study: is A lower than B? Works on any number that a study gives for each pass.
import type { Configuration, Inputs } from "./inputs.ts";

interface Group { readonly passesNm: readonly number[]; readonly meanNm: number; readonly spreadNm: number }
interface Comparison {
  readonly differenceNm: number; // B minus A
  readonly uncertaintyNm: number; // two standard errors of that difference
  readonly lower: "A" | "B" | "neither";
}

const SMALLEST_NM = 1e-4; // simulated passes repeat exactly, so differences below this are rounding

export function compare(a: Group, b: Group): Comparison {
  const differenceNm = b.meanNm - a.meanNm;
  const uncertaintyNm = 2 * Math.sqrt(a.spreadNm ** 2 / a.passesNm.length + b.spreadNm ** 2 / b.passesNm.length);
  const clear = Math.abs(differenceNm) > Math.max(uncertaintyNm, SMALLEST_NM);
  return { differenceNm, uncertaintyNm, lower: !clear ? "neither" : differenceNm > 0 ? "A" : "B" };
}

interface Difference { readonly what: string; readonly a: string; readonly b: string }

// Every value inside two structures that isn't the same, by its path, such as `flexspline.teeth`.
function changedValues(a: unknown, b: unknown, path = ""): Difference[] {
  if (typeof a === "object" && typeof b === "object" && a !== null && b !== null) {
    const left = a as Record<string, unknown>;
    const right = b as Record<string, unknown>;
    return [...new Set([...Object.keys(left), ...Object.keys(right)])]
      .flatMap((key) => changedValues(left[key], right[key], path === "" ? key : `${path}.${key}`));
  }
  return a === b ? [] : [{ what: path, a: String(a), b: String(b) }];
}

// A configuration counts as one difference, however many of its values changed.
function changedConfiguration(what: string, a: Configuration, b: Configuration): Difference[] {
  const changed = changedValues(a.fields, b.fields);
  if (a.name !== b.name) return [{ what, a: a.name, b: b.name }];
  if (changed.length === 0) return [];
  const show = (side: "a" | "b") => changed.map((d) => `${d.what} ${d[side]}`).join(", ");
  return [{ what, a: `${a.name} with ${show("a")}`, b: `${b.name} with ${show("b")}` }];
}

// What differs between the inputs of two trials is what comparing them compares. More than one, and the cause isn't clear.
export function differences(a: Inputs, b: Inputs): Difference[] {
  const parts = [...new Set([...Object.keys(a.parts), ...Object.keys(b.parts)])];
  const missing: Configuration = { name: "none", fields: {} };
  return [
    ...changedConfiguration("experiment", a.experiment, b.experiment),
    ...parts.flatMap((part) => changedConfiguration(part, a.parts[part] ?? missing, b.parts[part] ?? missing)),
    ...changedConfiguration("control", a.control, b.control),
    ...changedValues(a.values, b.values),
  ];
}
