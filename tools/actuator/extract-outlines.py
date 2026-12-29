#!/usr/bin/env python3
"""Extract tooth outline points from the gears in a FreeCAD .FCStd file.

Runs inside FreeCAD (freecadcmd), which reads the curves and their placements:

    FCSTD=/path/to/Attempt.FCStd OUT=designs/attempt.outlines.json \
      nix shell --inputs-from . nixpkgs#freecad -c freecadcmd tools/actuator/extract-outlines.py < /dev/null

Under freecadcmd `__name__` is not "__main__", so main() is always called.
"""
import json
import os
import tempfile
from math import hypot
import zipfile

import FreeCAD
import Part

# key in the output: (member of the FCStd zip, inner radius, outer radius) in mm
GEARS = {
    "flexspline": ("InvoluteGear.Shape.brp", 34.75, 37.0),
    "circularSpline": ("InternalInvoluteGear.Shape.brp", 36.4, 38.25),
}


def outline(fcstd, member, inner, outer):
    """Sample [x, y] points on the gear outline, in the gear's own frame."""
    with zipfile.ZipFile(fcstd) as archive, \
         tempfile.NamedTemporaryFile(suffix=".brp", delete=False) as tmp:
        tmp.write(archive.read(member))
        path = tmp.name
    try:
        shape = Part.Shape()
        shape.read(path)
        shape.Placement = FreeCAD.Placement()
        lo, hi = inner - 0.01, outer + 0.01
        in_band = lambda p: lo <= hypot(p.x, p.y) <= hi
        samples = [edge.discretize(Number=9) for edge in shape.Edges]

        def planar(z, pts):
            return all(abs(p.z - z) < 1e-3 for p in pts)

        # The outline plane is the z-plane holding the most in-band edges.
        # The raw smallest vertex z is not usable for the flexspline: its
        # solid carries an axle foot down to z=-35, where only the axle
        # circle lies in the band, while the teeth sit at z=0 (and z=5).
        planes = sorted({round(v.Point.z, 6) for v in shape.Vertexes})
        z0 = max(planes, key=lambda z: (
            sum(1 for pts in samples if planar(z, pts) and all(in_band(p) for p in pts)),
            -z,
        ))

        points = []
        for pts in samples:
            # Keep only edges lying in the z0 plane at the tooth radii;
            # this drops the top face, vertical edges, axle hole and rim.
            if not planar(z0, pts) or not all(in_band(p) for p in pts):
                continue
            if all(abs(hypot(p.x, p.y) - outer) < 1e-4 for p in pts):
                continue  # seam arc: a full circle at r=outer is not a tooth edge
            points.extend([round(p.x, 6), round(p.y, 6)] for p in pts)
        return points
    finally:
        os.unlink(path)


def main():
    fcstd = os.environ["FCSTD"]
    data = {key: outline(fcstd, member, inner, outer)
            for key, (member, inner, outer) in GEARS.items()}
    with open(os.environ["OUT"], "w") as out:
        json.dump(data, out, separators=(",", ":"))
        out.write("\n")


main()
