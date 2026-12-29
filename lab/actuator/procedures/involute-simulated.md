---
experiment: slow-raise-lower
parts: { motor: ri50, drive: odrive-micro, reducer: involute-printed }
control: abs-greased
values:
  weightLb: 4.3
  balanceIn: 1.21875
  pivotIn: 10
  sweepDeg: 45
  speedDegPerS: 10
  passes: 3
  sampleS: 0.05
---

# Slow raise and lower, simulated involute

At 10 inches the weight makes 4.3 N·m when horizontal, about 0.12 N·m at the motor.
