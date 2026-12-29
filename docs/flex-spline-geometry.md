# Flexspline geometry

What the shape of a new flexspline has to do, and a proposed tooth. The baseline's own maths is in [mechanism.md](mechanism.md) and its
measurements in [baseline.md](baseline.md).

**The tooth is not an involute.** Involutes suit gears that roll on each other at a fixed distance. These teeth move in and out of their
gaps, so the flank comes from that motion. Only the baseline is involute.

How far to trust this: the formulas are for a thin ring with small deflection, checked by hand and with small scripts, not with FEA or a
real part. Material and fatigue advice is general knowledge. § Open lists what is undecided.

## Symbols

| Symbol | Meaning | Baseline |
|---|---|---|
| `z` | flexspline teeth; the ring has `z + 2` | 72 |
| `m` | module, in mm | 1 |
| `R` | radius of the middle of the wall, in mm | 34 |
| `t` | thickness of the continuous wall under the teeth, in mm | 1.425 |
| `w` | how far the wave generator pushes the wall out at the major axis, in mm | 1 |
| `r` | `w / m` | 1 |
| `φ` | arc angle from the major axis | |

The reduction depends on what stands still. With the ring fixed it is `z / 2` to 1. In our actuator the cup is fixed and the ring turns,
so it is `(z + 2) / 2` to 1.

## Bending

Pushing a ring into two lobes strains its surface, reversing twice per input turn:

    strain = 1.5 * w * t / R²

Nominal stress, with the same bore, before stress concentration at the tooth roots (allow up to 2 times):

| | Strain | Stainless or alloy steel | Aluminium |
|---|---|---|---|
| Baseline | 0.18% | 390-415 MPa | 150 MPa |
| 72 teeth, `t` 0.8, `w` 1 | 0.11% | 225-240 MPa | 85 MPa |
| 72 teeth, `t` 0.8, `w` 0.75 | 0.08% | 170-180 MPa | 65 MPa |

- Only the continuous wall counts. Thick teeth are fine; a thick band under them is not.
- A wave made of four blended arcs bends more evenly than an ellipse. In theory it has up to 20% less peak strain for the same `w`.
- In a cup the closed end stays round, so `w` shrinks towards it: by about 13% across a 5 mm face in a cup 37 mm deep. A tooth is exactly
  right at one depth only.

## The tooth's path

A flexspline tooth, relative to the ring gap it sits in at the major axis:

    sideways(φ) = m * φ - (w / 2) * sin(2φ)
    outOfGap(φ) = w * (1 - cos(2φ))

For the baseline this agrees with the exact ellipse within about 0.02 mm. The tooth also tilts relative to the gap by about
`2 * w * sin(2φ) / R`: 3.2° at most in the baseline, or 0.1 mm over the height of a tooth. That is more than the baseline's overlap, so it
can't be ignored.

Two surfaces can touch without colliding only if their shared tangent follows the path. Measured from the radial direction, the flank
angle where they touch at `φ` must be:

    tan(flank angle) = (m - w * cos(2φ)) / (2 * w * sin(2φ))

With `r` = 1 this is `tan(φ) / 2`: 0° at the seat, 16° at 30°, 27° at 45°, 41° at 60°. The baseline's flank is about 20°, which is right at
one place only, near 36°. Its overlap, up to 0.058 mm, is at 54° to 62°.

## Flank angle buys displacement

With `r` = 1 a seated tooth moves straight out, and doesn't slide at the seat. With `r` below 1 it drifts sideways there. The required
angle is then never below

    tan(smallest flank angle) = sqrt(1 - r²) / (2r)          at cos(2φ) = r

| `r` | Smallest flank angle | Where |
|---|---|---|
| 1 | 0° | at the seat |
| 0.9 | 14° | 13° |
| 0.8 | 21° | 18° |
| 0.75 | 24° | 21° |
| 0.7 | 27° | 23° |

