"""Material variation, checked against Object Info.Random on the 5.2.6 farm."""
import struct
import unittest

from .source_id import object_random


class MaterialSeedTest(unittest.TestCase):
    def test_matches_cycles_emission_pass(self):
        # Render the names through Object Info.Random -> Emission into a 32-bit EXR.
        # These are the measured red values at the centre of each card.
        for name, expected in {
            "floor": 0.9051111936569214,
            "column_R15": 0.9865533113479614,
            "nave_deck": 0.666930079460144,
            "column_L02": 0.7582705616950989,
            "column_L15": 0.06357400119304657,
            "far_grille": 0.4432661831378937,
        }.items():
            with self.subTest(name=name):
                self.assertEqual(struct.pack("f", object_random(name)), struct.pack("f", expected))

    def test_instance_id_takes_priority(self):
        self.assertEqual(object_random("floor", 0), 0.)
        self.assertEqual(object_random("floor", -(1 << 31)), .5)
