"""The close-range layer must not leak onto walls or neighbouring columns."""
from types import SimpleNamespace as NS
import tempfile
import unittest
from pathlib import Path
import zlib

import numpy as np

from studio.bake.detail import patches, write


class DetailTest(unittest.TestCase):
    def test_both_shafts_and_low_faces_only(self):
        hall = NS(nave_width=16., bay=5.4, column=NS(lower_diameter=2.))
        vertices = [(x, y, z) for x, y, z0 in [(8, 81, 1), (-8, 81, 1), (8, 81, 5),
                    (8, 86.4, 1), (8, 81, 1)] for z in [z0, z0 + .02, z0 + .1]]
        faces = [list(range(i, i + 3)) for i in range(0, len(vertices), 3)]
        slots = [NS(name="AX_marble_white"), NS(name="AX_paving_marble")]
        page = vertices, faces, None, None, [0, 0, 0, 0, 1], slots, None
        self.assertEqual(patches(page, hall, 15), [0, 1])

    def test_linear_luminance_and_missing_data(self):
        with tempfile.TemporaryDirectory() as temp:
            path = Path(temp) / "marble.bin"
            rgb = np.array([[[.25, .25, .25], [1., 0., 0.]]], dtype=np.float32)
            write(path, rgb)
            self.assertEqual(list(zlib.decompress(path.read_bytes())), [128, 118])
            with self.assertRaises(ValueError):
                write(path, np.zeros_like(rgb))
