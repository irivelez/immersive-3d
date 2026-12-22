"""Check the very same scalar operations used to construct the Cycles bake graph."""
import itertools
import unittest

from .projection import box_uv, box_weights


class Numbers:
    @staticmethod
    def math(op, a, b=0.):
        if op == 'ABSOLUTE':
            return abs(a)
        if op == 'GREATER_THAN':
            return float(a > b)
        if op == 'LESS_THAN':
            return float(a < b)
        if op == 'DIVIDE':
            return a / b
        raise ValueError(op)

    @staticmethod
    def mul(a, b):
        return a * b

    @staticmethod
    def add(a, b):
        return a + b

    @staticmethod
    def madd(a, b, c, clamp=False):
        result = a * b + c
        return min(1, max(0, result)) if clamp else result


class ProjectionTest(unittest.TestCase):
    def test_signed_uv(self):
        xyz = (.125, .25, .75)
        self.assertEqual(box_uv(Numbers, (1, 1, 1), xyz), ((.25, .75), (.875, .75), (.75, .125)))
        self.assertEqual(box_uv(Numbers, (-1, -1, -1), xyz), ((.75, .75), (.125, .75), (.25, .125)))

    def test_corners_pairs_and_centre(self):
        for normal, expected in (
            ((1, 0, 0), (1, 0, 0)), ((5, 3, 3), (1, 0, 0)), ((7, 9, 1), (.25, .75, 0)),
            ((4, 4, 3), (.5, .5, 0)), ((3, 4, 4), (0, .5, .5)),
            ((7, 7, 8), (.25, .25, .5)), ((1, 1, 1), (1/3, 1/3, 1/3)),
        ):
            for order in itertools.permutations(range(3)):
                with self.subTest(normal=normal, order=order):
                    weights = box_weights(Numbers, [-normal[i] for i in order], .25)
                    for w, idx in zip(weights, order):
                        self.assertAlmostEqual(w, expected[idx])

    def test_partition_of_unity(self):
        for normal in itertools.product(range(-4, 5), repeat=3):
            if any(normal):
                for blend in (.05, .25, .75, 1):
                    self.assertAlmostEqual(sum(box_weights(Numbers, normal, blend)), 1.)
