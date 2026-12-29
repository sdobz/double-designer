// What the actuator is told, and what it reports. Its simulation and its hardware use the same channels.
import type { Sample } from "../../lab/trial.ts";

export const channels = [
  "motorPositionRev", "actuatorPositionDeg", "motorCurrentA",
  "supplyCurrentA", "supplyVoltageV", "motorTemperatureC", "driveTemperatureC",
] as const;
export type ActuatorReading = Readonly<Record<(typeof channels)[number], number>>;
export type ActuatorCommand = { readonly setpoint: number }; // the output's speed, in degrees per second
export type ActuatorSample = Sample<ActuatorCommand, ActuatorReading>;
