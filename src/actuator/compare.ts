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
