"""python3 tools/actuator/test_odrive_bridge.py"""

import io
import json
import unittest

from fake_odrive import fake_odrive
from odrive_bridge import Bridge, serve

SETTINGS = {"horizontalRev": 0, "raisingSign": 1, "velocityGainNmPerRevS": 2.0, "velocityIntegratorGainNmPerRev": 4.0,
            "currentLimitA": 7, "motorTemperatureLimitC": 55}


class BridgeTest(unittest.TestCase):
    def setUp(self):
        self.odrv, self.clock = fake_odrive()
        self.bridge = Bridge(self.odrv, self.clock)
        self.axis = self.odrv.axis0

    def test_moves_at_the_speed_it_is_given(self):
        self.assertAlmostEqual(self.bridge.start(SETTINGS)["actuatorPositionDeg"], -90)
        for _ in range(20):
            reading = self.bridge.step({"velocityDegPerS": 10, "seconds": 0.05})
        self.assertAlmostEqual(reading["actuatorPositionDeg"], -80)

    def test_limits_the_current_and_puts_every_setting_back(self):
        self.bridge.start(SETTINGS)
        self.assertEqual(self.axis.config.motor.current_soft_max, 7)
        self.assertTrue(self.axis.config.enable_watchdog)
        self.bridge.stop()
        self.assertEqual(self.axis.current_state, 1)
        self.assertEqual(self.axis.config.motor.current_soft_max, 12.0)
        self.assertEqual(self.axis.controller.config.vel_gain, 1.5)
        self.assertFalse(self.axis.config.enable_watchdog)

    def test_refuses_to_start_unless_the_weight_hangs(self):
        with self.assertRaisesRegex(RuntimeError, "must hang"):
            self.bridge.start({**SETTINGS, "horizontalRev": 0.3})
        self.assertEqual(self.axis.current_state, 1)

    def test_switches_off_before_it_answers_with_an_error(self):
        out = io.StringIO()
        fast = {"method": "step", "velocityDegPerS": 90, "seconds": 0.05}
        serve(self.bridge, [json.dumps({"method": "start", **SETTINGS}), json.dumps(fast)], out)
        self.assertIn("not allowed", json.loads(out.getvalue().splitlines()[1])["error"])
        self.assertEqual(self.axis.current_state, 1)

    def test_switches_off_when_the_input_ends(self):
        serve(self.bridge, [json.dumps({"method": "start", **SETTINGS})], io.StringIO())
        self.assertEqual(self.axis.current_state, 1)

    def test_stops_when_hot_or_out_of_range(self):
        self.bridge.start({**SETTINGS, "motorTemperatureLimitC": 24})
        self.bridge.motor_limit = 23
        with self.assertRaisesRegex(RuntimeError, "motor reached"):
            self.bridge.step({"velocityDegPerS": 1, "seconds": 0.05})
        self.bridge.motor_limit = 55
        with self.assertRaisesRegex(RuntimeError, "outside"):
            for _ in range(400):
                self.bridge.step({"velocityDegPerS": 20, "seconds": 0.05})

    def test_the_drive_lets_go_when_the_bridge_hangs(self):
        self.bridge.start(SETTINGS)
        self.clock.sleep(1)
        with self.assertRaisesRegex(RuntimeError, "stopped controlling"):
            self.bridge.reading()


if __name__ == "__main__":
    unittest.main()
