# Shop day

Measures the friction of the printed involute reducer, to compare with the simulation. The method is
[slow-raise-lower.md](../lab/actuator/experiments/slow-raise-lower.md), and the reasoning is in [friction.md](friction.md).

**The weight falls whenever the motor is switched off,** and the software switches it off for any error, limit or lost connection. 4.3 lb on a
22 inch tube breaks fingers. Keep everyone and everything out of its whole circle, and put something soft below it.

## Bring

The reducer on its stand, the tube and slug, a scale, a level, calipers, a supply of up to 30 V, a USB cable, and a computer with this
repo and the `odrive` Python package.

## Measure first

Write each into the file named, and commit.

| What | Where |
|---|---|
| Weight of tube and slug together | `weightLb` in **all three** `lab/actuator/procedures/` files |
| Distance from joint to balance point | `balanceIn`, same files |
| Distance from joint to the clamp's centre | `pivotIn`, same files |
| Motor resistance, from the ODrive | `phaseResistanceOhm` in `lab/actuator/parts/motor/ri50.md` |
| Plastic, print settings, grease, anything odd | the text of `lab/actuator/control/involute-1.md` |

Then make the simulated trials again, because `tools/check` compares them with what the simulation gives today. The commands are in
`README.md`. Delete the old folders first. For a trial at another clamp position, copy the procedure beside it under another name, change `pivotIn` there, and delete it afterwards:
the trial keeps a copy of every value.

## Set the angles

1. With the motor off, hold the tube level by hand, and read `odrv0.axis0.pos_estimate` in `odrivetool`. That is `horizontalRev` in
   `lab/actuator/control/involute-1.md`.
2. Raise the weight a little by hand. If the reading grows, `raisingSign` is 1, otherwise -1. If it can't be moved by hand, use a slow speed
   command.
3. Command a small positive torque. The reading must grow. If it falls, stop: the motor and the output encoder disagree.
4. Turn the output by a tenth of a turn, and check that `commutation_mapper.pos_rel / 7` changes by about 3.7. If not, fix
   `motorPositionRev` in `tools/actuator/odrive_bridge.py`.
5. Let the weight hang. The bridge refuses to start from anywhere else.

## Try the software

```bash
node tools/run-trial.ts lab/actuator/procedures/involute-prototype.md build/fake --stand-in   # no motor: tests the software
ODRIVE_PYTHON=/path/to/python node tools/run-trial.ts lab/actuator/procedures/involute-prototype.md build/first
```

Do the first real one with the tube clamped at 1.22 inches, its balance point, and `pivotIn: 1.21875`. Nothing can fall far. Watch the direction, and pull
the USB cable while it moves: the motor must let go within a second.

Then clamp it at 4 inches and try again, before going on to 10. The motor needs about 0.12 N·m to raise the weight at 10 inches, on top of friction,
and has at most 0.58.

## Run

1. Warm it up: one trial that isn't kept.
2. Run three trials, each into a new folder: `lab/actuator/trials/involute-prototype-1`, `-2` and `-3`. Let the motor cool below 30 °C between them.
3. Take the reducer apart and put it back together. Copy `involute-1.md` to `involute-2.md`, set its angles again, name it in a copy of the
   procedure, and run three more: `-4` to `-6`. How far they move is how much assembly matters.
4. Clamp the tube at its balance point and run one more: friction without a load.

## Compare

```bash
node tools/run-trial.ts lab/actuator/procedures/involute-simulated.md lab/actuator/trials/involute-simulated-2
node tools/actuator/compare-friction.ts --a lab/actuator/trials/involute-simulated-2 --b lab/actuator/trials/involute-prototype-{1,2,3}
```

- **Weight first.** It should agree with the simulation within a few percent. If not, stop and find out why: nothing else can be trusted.
- **Then friction.** The difference is mostly `otherDragNm`, which was a guess. Set it in `lab/actuator/control/abs-greased.md` so that the *unloaded* trial agrees, and see how well the
  loaded ones do.

## If it goes wrong

| It says | Usually |
|---|---|
| `the weight must hang to start` | `horizontalRev` or `raisingSign` is wrong |
| `approaching took too long` | friction is more than the current limit allows, or the gains are too low |
| `the ODrive reports error` | run `dump_errors(odrv0)` in `odrivetool` |
| `the ODrive bridge stopped` | `ODRIVE_PYTHON` has no `odrive` package, or USB dropped |
