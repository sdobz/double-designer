# Friction

How the simulation works out what a reducer loses to friction, and how a study finds the same number from a trial. The words are defined in
[assemblies.md](assemblies.md).

## Teeth: `src/assemblies/actuator/reducer/tooth-contact.ts` and `tooth-friction.ts`

Rigid teeth say where the gears touch and how fast they slide, but not how hard they press. So each tooth is given a stiffness.

1. **Depth.** For tooth 0 at each whole degree of arc from the major axis, 0 to 90, and for the ring turned by up to 0.3 mm either way in steps of
   0.01 mm: the deepest that the outline of one gear lies inside the other. Negative is a gap.
2. **Sliding.** At that point, the tooth's velocity along the surface, in mm per radian of the motor. The cup stands still, so teeth pass
   the wave generator exactly as fast as it turns.
3. **Every tooth** follows the same path, so the table serves all 72 at their own places. The two lobes are alike, and the two sides of a
   lobe mirror each other with the ring turned the other way.
4. **Load.** A tooth pressed in by `depth` pushes back with `stiffness * depth`, and stores `stiffness * depth² / 2`. The ring's torque is how
   fast the stored energy of all teeth grows as it turns. Bisect the turn until that equals the load.
5. **Loss.** Sum `friction coefficient * stiffness * depth * sliding` over the teeth that touch. Work per radian is torque, so that is the
   torque lost at the motor. Average it over 5 places of the wave generator between one tooth and the next.

With the guesses of [abs-greased.md](../lab/actuator/control/abs-greased.md), printed by `node tools/actuator/tooth-friction.ts`:

| Load, N·m | Involute, N·m at the motor | Half path, N·m at the motor |
|---|---|---|
| 0 | 0.046 | 0.000 |
| 2 | 0.047 | 0.009 |
| 4 | 0.050 | 0.020 |
| 6 | 0.055 | 0.031 |
| 8 | 0.060 | 0.043 |
| 10 | 0.064 | 0.054 |

- The involute drags without any load, because its teeth overlap. The half path has a gap, so it doesn't.
- As the load grows, its share grows, and the two come closer.
- **Which tooth is better depends on the stiffness, which is a guess.** It sets how hard the involute's overlapping teeth are squeezed, and
  hardly matters to the half path. The friction coefficient scales every loss alike, so it doesn't change the order. At 4 N·m:

| Stiffness, N/mm | Involute | Half path |
|---|---|---|
| 200 | 0.021 | 0.022 |
| 400 | 0.031 | 0.021 |
| 750, assumed | 0.050 | 0.020 |
| 1500 | 0.094 | 0.018 |

  A real cup bends away from overlapping teeth, which acts like a lower stiffness. So the half path's advantage may be smaller than the
  first table says, or nothing. A prototype trial *without* a load shows it best: only overlapping teeth drag there.
- **Left out:** the thicker wall of the half-path
  cup, which would add drag; wear; and the prints' real shape, which may differ by more than the overlap.

## The actuator: `src/assemblies/actuator/simulated-control.ts`

Implements `Control`, in steps of 0.5 ms:

- **Drive:** speed error times a gain, plus its integral times another, gives the motor's torque, up to the current limit. The gains are the
  ODrive's, so they are per turn of the *output*. The ODrive runs the same loop faster, and filters its speed.
- **Load:** the tube and slug, `weight * (pivot - balance) * cos(angle)`, divided by the ratio of 37.
- **Friction:** the teeth's loss at that load, plus `otherDragNm` for everything else. It opposes motion, holds at rest, and never reverses it.
  It is the same at rest and moving, so the simulation doesn't stick and slip as the prototype does.
- Teeth don't rattle in their gap, nothing twists, and nothing heats up.

## The study: `src/assemblies/actuator/friction-loss.ts`, and `src/lab/compare.ts`

1. For each pass, take the angles that raising and lowering both covered, less 5° at each end.
2. Average the motor's torque over *angle*, not time, in each direction.
3. Half the difference is the loss. Half the sum is the weight, which should be about 0.106 N·m with the tube clamped at 10 inches. If it isn't, the
   weight, the angle or the torque constant is wrong.
4. Pool the passes of each group's trials, which must have the same inputs. A difference counts if it exceeds two standard errors.
5. Name everything that differs between the inputs. If that is more than one thing, the cause isn't clear.

**What to expect of a prototype:** the teeth differ by about 0.03 N·m at 4 N·m of load. Other drag is guessed at 0.2, so it hides the difference
unless it stays the same between the two builds within about a tenth. Reassembling and repeating shows whether it does.
