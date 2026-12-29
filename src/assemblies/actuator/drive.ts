// The settings of the drive, from its configuration. The names and units are the ODrive's, per turn of the output.
import type { Inputs } from "../../lab/inputs.ts";
import { numberField } from "../../lab/markdown.ts";

export interface DriveSettings {
  readonly velocityGainNmPerRevS: number;
  readonly velocityIntegratorGainNmPerRev: number;
  readonly currentLimitA: number;
  readonly motorTemperatureLimitC: number;
}

export function driveSettings({ parts: { drive } }: Pick<Inputs, "parts">): DriveSettings {
  return {
    velocityGainNmPerRevS: numberField(drive.fields, "velocityGainNmPerRevS"),
    velocityIntegratorGainNmPerRev: numberField(drive.fields, "velocityIntegratorGainNmPerRev"),
    currentLimitA: numberField(drive.fields, "currentLimitA"),
    motorTemperatureLimitC: numberField(drive.fields, "motorTemperatureLimitC"),
  };
}
