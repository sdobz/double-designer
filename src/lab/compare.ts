// Is A lower than B? Works on any number that a study gives for each pass, in whatever unit it has.
export interface Summary {
  readonly values: readonly number[]; // one per pass
  readonly mean: number;
  readonly spread: number; // the standard deviation of the values
}
interface Comparison {
  readonly difference: number; // B minus A
  readonly uncertainty: number; // two standard errors of that difference
  readonly lower: "A" | "B" | "neither";
}

export function summarize(values: readonly number[]): Summary {
  const mean = values.reduce((sum, x) => sum + x, 0) / values.length;
  const squares = values.reduce((sum, x) => sum + (x - mean) ** 2, 0);
  return { values, mean, spread: values.length > 1 ? Math.sqrt(squares / (values.length - 1)) : 0 };
}

// Simulated passes repeat exactly, so `rounding` says which differences are too small to mean anything.
export function compare(a: Summary, b: Summary, rounding: number): Comparison {
  const difference = b.mean - a.mean;
  const uncertainty = 2 * Math.sqrt(a.spread ** 2 / a.values.length + b.spread ** 2 / b.values.length);
  const clear = Math.abs(difference) > Math.max(uncertainty, rounding);
  return { difference, uncertainty, lower: !clear ? "neither" : difference > 0 ? "A" : "B" };
}