So steeper flanks allow less displacement and less strain. To compare angles, straight-sided teeth were simulated, with tilt but without
the ring's curvature. The tallest usable engagement, in modules, with 0.05 `m` of clearance per side:

| Flank angle | `r` = 1 | `r` = 0.8 | `r` = 0.7 |
|---|---|---|---|
| 20° | 1.40 | 0.55 | none |
| 30° | 1.90 | 1.25 | 0.80 |
| 35° | 1.95 | 1.45 | 1.10 |
| 40° | 2.00 | 1.55 | 1.30 |

The baseline engages 1.6 modules at 20°, over the 1.40 limit.

What steeper flanks and a smaller `r` cost:

- about twice the radial force on the wave generator bearing at 35° as at 20°;
- easier ratcheting under overload;
- sliding at the seat, and some backlash.

## Proposed tooth: the half path

Each flank is a half-size copy of the path. The ring's flank is `path(φ) / 2`, and the flexspline's is the same curve turned by 180°.

When the tooth has moved by `path(φ)`, the two flanks meet at their points for `φ`. One is there the other turned about that point, so
their tangents agree and they curve away from each other: they touch and don't cross. That holds for every `φ` on the flank, so contact
moves smoothly along it. A numerical check with `r` = 0.75, without tilt, found touching and no overlap from 21° to 59°.

- **Where the flank starts:** at the `φ` of the smallest flank angle above. Closer to the seat the path turns back sideways, and a flank
  can't follow it. With `r` = 0.75, flanks touch from about 21°, at 24°, and steepen to 34° at 45° and 47° at 60°. The seat has clearance.
- **Tilt:** the half-size copy leaves it out. § Construction follows the tooth's true motion instead, which includes it.
- **Sliding stays.** The teeth wedge and don't roll, so geometry decides where they slide, not whether. Sliding is slowest near the seat,
  so that is where the load belongs.

Starting point: `r` 0.75, contact from 21° to about 45°, clearance beyond, engagement about 1.2 modules, `t` 0.8 mm.

## Construction

How `src/assemblies/actuator/reducer/half-path.ts` builds the tooth. This replaces the half-size copy with its exact form: at each `φ` the point of contact
moves along the ring at **half the velocity of the tooth there**, tilt included. In the tooth's own frame it then moves at minus half. Both
flanks run along the velocity, so their tangents always agree.

1. **Pitch curve.** The teeth ride on the middle of the wall, because that is the line that keeps its length. It is an ellipse with
   semi-major axis `R + w` and perimeter `2πR`. The flanks start at radius 36 mm, so `R` is 36 minus the tooth's depth and half the wall.
2. **Contact starts** where the angle of the velocity is smallest, at the height where the flanks start. That is about 23° for the
   proposed tooth, and 25.5° of flank angle. The simple formula gives 21° and 24°.
3. **Thickness.** Where their flanks start, the teeth of both gears are equally thick.
4. **Flanks.** Follow the point of contact from there to the end of contact in 60 midpoint steps, noting it in both teeth's frames. A
   polynomial of degree 4 gives half the thickness of a tooth against the distance along it, for each gear.
5. **Tip:** an arc tangent to the end of the flank. It is tighter than the path, so the gap opens after contact ends.
6. **Root:** the flank runs on straight to the root, 0.15 `m` below the other gear's tips, with a fillet of the wheel's tip radius. If that
   doesn't fit between two teeth, the largest that does is used.
7. **Clearance:** each gear's flanks and tips are set back by half of it.

`tools/actuator/half-path.ts` measures the largest overlap, every half degree from 0 to 90°:

| Change from the proposed tooth | Result |
|---|---|
| none, 0.03 mm clearance | no overlap, never closer than 0.0297 mm |
| no clearance | 0.0003 mm overlap |
| no clearance, and one of: 100 teeth, `r` 0.6, `r` 1, contact to 60°, engagement 1.6, wheel 0.5 mm | 0.0003 mm or less |

