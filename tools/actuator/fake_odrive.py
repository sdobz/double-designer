"""A stand-in for an ODrive with a weight on it, for testing odrive_bridge.py. It has its own clock, so tests don't wait."""

import math
from types import SimpleNamespace as Bag

RAISE_A, FRICTION_A = 1.4, 2.5  # motor current for the horizontal weight, and for friction


class FakeClock:
    time = 0.0

    def now(self):
        return self.time

    def sleep(self, seconds):
        self.time += seconds


def fake_odrive():
    clock = FakeClock()
    state = Bag(turns=-0.25, seen=0.0, fed=0.0)

    class Axis:
        active_errors = 0
        disarm_reason = 0
        current_state = 1
        config = Bag(watchdog_timeout=1.0, enable_watchdog=False, motor=Bag(pole_pairs=7, current_soft_max=12.0))
        controller = Bag(input_vel=0.0, input_torque=0.0,
                         config=Bag(control_mode=3, input_mode=3, vel_gain=1.5, vel_integrator_gain=3.0))

        def watchdog_feed(self):
            state.fed = clock.now()

        @property
        def requested_state(self):
            return 0

        @requested_state.setter
        def requested_state(self, value):
            self.current_state = value

        @property
        def pos_estimate(self):
            if self.config.enable_watchdog and clock.now() - state.fed > self.config.watchdog_timeout:
                self.current_state = 1
            if self.current_state == 8:
                state.turns += self.controller.input_vel * (clock.now() - state.seen)
            state.seen = clock.now()
            return state.turns

        @property
        def commutation_mapper(self):
            return Bag(pos_rel=state.turns * 37 * 7)

        @property
        def motor(self):
            moving = self.controller.input_vel
            friction = math.copysign(FRICTION_A, moving) if moving else 0.0
            return Bag(foc=Bag(Iq_measured=RAISE_A * math.cos(2 * math.pi * state.turns) + friction),
                       motor_thermistor=Bag(temperature=23.0), fet_thermistor=Bag(temperature=35.0))

    return Bag(axis0=Axis(), ibus=0.5, vbus_voltage=24.0), clock
