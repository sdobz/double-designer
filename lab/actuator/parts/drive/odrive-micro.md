---
supplyVoltageV: 24
velocityGainNmPerRevS: 1.5
velocityIntegratorGainNmPerRev: 3
currentLimitA: 7
motorTemperatureLimitC: 55
---

# ODrive Micro

- **Gains** are the ones in the drive today, per turn of the *output*.
- **Limits:** a trial stops at the temperature limit. The drive never gives more than the current limit, about 0.58 N·m.
- **Supply voltage** is a guess, and only used by the simulation. A trial on hardware records the real one.
