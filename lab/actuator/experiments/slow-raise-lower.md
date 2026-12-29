---
parameters: [weightLb, balanceIn, pivotIn, sweepDeg, speedDegPerS, passes, sampleS]
needs: [actuatorPositionDeg, motorCurrentA, motorTemperatureC]
before:
  - { phase: approaching, velocity: speedDegPerS, until: -sweepDeg }
repeat:
  - { phase: raising, velocity: speedDegPerS, until: sweepDeg }
  - { phase: lowering, velocity: -speedDegPerS, until: -sweepDeg }
after:
  - { phase: returning, velocity: -speedDegPerS, until: -85 }
---

# Slow raise and lower

Raises a known weight slowly through horizontal and lowers it over the same angles, `passes` times. It starts and ends with the weight hanging.

Lowering gives back the energy that raising took, so whatever the motor put in over the round trip was lost. That holds even if the
motion sticks and slips, and whatever the drive's gains.

- The motor may stand still for a few seconds at first and at each turn, while the drive builds up torque against friction.
- `weightLb`, `balanceIn`: the tube and slug of [test-stand.md](../../../docs/test-stand.md) together, and how far their balance point is from the joint.
- `pivotIn`: where the tube is clamped, from the joint. The torque about the output is `weightLb * (pivotIn - balanceIn)` when horizontal, times
  the cosine of the angle from horizontal.
- `sweepDeg`: how far it goes either side of horizontal.
- A step ends when the output passes its angle. It fails if that takes twice as long as it should, plus 5 s.
- A trial stops at the drive's temperature limit.
