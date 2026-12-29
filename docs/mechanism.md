# Mechanism

The maths of the flexed state. Signatures of the shapes are in [reducer-interfaces.md](reducer-interfaces.md); why the model looks like this is
in [architecture.md](architecture.md) § Mechanism model.

## Motion

The circular spline is fixed, centred on the origin, with a gap on +x. The wave generator turns by `angleRad`, counterclockwise. At
angle 0 its major axis is on +x, and so is flexspline tooth 0.

The flexed pitch curve is an ellipse that turns with the wave generator:

- semi-major axis `A` = the circular spline's pitch radius, `teeth * moduleMm / 2` (37);
- its perimeter is the flexspline's pitch circumference, `π * teeth * moduleMm` (72π). That fixes the semi-minor axis `B` (34.986).

The flexspline rolls inside the circular spline without slipping, so in the wave generator's frame the teeth travel backwards along the
ellipse by `A * angleRad`. Measured in tooth pitches, that is `phase = A * angleRad / (π * moduleMm)`, using the flexspline's module.
Tooth `k` sits `k - phase` pitches of arc from the major axis. One full turn moves every tooth back by two teeth.

## Arc length as a sine series

- `t` is the ellipse's own angle: the point is `(A cos t, B sin t)`.
- `arc` is arc length scaled so that the whole curve is 2π. The arc angle of a tooth is its `arc`, measured from the major axis.

    arc = t + toArc * sin(2t)                                              good to about 0.002 mm; only used to choose a tooth
    t = arc + toAngle[0] * sin(2 arc) + toAngle[1] * sin(4 arc) + toAngle[2] * sin(6 arc)      good to about 0.00001 mm

The coefficients are parameters, computed when a design is bound. The scalar graph sees only `sin`, `mul` and `add`.

## Ellipse helpers: `src/assemblies/actuator/reducer/flex-path.ts`

```ts
interface ArcSeries { readonly toArc: number; readonly toAngle: readonly [number, number, number] }
export function solveSemiMinorMm(semiMajorMm: number, perimeterMm: number): number;
export function arcSeries(semiMajorMm: number, semiMinorMm: number): ArcSeries;
```

`mean(f)` is a private helper: the average of `f(t)` over the 256 angles `t = 2π * i / 256`. For a smooth periodic function that is
accurate to rounding. `speed(t) = hypot(A * sin(t), B * cos(t))`, and the perimeter is `2π * mean(speed)`.

- `solveSemiMinorMm`: bisect `B` between 0 and `perimeterMm / (2π)`, 60 times. A larger `B` gives a larger perimeter.
- `arcSeries`, in this order:
  1. for `j` = 1 to 6, `forward[j] = mean(speed(t) * cos(2j * t)) / (j * mean(speed))`;
  2. `arcOf(t) = t + Σ forward[j] * sin(2j * t)`, over all six;
  3. `toArc = forward[1]`;
  4. for `j` = 1 to 3, `toAngle[j - 1] = mean(cos(2j * arcOf(t))) / j`.

For the baseline, `toArc` is about -0.0140 and `toAngle` about 0.0140, 0.000245 and 0.0000066.

## Flexed shapes: `src/assemblies/actuator/reducer/flexed.ts`

```ts
export function flexedFlexspline(): Shape;
export function waveGenerator(): Shape;
export function flexParams(design: Design): Params;                       // everything that doesn't depend on the angle
export function angleParams(design: Design, angleRad: number): Params;
interface ToothPose { readonly xMm: number; readonly yMm: number; readonly normalRad: number }
export function toothPose(params: Params, index: number): ToothPose;      // params: flexParams and angleParams merged with gearParams
```

Below, `p(name)` is `param("flex." + name)` and `f(name)` is `param("flexspline." + name)`. The `flexspline.` ones come from `gearParams`.

    tooth  = translate(intersection(circle(f(outerRadiusMm)), involuteTooth(f(baseRadiusMm), f(baseHalfAngleRad))), p(toothShiftMm), 0)
    path   = { semiMajorMm: p(semiMajorMm), semiMinorMm: p(semiMinorMm), toArc: p(toArc), toAngle: [p(toAngle1), p(toAngle2), p(toAngle3)] }
    teeth  = alongEllipse(tooth, path, f(teeth), p(phase))
    body   = ellipse(p(rootMajorMm), p(rootMinorMm))
    inside = ellipse(p(wallMajorMm), p(wallMinorMm))

    flexedFlexspline() = rotate(subtract(union(teeth, body), inside), p(waveAngleRad))
    waveGenerator()    = rotate(inside, p(waveAngleRad))

