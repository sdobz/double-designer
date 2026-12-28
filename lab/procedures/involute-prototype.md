---
experiment: ../experiments/slow-raise-lower.md
subject: ../prototypes/involute-abs.md
fixture: ../fixtures/tube-and-slug.md
values:
  pivotIn: 10
  sweepDeg: 45
  speedDegPerS: 10
  passes: 3
  sampleS: 0.05
  currentLimitA: 7
  motorTemperatureLimitC: 55
control:
  velocityGainNmPerRevS: 1.5
  velocityIntegratorGainNmPerRev: 3
---

# Slow raise and lower, printed involute

At 10 inches the weight makes 4.3 N·m when horizontal, about 0.12 N·m at the motor. The gains are the ones in the drive today. Apart from the
subject, this must stay the same as the other slow raise and lower procedures, or they can't be compared.

Read [shop-day.md](../../docs/shop-day.md) before running it.
