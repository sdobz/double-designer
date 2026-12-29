#!/usr/bin/env python3
"""Drives an ODrive for tools/run-trial.ts: one JSON object per line in, one per line out.

  {"method": "start", ...settings}                         -> {"result": reading}
  {"method": "step", "velocityDegPerS": 10, "seconds": 0.05} -> {"result": reading}
  {"method": "stop"}                                       -> {"result": null}

Anything wrong is answered with {"error": "..."} after the motor has been switched off. The motor is also switched off when the
input ends, and by the ODrive's own watchdog when this process hangs. Switched off means the weight can fall.
"""

import json
import sys
import time

IDLE, CLOSED_LOOP_CONTROL = 1, 8
VELOCITY_CONTROL, PASSTHROUGH = 2, 1
WATCHDOG_S = 0.5
MAX_SPEED_DEG_PER_S = 20
LOWEST_DEG, HIGHEST_DEG = -110, 60
HANGING_DEG, HANGING_TOLERANCE_DEG = -90, 10
DRIVE_TEMPERATURE_LIMIT_C = 100


class Bridge:
    def __init__(self, odrv, clock):
        self.odrv, self.axis, self.clock = odrv, odrv.axis0, clock
        self.before = None  # settings to put back, once started

    def angle(self):
        turns = self.sign * (self.axis.pos_estimate - self.horizontal)
        return ((turns + 0.5) % 1.0 - 0.5) * 360

    def reading(self):
        axis = self.axis
        reading = {
            # The commutation mapper counts electrical turns.
            "motorPositionRev": axis.commutation_mapper.pos_rel / axis.config.motor.pole_pairs,
            "actuatorPositionDeg": self.angle(),
            "motorCurrentA": self.sign * axis.motor.foc.Iq_measured,
            "supplyCurrentA": self.odrv.ibus,
            "supplyVoltageV": self.odrv.vbus_voltage,
            "motorTemperatureC": axis.motor.motor_thermistor.temperature,
            "driveTemperatureC": axis.motor.fet_thermistor.temperature,
        }
        if axis.active_errors != 0:
            raise RuntimeError(f"the ODrive reports error {int(axis.active_errors)}")
        if axis.current_state != CLOSED_LOOP_CONTROL:
            raise RuntimeError(f"the ODrive stopped controlling the motor, reason {int(axis.disarm_reason)}")
        if reading["motorTemperatureC"] >= self.motor_limit:
            raise RuntimeError(f"the motor reached {reading['motorTemperatureC']:.0f} °C")
        if reading["driveTemperatureC"] >= DRIVE_TEMPERATURE_LIMIT_C:
            raise RuntimeError(f"the drive reached {reading['driveTemperatureC']:.0f} °C")
        if not LOWEST_DEG <= reading["actuatorPositionDeg"] <= HIGHEST_DEG:
            raise RuntimeError(f"the output is at {reading['actuatorPositionDeg']:.1f}°, outside {LOWEST_DEG} to {HIGHEST_DEG}")
        return reading

    def start(self, m):
        axis = self.axis
        self.horizontal, self.sign, self.motor_limit = m["horizontalRev"], m["raisingSign"], m["motorTemperatureLimitC"]
        if self.sign not in (1, -1):
            raise RuntimeError("raisingSign must be 1 or -1")
        if abs(self.angle() - HANGING_DEG) > HANGING_TOLERANCE_DEG:
            raise RuntimeError(f"the weight must hang to start, but the output is at {self.angle():.1f}°: check horizontalRev")
        control, motor = axis.controller.config, axis.config.motor
        self.before = [(o, name, getattr(o, name)) for o, name in (
            (control, "control_mode"), (control, "input_mode"), (control, "vel_gain"), (control, "vel_integrator_gain"),
            (motor, "current_soft_max"), (axis.config, "watchdog_timeout"), (axis.config, "enable_watchdog"))]
        control.control_mode, control.input_mode = VELOCITY_CONTROL, PASSTHROUGH
        control.vel_gain, control.vel_integrator_gain = m["velocityGainNmPerRevS"], m["velocityIntegratorGainNmPerRev"]
        motor.current_soft_max = min(m["currentLimitA"], motor.current_soft_max)
        axis.controller.input_vel = 0.0
        axis.controller.input_torque = 0.0
        axis.config.watchdog_timeout = WATCHDOG_S
        axis.watchdog_feed()
        axis.config.enable_watchdog = True
        axis.requested_state = CLOSED_LOOP_CONTROL
        self.clock.sleep(0.2)
        axis.watchdog_feed()
        self.next = self.clock.now()
        return self.reading()

    def step(self, m):
        if self.before is None:
            raise RuntimeError("the drive is not started")
        if abs(m["velocityDegPerS"]) > MAX_SPEED_DEG_PER_S:
            raise RuntimeError(f"faster than {MAX_SPEED_DEG_PER_S}°/s is not allowed")
        if not 0 < m["seconds"] < WATCHDOG_S / 2:
            raise RuntimeError(f"a step must be shorter than {WATCHDOG_S / 2} s")
        self.axis.watchdog_feed()
        self.axis.controller.input_vel = self.sign * m["velocityDegPerS"] / 360
        self.next += m["seconds"]
        wait = self.next - self.clock.now()
        if wait > 0:
            self.clock.sleep(wait)
        else:
            self.next = self.clock.now()  # running late: don't try to catch up
        return self.reading()

    def stop(self, _=None):
        if self.before is None:
            return
        self.axis.requested_state = IDLE
        self.axis.controller.input_vel = 0.0
        for owner, name, value in self.before:
            setattr(owner, name, value)
        self.before = None


class Clock:
    now = staticmethod(time.monotonic)
    sleep = staticmethod(time.sleep)


def serve(bridge, lines, out):
    try:
        for line in lines:
            message = json.loads(line)
            try:
                answer = {"result": {"start": bridge.start, "step": bridge.step, "stop": bridge.stop}[message["method"]](message)}
            except Exception as error:  # whatever it is, switch off first
                bridge.stop()
                answer = {"error": str(error)}
            print(json.dumps(answer), file=out, flush=True)
    finally:
        bridge.stop()


if __name__ == "__main__":
    if "--fake" in sys.argv:
        from fake_odrive import fake_odrive
        odrv, clock = fake_odrive()
    else:
        import odrive
        odrv, clock = odrive.find_sync(), Clock
    serve(Bridge(odrv, clock), sys.stdin, sys.stdout)
