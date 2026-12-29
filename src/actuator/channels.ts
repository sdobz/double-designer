// What an assembly reports. Every control gives the same channels, so any study can read any trial.
export const channels = [
  "timeS", "setpoint", "motorPositionRev", "actuatorPositionDeg", "motorCurrentA",
  "supplyCurrentA", "supplyVoltageV", "motorTemperatureC", "driveTemperatureC",
] as const;
export type Channel = (typeof channels)[number];
export type Reading = Readonly<Record<Exclude<Channel, "timeS" | "setpoint">, number>>;
