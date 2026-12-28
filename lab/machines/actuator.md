---
motor:
  torqueConstantNmPerA: 0.0827
  phaseResistanceOhm: 0.708
  inertiaKgM2: 0.0001
supplyVoltageV: 24
channels:
  [timeS, setpoint, motorPositionRev, actuatorPositionDeg, motorCurrentA, supplyCurrentA, supplyVoltageV, motorTemperatureC, driveTemperatureC]
---

# Actuator

A CubeMars RI50 KV100 motor and an ODrive Micro, driving a strain wave reducer whose cup is fixed and whose ring turns the output.

- **Torque constant:** 8.27 / KV, as ODrive defines it for its own amps. Resistance is what the drive measured at calibration.
- **Inertia** is a guess for the rotor, wave generator and load together, seen by the motor. It hardly matters at slow, steady speed.
- **Supply voltage** is a guess, and only used by simulations.
- **Actuator position** is 0 with the test stand's tube horizontal, and positive when the weight is above that. -90 is hanging.
