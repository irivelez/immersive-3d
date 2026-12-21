"""Exercise the binary contract without Blender or the scan cache."""
import hashlib
from pathlib import Path
import sys
import tempfile
from types import SimpleNamespace
import unittest
from unittest.mock import patch

import numpy as np

from studio.bake import grain


class GrainTest(unittest.TestCase):
    def setUp(self):
        self.records = {}
        self.recipes = {}
        self.bake = {"assets": {}, "scans": {}}
        for i, name in enumerate(grain.MATERIALS):
            ident = str(i)
            self.records[ident] = dict(licence="CC0-1.0", real_size_m=1.8)
            self.recipes[name] = dict(asset=ident, tile=None if i == 2 else 2., contrast=1 - .1 * i)
            self.bake["scans"][name] = dict(id=ident, license="CC0-1.0", resolution="2k")
        self.scans = SimpleNamespace(
            manifest=lambda: self.records,
            calibration=lambda: {k: dict(luminance=.5) for k in self.records},
            find=lambda k: {"color": Path(k) / "2k" / "color.jpg"},
            image=self.image)

    @staticmethod
    def image(path, colour):
        # Each channel has a different vertical edge. All other pixels are
        # mid-sRGB grey (0.214 linear) and the alpha channel is irrelevant.
        pixels = np.full((512, 512, 4), .5, dtype=np.float32)
        pixels[0, int(path.parent.parent.name), :3] = 1.
        return SimpleNamespace(size=(512, 512), channels=4,
                               pixels=SimpleNamespace(foreach_get=lambda a: np.copyto(a, pixels.ravel())))

    def test_interleaved_linear_luminance_and_scale(self):
        stub = SimpleNamespace(scans=self.scans, library=SimpleNamespace(RECIPES=self.recipes))
        with tempfile.TemporaryDirectory() as folder, patch.dict(sys.modules, {"alexandria.materials": stub}):
            grain.pack(folder, self.bake)
            data = (Path(folder) / "grain.bin").read_bytes()
        meta = self.bake["assets"]["grain"]
        self.assertEqual(len(data), 512 * 512 * 4)
        self.assertEqual(meta["bytes"], len(data))
        self.assertEqual(meta["sha256"], hashlib.sha256(data).hexdigest())
        self.assertEqual(meta["license"], "CC0-1.0")
        self.assertEqual(self.bake["grain"]["AX_limestone_ashlar"], [2, 1.8, .8])
        self.assertEqual(self.bake["grain"]["AX_cedar"], [3, 2., .7])
        np.testing.assert_array_equal(np.frombuffer(data, dtype="u1", count=16).reshape(4, 4),
                                      55 + np.eye(4) * 200)

    def test_require_same_cc0_scan_as_baked_atlas(self):
        for key, bad in (("resolution", "4k"), ("license", "unknown"), ("id", "wrong")):
            with self.subTest(key=key), patch.dict(self.bake["scans"]["marble_white"], {key: bad}):
                with self.assertRaisesRegex(ValueError, "marble_white"):
                    grain._encode(self.scans, self.recipes, self.bake["scans"])
