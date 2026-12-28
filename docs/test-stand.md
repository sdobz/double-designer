# Gravity-Based Torque Measurement Tool

The actuator is set up with its axis parallel to the horizon, and a clamp on its nose.

There is a counterweight cantelever that can be clamped in various positions.

## Physical assembly

Two components are attached end-to-end, forming a horizontal cantilever assembly:

### Tube
- Material: Carbon Steel?
- Length: 22.0 in
- Outside diameter: 1.000 in
- Wall thickness: 0.055 in
- Inside diameter: 0.890 in
- Measured weight: approximately 1.1 lb

### Slug
- Material: Carbon Steel?
- Shape: Solid cylinder
- Diameter: 2.000 in
- Length: 3.700 in
- Measured weight: approximately 3.2 lb

### Assembly
- Total measured weight: approximately 4.3 lb
- Slug is attached to one end of the tube.
- A pivot/clamp can be positioned along the tube.
- The assembly is oriented horizontally during measurement.

## Calibration

The assembled tool was experimentally balanced horizontally with the pivot located:

- **1.21875 in (1 7/32 in)** from the tube/slug joint, measured into the tube.

This is the experimentally determined zero-torque position.

The torque produced by gravity is modeled as:

    τ = W × (x - x₀)

Where:
- τ = torque in lb·in
- W = total assembly weight, approximately 4.3 lb
- x = pivot-to-joint distance, measured along the tube, in inches
- x₀ = 1.21875 in

## Using as a torque measurement tool

1. Attach the tool to the shaft or actuator under test at its pivot.
2. Position the assembly horizontally.
3. Apply or measure the torque required to hold the assembly stationary.
4. Measure the distance from the tube/slug joint to the pivot.
5. Calculate the corresponding torque:

       τ (lb·ft) = 4.3 × (x - 1.21875) / 12

For the inverse calculation, to position the pivot at a desired torque:

       x (in) = 1.21875 + (12 × τ) / 4.3

Where τ is in lb·ft.

## Reference point

At a pivot distance of 4.000 inches:

- Effective lever arm from balance point: 2.78125 in
- Torque: approximately 11.96 lb·in
- Torque: approximately **0.997 lb·ft**

## Important assumptions and limitations

- The assembly is horizontal.
- The pivot axis is perpendicular to the direction of gravity.
- The tube and slug are rigidly connected.
- The pivot is located on the tube.
- The pivot itself contributes negligible friction.
- The model assumes the assembly's mass distribution remains unchanged.
- Positive torque direction depends on the orientation of the assembly.
- The 4.3 lb total weight is approximate; precision calibration should use a better scale or known reference mass.
- The balance point calibrates the zero offset, not the torque-per-inch slope. The slope still depends on total assembly weight.

This is a gravity-based deadweight torque reference, not an inline torque sensor.