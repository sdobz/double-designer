// The one way to drive a machine, whether it is simulated or real.
import type { Reading } from "./channels.ts";

export interface ControlSettings { // the names and units are the ODrive's, per turn of the output
  readonly velocityGainNmPerRevS: number;
  readonly velocityIntegratorGainNmPerRev: number;
  readonly currentLimitA: number;
  readonly motorTemperatureLimitC: number;
}
export interface ControlDriver {
  start(settings: ControlSettings): Promise<Reading>;
  // Holds a speed of the output for a while, then reads the machine. A simulation computes that time; a prototype waits.
  step(velocityDegPerS: number, seconds: number): Promise<Reading>;
  stop(): Promise<void>; // safe to call at any time, and more than once
}
