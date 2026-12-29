# Reducer interfaces

Names, signatures and data shapes of the actuator's reducer, in `src/assemblies/actuator/reducer/`. The program's are in [interfaces.md](interfaces.md), and the
maths is in [mechanism.md](mechanism.md).

Shapes that only the reducer uses:

```ts
// tooth.ts and flex-path.ts
export function involuteTooth(baseRadiusMm: Value, baseHalfAngleRad: Value): Shape; // centred on +x, no tip or root
export function alongEllipse(child: Shape, path: EllipsePath, count: Value, phase: Value): Shape;
```

## Involute configurations: `src/assemblies/actuator/reducer/involute.ts`

`lab/actuator/parts/reducer/involute-printed.md` is the reducer the app shows. The values are from [baseline.md](baseline.md) and
`designs/attempt.raw.json`. The app imports its text with Vite's `?raw`, and `frontmatter` from `src/lab/markdown.ts` reads the values.

```ts
interface Gear {
  readonly teeth: number;
  readonly moduleMm: number;
  readonly pressureAngleDeg: number;
  readonly tipDiameterMm: number;
  readonly rootDiameterMm: number;
}
export interface Involute {
  readonly flexspline: Gear & { readonly pitchToInnerWallMm: number };
  readonly circularSpline: Gear & { readonly outsideDiameterMm: number };
}
export function parseInvolute(json: unknown): Involute; // drops other fields; throws Error on the first problem
```

Checks run in this order, for the configuration and then for `flexspline` before `circularSpline`. `<gear>` is the gear's key:

| Problem | Message |
|---|---|
| the configuration isn't an object | `the configuration must be an object` |
| a gear isn't an object | `<gear> must be an object` |
| a field isn't a finite number above 0 | `<gear>.<field> must be a positive number` |
| `teeth` isn't whole, or is below 3 | `<gear>.teeth must be a whole number of at least 3` |
| flexspline tip <= root | `flexspline.tipDiameterMm must be larger than rootDiameterMm` |
| circular spline root <= tip | `circularSpline.rootDiameterMm must be larger than tipDiameterMm` |
| circular spline outside <= root | `circularSpline.outsideDiameterMm must be larger than rootDiameterMm` |
| the smaller of tip and root < `teeth * moduleMm * cos(pressure angle)` | `<gear>: teeth must start outside the base circle` |
| `pitchToInnerWallMm` <= (flexspline pitch diameter - root) / 2 | `flexspline.pitchToInnerWallMm must be larger than the depth of the teeth` |
| circular spline pitch diameter <= flexspline's, or >= 1.5 times it | `circularSpline pitch diameter must be between 1 and 1.5 times the flexspline's` |

The last two run once, after both gears' base circle checks. A pitch diameter is `teeth * moduleMm`.
Use a type guard `isRecord(value: unknown): value is Record<string, unknown>`, not casts or `any`.

`designs/attempt.outlines.json` holds points on the outlines FreeCAD generated, in mm, for checking only. The app never loads it:
`{ "flexspline": [[x, y], ...], "circularSpline": [[x, y], ...] }`. See [baseline.md](baseline.md) § Tooth outlines.

## Gears: `src/assemblies/actuator/reducer/gears.ts`

```ts
export function flexspline(): Shape;
export function circularSpline(): Shape;
export function gearParams(design: Involute): Params; // for both gears
```

Both are undeformed and centred on the origin. A flexspline tooth is centred on +x, and so is a gap of the circular spline.
The flexspline is solid here. The flexed one, its inner wall and the wave generator are in [mechanism.md](mechanism.md).

The circular spline is a disc with a gear-shaped hole, so both gears use one private function `toothedDisc(gear)`, where `gear` is
`"flexspline"` or `"circularSpline"` and prefixes the parameter names:

    intersection(circle(outerRadiusMm), union(circle(innerRadiusMm), polarRepeat(involuteTooth(baseRadiusMm, baseHalfAngleRad), teeth)))

- `flexspline()` is `toothedDisc("flexspline")`.
- `circularSpline()` is `subtract(circle(param("circularSpline.outsideRadiusMm")), toothedDisc("circularSpline"))`.

| Parameter, after `<gear>.` | Value |
|---|---|
| `teeth` | `teeth` |
| `innerRadiusMm` | half the smaller of tip and root diameter |
| `outerRadiusMm` | half the larger |
| `baseRadiusMm` | `teeth * moduleMm / 2 * cos(a)`, with `a` the pressure angle in radians |
| `baseHalfAngleRad` | `π / (2 * teeth) + tan(a) - a` |
| `outsideRadiusMm` | half `outsideDiameterMm`; circular spline only |

Tooth and gap are equally wide on the pitch circle, because the baseline has no backlash or shift.
