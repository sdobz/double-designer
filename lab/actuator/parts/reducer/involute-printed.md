---
variant: involute
flexspline:
  teeth: 72
  moduleMm: 1
  pressureAngleDeg: 20
  tipDiameterMm: 74
  rootDiameterMm: 69.5
  pitchToInnerWallMm: 2.675
circularSpline:
  teeth: 74
  moduleMm: 1
  pressureAngleDeg: 20
  tipDiameterMm: 72.8
  rootDiameterMm: 76.5
  outsideDiameterMm: 80
---

# Involute, as printed

The tooth profile of the printed prototype. The values come from the spreadsheet in `Attempt.FCStd`; see
[baseline.md](../../../../docs/baseline.md).

- **Size** follows from 3" × 0.188" tube, which a metal cup would have been cut from: 72 teeth is the smallest even number that leaves
  0.8 mm under the teeth.
- **Module 1, 20°** are standard, so the teeth could be drawn with a gear tool.
- **Two teeth of difference** is the least a two-lobed wave generator allows.
- **Circular spline tip, 72.8 mm:** cut back by 0.4 mm. The reason isn't recorded.
- **Backlash and clearance** are 0. On paper the teeth overlap by up to 0.058 mm, so the print works because of its tolerances and flex.
