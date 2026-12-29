---
variant: simulated
inertiaKgM2: 0.0001
frictionCoefficient: 0.15
toothStiffnessNPerMm: 750
otherDragNm: 0.2
---

# Simulated, in greased ABS

What the simulation believes about the whole actuator. Everything here is a guess until it has been fitted to trials of a prototype. Procedures that
compare parts must share this file.

- **Friction coefficient:** ABS on ABS with a light coat of automotive grease.
- **Tooth stiffness:** the push on one tooth, 5 mm wide, for each mm it gives. It is the usual figure for steel teeth, 14 N/mm per µm per mm of
  width, scaled by the stiffness of ABS (2.2 against 206 GPa). It
  ignores the cup bending, so it is probably too high. **It decides which tooth looks better:** see
  [friction.md](../../../docs/friction.md) § Teeth.
- **Other drag,** at the motor: the wave generator's bearing with its ABS races, the motor, and the flexing cup. The geometry can't predict
  it. In the one recorded trial the output first moved at around 0.3 N·m of commanded torque.
- **Inertia:** the rotor, wave generator and load together, seen by the motor. It hardly matters at slow, steady speed.
