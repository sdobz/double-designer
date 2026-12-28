import type { ComponentChildren } from "preact";
import type { Scene, View } from "../viewer/scene.ts";
import type { Readout, Slider, Study } from "./study.ts";

interface Values { // every context key, and the type of its value
  readonly studies: readonly Study[];
  readonly openStudy: (study: Study) => void;
  readonly study: Study;
  readonly scene: Scene;
  readonly view: View;
  readonly slider: Slider;
  readonly readouts: readonly Readout[];
}
export type Key = keyof Values;
export type Available = Partial<Values>;
type Given<N extends Key, W extends Key> = Pick<Values, N> & Partial<Pick<Values, W>>;
export interface Mountable<N extends Key, W extends Key = never> {
  readonly name: string;
  readonly needs: readonly N[];
  readonly wants?: readonly W[];
  readonly component: (given: Given<N, W>) => ComponentChildren;
}
export function mountable<N extends Key, W extends Key = never>(item: Mountable<N, W>): Mountable<N, W> {
  return item;
}
export function mount<N extends Key, W extends Key = never>(item: Mountable<N, W>, available: Available): ComponentChildren {
  const missing = item.needs.filter((key) => available[key] === undefined);
  if (missing.length > 0) {
    throw new Error(`${item.name} is missing needs: ${missing.join(", ")}`);
  }
  const given: Partial<Record<Key, unknown>> = {};
  for (const key of item.needs) given[key] = available[key];
  for (const key of item.wants ?? []) if (available[key] !== undefined) given[key] = available[key];
  return item.component(given as Given<N, W>); // the one allowed cast
}
