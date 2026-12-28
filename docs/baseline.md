# Baseline design

Source: `/mnt/f/Dropbox/StrainWave/Printums/Attempt.FCStd`. Raw values: `designs/attempt.raw.json`, regenerated with
`tools/extract-fcstd.py FILE.FCStd > designs/attempt.raw.json`.

| mm unless noted | Flexspline | Circular spline |
|---|---|---|
| Teeth | 72 | 74 |
| Module | 1 | 1 |
| Pressure angle | 20° | 20° |
| Pitch diameter | 72 | 74 |
| Tip diameter | 74 | 72.8 (`head` = -0.4) |
| Root diameter | 69.5 | 76.5 |
| Backlash, shift, fillets | 0 | 0 |

Flexed pitch curve: an ellipse, major 74 (the circular spline's pitch diameter), minor 69.972. The minor axis is solved so
the perimeter stays 72π.

Pitch curve to flexspline inner wall: 2.675. Bearing thickness: 8.

Notes:

- In sheet `EllipseBearingCalc`, the names `EBearingMinor` and `EBearingMajor` are swapped.
- The bearing path is an ellipse with shortened axes, not a true offset of the pitch ellipse. At 2.675 mm the two differ by about 1 µm.

## Tooth outlines to validate against

The FCStd is a zip. `InvoluteGear.Shape.brp` and `InternalInvoluteGear.Shape.brp` are ASCII BREP files with the outlines
FreeCAD actually generated, in the undeformed state. There is no reference for the flexed state.

`designs/attempt.outlines.json` holds points sampled from them. `tools/extract-outlines.py` regenerates it, and runs inside FreeCAD
because that reads the curves and their placements for us:

```bash
FCSTD=/mnt/f/Dropbox/StrainWave/Printums/Attempt.FCStd OUT=designs/attempt.outlines.json \
  nix shell --inputs-from . nixpkgs#freecad -c freecadcmd tools/extract-outlines.py < /dev/null
```

Points are in each gear's own frame, with its placement removed. They cover the whole outline: flanks, tips and roots of every tooth.
Tips and roots are straight chords, not arcs. On our arcs, the worst chord (a circular spline tip) is about 0.0044 mm off.

Largest distance from the sampled points to our boundary, with `gearParams` bound from `designs/baseline.json` (a point is on a
tip or root if its radius is within 0.006 mm of the inner or outer radius above). FreeCAD's fitted flanks follow a true involute —
every sampled flank point lies within 0.0007 mm of our boundary, at the limit of the 1 µm rounding of the points — while its tips and roots are straight chords, not arcs.

- Measured: flexspline flanks, 0.0000006 mm.
- Measured: flexspline tips and roots, 0.00214 mm, at (33.140, -10.449).
- Measured: circularSpline flanks, 0.0000006 mm.
- Measured: circularSpline tips and roots, 0.00449 mm, at (12.125, 34.317), a tip chord.

## First estimate of overlap

From a throwaway script using the rigid-tooth model in `architecture.md`. **Unverified**; milestone 03 should confirm or refute it.

| Angle from major axis | Overlap |
|---|---|
| 0-8° | up to about 0.003 mm |
| about 55-63° | up to about 0.06 mm, at the tooth tips |
| 90° | none, 0.41 mm clear |

With the whole gear in view a pixel is roughly 0.1 mm, so this overlap is invisible without zooming in.