The root and the inner wall are ellipses with both semi-axes shortened, which is within about 1 µm of a true offset (see
[baseline.md](baseline.md)). The wave generator is drawn solid and fills the flexspline: bearing and cam are not told apart.

| Parameter, after `flex.` | From | Value |
|---|---|---|
| `semiMajorMm`, `semiMinorMm` | `flexParams` | `A` and `B` above |
| `toArc`, `toAngle1`, `toAngle2`, `toAngle3` | `flexParams` | `arcSeries(A, B)` |
| `toothShiftMm` | `flexParams` | minus the flexspline's pitch radius (-36) |
| `rootMajorMm`, `rootMinorMm` | `flexParams` | `A` and `B`, minus (pitch radius - half `rootDiameterMm`) (1.25) |
| `wallMajorMm`, `wallMinorMm` | `flexParams` | `A` and `B`, minus `pitchToInnerWallMm` (2.675) |
| `waveAngleRad` | `angleParams` | `angleRad` |
| `phase` | `angleParams` | `A * angleRad / (π * flexspline.moduleMm)` |

`toothPose` says where tooth `index` is, in the fixed frame. The point is on the pitch curve, and `normalRad` is the direction the tooth
points. It reads `A`, `B`, `toAngle1` to `toAngle3`, `phase`, `waveAngleRad` and `flexspline.teeth` from `params`:

    arc = 2π * (index - phase) / teeth,   t from the series above
    (ex, ey) = (A cos t, B sin t), turned counterclockwise by waveAngleRad
    normalRad = atan2(A sin t, B cos t) + waveAngleRad     (not wrapped to any range)

Check, worked by hand: at `angleRad` 1.0019, tooth 0 is at (35.5055, -0.5419) and points at -0.0640 rad, give or take 0.001.

## Overlap: `src/sdf/penetration.ts` and `src/assemblies/actuator/reducer/tooth-overlap.ts`

```ts
interface Box { readonly x0: number; readonly x1: number; readonly y0: number; readonly y1: number }
export function penetrationMm(of: Field, into: Field, box: Box, stepMm: number): number;
export function toothOverlap(design: Design): (arcAngleRad: number) => number;
```

**Overlap** is the deepest that any outline point of one gear lies inside the other, in mm. If nothing overlaps it is negative, and
its size is the clearance.

- `penetrationMm` finds outline points of `of` in the box, and returns the largest `-into(point)`, or `-Infinity` if there are none.
  The grid has `Math.round((x1 - x0) / stepMm)` equal steps across, and the same in y. For each pair of neighbouring grid points, across
  and up, where exactly one has `of < 0`, bisect between them 30 times to get the outline point. Evaluate `of` once per grid point.
- `toothOverlap` compiles `flexedFlexspline()` and `circularSpline()` once, and binds the circular spline once. For an arc angle it:
  1. takes the wave angle that puts tooth 0 at that arc angle: `-arcAngleRad * teeth * moduleMm / (2 * A)`, with the flexspline's `teeth`
     and `moduleMm`, and `A` read from `flexParams`;
  2. binds the flexspline there, and gets `toothPose(params, 0)`;
  3. looks at both fields in the tooth's own frame: `(u, v)` is the point `pose + u * (cos n, sin n) + v * (-sin n, cos n)`, `n = normalRad`;
  4. returns the larger of `penetrationMm(flex, circular, box, 0.02)` and `penetrationMm(circular, flex, box, 0.02)`, with the box
     `{ x0: -1.25 * m, x1: 1.6 * m, y0: -1.5 * m, y1: 1.5 * m }` and `m` the module. That box holds one flexspline tooth and no part of its neighbours.

Every tooth makes the same motion, so tooth 0 stands for all of them, and by symmetry 0 to 90° covers everything.
Worked by hand from the tooth's leading tip corner: about 0.052 mm at 59°. At 90° a tip faces a tip, 0.414 mm clear.

## Overlap table: `tools/actuator/overlap.ts`

`nix develop -c node tools/actuator/overlap.ts` reads `lab/actuator/parts/reducer/involute-printed.md` and prints a Markdown table and nothing else. It measures each whole
degree of arc angle from 0 to 90. `mm` is the overlap:

    | Arc angle from major axis | Overlap in mm |
    |---|---|
    | 59° | 0.052 |
    | 90° | none, 0.41 clear |

- A row for each degree below 90 whose overlap is at least 0.0005, as `mm.toFixed(3)`.
- Always a last row for 90°: `none, <(-mm).toFixed(2)> clear`, or `mm.toFixed(3)` if it does overlap.

`docs/baseline.md` holds this table, and the acceptance test compares the two.