So tilt needs no clearance, and what is left is for making the parts. Extreme settings together can still collide: at 120 teeth a 0.5 mm
fillet reaches the ring's tips.

## Principles

1. **Chosen wave:** `r` is exact at one chosen depth of the cup.
2. **Even bending:** the largest change in curvature is as small as possible, with the perimeter unchanged.
3. **Following flank:** where teeth touch, the tangent matches the path.
4. **No overlap:** the gap is at least 0 at every `φ`, at the front, middle and back of the face.
5. **Loaded near the seat:** contact at small `φ`, then a gap that grows smoothly.
6. **Clear exit:** tips clear each other at the minor axis.
7. **Gentle root:** the thinnest wall that carries the torque, with the largest fillet that fits.
8. **Grindable:** no hollow in the flexspline is tighter than the grinding wheel's tip.

All but the seventh are pure geometry, and can be measured.

## The actuator

A general actuator: CubeMars RI50 KV100 motor, ODrive Micro, aluminium case. The motor is rated 0.58 N·m at 4.8 A, with 1.67 N·m peak.
The drive gives 3.5 A continuous and 7 A peak at up to 30 V, so the drive is the limit. The drive's amps are
peak, for which the motor gives 8.27 / KV = 0.083 N·m/A. The motor's own ratings are consistent with RMS amps. With 70% efficiency and 24 V
assumed:

| Ratio | Continuous | Peak | No-load speed |
|---|---|---|---|
| 37:1, 72 teeth | 7.5 N·m | 15 N·m | 65 rpm |
| 51:1, 100 teeth | 10 N·m | 21 N·m | 47 rpm |

100 teeth on the same diameter means `m` 0.72, which also cuts `w` and the strain by 28%. The cost is smaller teeth.

## Cup

- **First choice:** one piece of 17-4PH or 15-5PH stainless steel. Machine it soft, age-harden it, then grind the teeth. Not 304, which is
  soft and galls.
- **Two parts:** a toothed ring with a thin wall on a 0.3-0.4 mm tube. At 15 N·m a 0.3 mm tube has only about 7 MPa of shear, though
  buckling still needs a check. The joint flexes with every wave, so it is the likely place to fail. Keep it away from the teeth.
- **No cup:** a "pancake" drive uses a plain toothed ring, and a second internal ring for the output. It has no coning and can be ground
  straight through. It needs a second ring, whose teeth have a different path, and usually has more backlash.

## Making it

The flexspline is ground on a CNC surface grinder and a 4th axis, in many passes of a wheel dressed to a round tip.

- **Tip radius:** with 35° flanks the bottom of a gap is about 0.66 mm wide at `m` 1 and 0.48 mm at `m` 0.72. The tip radius must be about
  0.3 or 0.2 mm. It becomes the root fillet.
- **Ridges** between passes are `step² / (8 * tip radius)` high: about 1 µm for 0.05 mm steps and a 0.3 mm tip. Wheel wear is the bigger worry.
- **Run-out:** a 200 mm wheel cutting 2.3 mm deep needs about 21 mm clear behind the teeth.
- **The ring** can't be ground this way, because the wheel doesn't fit in its bore. Wire EDM it, or shape it on the mill with a
  single-point tool. Make it a steel insert in the case.

## Open

- Cup or pancake, which depends on whether backlash matters more than torque.
- 37:1 or 51:1, which depends on the smallest tip radius the wheels hold.
- Material, wall thickness and fatigue life, which need a proper stress calculation with the torque above.

## Sources

[RI50 KV100](https://www.cubemars.com/product/ri50-kv100-frameless-inrunner-torque-motor.html) and
[its ratings](https://pendulumrobotics.com/products/cubemars-ri50-kv100-frameless-inrunner-torque-motor),
[ODrive Micro](https://shop.odriverobotics.com/products/odrive-micro),
[flexspline materials](https://www.greattaiwangear.com/blog/cobot-joint-gears/).
