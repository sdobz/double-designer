// Study: is A lower than B? Works on any number that a study gives for each pass.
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

// The names of everything that differs between two procedures, apart from their subject, such as `values.pivotIn`.
export function differences(a: unknown, b: unknown, name = ""): string[] {
  if (typeof a === "object" && typeof b === "object" && a !== null && b !== null) {
    const left = a as Record<string, unknown>;
    const right = b as Record<string, unknown>;
    return [...new Set([...Object.keys(left), ...Object.keys(right)])]
      .filter((key) => name !== "" || key !== "subject")
      .flatMap((key) => differences(left[key], right[key], name === "" ? key : `${name}.${key}`));
  }
  return a === b ? [] : [name];
}
