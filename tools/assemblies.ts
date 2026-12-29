// The assemblies that trials can be run on, by the name of their folder in lab/. Hardware needs Node, so it isn't part of an assembly's code in src/.
import { actuator } from "../src/assemblies/actuator/assembly.ts";
import type { Assembly } from "../src/lab/assembly.ts";
import type { Control } from "../src/lab/control.ts";
import type { Inputs } from "../src/lab/inputs.ts";
import { odriveControl } from "./actuator/odrive-control.ts";

interface Runnable {
  readonly assembly: Assembly;
  hardware(inputs: Inputs, standIn: boolean): Control; // standIn: something that pretends to be the hardware
}
export const assemblies: Readonly<Record<string, Runnable>> = {
  actuator: { assembly: actuator, hardware: odriveControl },
};
