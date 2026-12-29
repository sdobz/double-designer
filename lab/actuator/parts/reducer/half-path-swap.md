---
variant: half-path
teeth: 72
displacement: 1.0
contactEndDeg: 45
engagement: 1.2
clearanceMm: 0.15
wallMm: 1.925
wheelTipMm: 0.4
---

# Half path, to fit the printed reducer

The half-path tooth in the existing prototype, with as little else changed as possible. It is for the first comparison with
[involute-printed.md](involute-printed.md), not the best half-path tooth. The parameters are explained in
[flex-spline-geometry.md](../../../../docs/flex-spline-geometry.md).

- **Teeth, 72:** the same ratio.
- **Displacement 1.0, wall 1.925 mm:** together they put the inside of the flexspline where the involute one has it, within 0.001 mm, so the
  wave generator and its bearing stay. The wall is 0.5 mm thicker than the involute one's, because these teeth are shallower.
- **Contact to 45° and engagement 1.2** are the proposed tooth's.
- **Clearance 0.15 mm:** a guess for a Bambu X1C with a 0.4 mm nozzle, to be replaced by a print test.
- **Fillet 0.4 mm** (`wheelTipMm`): nothing is ground here. It only has to be easy for a 0.4 mm nozzle to follow.

On paper nothing overlaps, and the closest gap is 0.08 mm. The narrowest part of a tooth is about 0.8 mm, or two lines of the nozzle.
The ring's outside diameter comes out below 80 mm and must be made to match.

## Print test

Before printing whole parts, print short arcs of both profiles with clearances of 0.05, 0.10, 0.15, 0.20 and 0.25 mm, in the material, orientation and
settings of the real parts. Use the smallest that goes together by hand without sanding, and write down here what it was.
