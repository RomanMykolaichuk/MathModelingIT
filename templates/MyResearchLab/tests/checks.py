"""Independent checks. Two tests intentionally fail on the uncorrected starter."""
import math
import unittest
from models.resource import remaining


class PhysicalStock(unittest.TestCase):
    def test_before(self):
        self.assertEqual(remaining(120, 8, 10), 40)

    def test_boundary(self):
        self.assertEqual(remaining(120, 8, 15), 0)

    def test_after(self):
        self.assertEqual(remaining(120, 8, 20), 0)

    def test_alternative(self):
        self.assertEqual(remaining(120, 5, 20), 20)

    def test_no_flow(self):
        self.assertEqual(remaining(120, 0, 4), 120)

    def test_fractional(self):
        self.assertAlmostEqual(remaining(6, 1.5, 1.5), 3.75)

    def test_initially_empty(self):
        self.assertEqual(remaining(0, 3, 1), 0)

    def test_invalid(self):
        for value in (-1, math.nan, math.inf):
            for args in [(value, 0, 1), (1, value, 1), (1, 0, value)]:
                with self.assertRaises(ValueError):
                    remaining(*args)
