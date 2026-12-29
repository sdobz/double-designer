// The actuator, as the program sees it. Each step of an experiment turns the output at a speed until it passes an angle.
import type { Assembly } from "../../lab/assembly.ts";
import { channels, type ActuatorCommand, type ActuatorReading } from "./channels.ts";
import { driveSettings } from "./drive.ts";
import { simulatedControl } from "./simulated-control.ts";

export const actuator: Assembly<ActuatorCommand, ActuatorReading> = {
  channels,
  readStep(_, numberAt) {
    const setpoint = numberAt("velocity");
    const untilDeg = numberAt("until");
    return {
      command: { setpoint },
      done: ({ actuatorPositionDeg }) => Math.sign(setpoint) * (untilDeg - actuatorPositionDeg) <= 0,
      expectedS: ({ actuatorPositionDeg }) => Math.abs((untilDeg - actuatorPositionDeg) / setpoint),
      progress: ({ actuatorPositionDeg }) => `it is at ${actuatorPositionDeg.toFixed(1)}°`,
    };
  },
  stopReason: (inputs, { motorTemperatureC }) =>
    motorTemperatureC >= driveSettings(inputs).motorTemperatureLimitC ? `the motor reached ${motorTemperatureC.toFixed(0)} °C` : undefined,
  simulate: simulatedControl,
};
