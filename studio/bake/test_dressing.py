"""AXD2 scan and layout checks. No Blender process or scan cache required."""
import struct
import tempfile
import unittest
import zlib
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch

import numpy as np

from studio.bake.dressing import _grain, _prototype, footprint, pack, reading_set


class DressingTest(unittest.TestCase):
    def test_focal_reading_objects_and_barriers(self):
        for name in ("table_NL15", "chair_NR15_02", "stool_NL15_-11", "open_NR15_0", "stack_NR15_020"):
            self.assertTrue(reading_set(name, 15))
            self.assertTrue(reading_set(name, 16))
            self.assertFalse(reading_set(name, 14))
        for name in ("table_NR17", "table_L15", "rolls_hi", "table_NL150", "lamp_NL15", "dropped_b"):
            self.assertFalse(reading_set(name, 15))
        self.assertFalse(reading_set("table_NL15", None))
        self.assertEqual(footprint([(5., 81., 0.), (6., 84., .75)]),
                         dict(minX=5., maxX=6., minZ=-84., maxZ=-81.))
        self.assertIsNone(footprint([(5., 81., .75), (6., 84., .8)]))

    def test_only_oak_faces_get_grain_even_with_matching_swatch(self):
        vertex = SimpleNamespace(co=(0., 0., 0.))
        normal = SimpleNamespace(vector=(0., 0., 1.))
        triangles = [SimpleNamespace(area=1., vertices=(0, 1, 2), loops=(0, 1, 2), material_index=i)
                     for i in (0, 1)]
        mesh = SimpleNamespace(calc_loop_triangles=lambda: None, loop_triangles=triangles,
                               vertices=[vertex] * 3, corner_normals=[normal] * 3,
                               materials=[SimpleNamespace(name=n) for n in ("AX_wood_oak", "AX_rope")])
        with patch("studio.bake.dressing._swatch", return_value=(90, 80, 65, 120)):
            _, normals, _, index = _prototype(mesh)
        np.testing.assert_array_equal(normals[index, 3], [127, 127, 127, 0, 0, 0])
        np.testing.assert_array_equal(normals[index, 2], [127] * 6)

    def test_linear_luminance_before_box_filter(self):
        pixels = np.zeros((4, 4, 4), dtype=np.float32)
        pixels[::2, :, :3] = 1.
        pixels[:, :, 3] = 1.
        # Half black and half white at a 0.5 calibration gives unit gain.
        np.testing.assert_array_equal(_grain(pixels, .5, 2), np.full((2, 2), 128))
        pixels[:, :, :3] = .5
        # Encoded 0.5 is linear 0.214, far darker than a half-white mixture.
        np.testing.assert_array_equal(_grain(pixels, .5, 2), np.full((2, 2), 55))

    def test_legacy_and_oak_payloads(self):
        sheet = np.zeros((0, 0), dtype="u1")
        cards = np.empty((0, 10), dtype="<f4")
        grain = np.array([[5, 9], [17, 29]], dtype="u1")
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "dressing.bin"
            pack(path, [], sheet, cards)
            old = path.read_bytes()
            self.assertEqual(old[:4], b"AXD1")
            stats = pack(path, [], sheet, cards, (grain, 1.83))
            new = path.read_bytes()
        self.assertEqual(new[:4], b"AXD2")
        body = zlib.decompress(new[8:])
        self.assertEqual(len(body), struct.unpack("<I", new[4:8])[0])
        self.assertEqual(body, zlib.decompress(old[8:]) + struct.pack("<If", 2, 1.83) + grain.tobytes())
        self.assertEqual(stats["textureBytes"], 5)
