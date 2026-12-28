import type { ReadonlySignal, Signal } from "@preact/signals";
import type { Scene, View } from "../viewer/scene.ts";

export interface Slider {
  readonly label: string;
  readonly value: Signal<number>; // the slider reads and writes it
  readonly min: number;
  readonly max: number;
  readonly step: number;
  readonly unit: string; // shown after the value
}
export interface Readout {
  readonly label: string;
  readonly value: ReadonlySignal<string>; // with its unit
}
export interface StudyContent {
  readonly scene: Scene;
  readonly views: readonly View[]; // side by side
  readonly sliders: readonly Slider[]; // under the views
  readonly readouts: readonly Readout[]; // under the sliders
}
export interface Study {
  readonly name: string;
  open(): StudyContent; // fresh state each time
}
