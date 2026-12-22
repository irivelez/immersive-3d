"""Lossless export and fresh-copy checks without a render or scan cache."""
import hashlib
import json
from pathlib import Path
import tempfile
import unittest
import zlib

from studio.bake.pack import pack, repack


class PackTest(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.source = Path(temp.name)
        self.dest = self.source / "copy"
        self.assets = {}
        for key, name, data in [
            ("mesh-1", "hall-1.glb", b"glTF" * 10000),
            ("ambient", "ambient.bin", b"abc" * 3000),
            ("visibility", "visibility.bin", b"xy" * 900),
            ("lut", "agx.bin", b"abcd" * 2000),
            ("density", "density.bin", b"abc"),
            ("dressing", "dressing.bin", b"AXD2" * 1000),
            ("light", "light.bin", b"AXT2" * 900),
            ("marble", "marble.bin", b"xy" * 1500),
            ("sky", "sky.exr", b"sky" * 500),
        ]:
            (self.source / name).write_bytes(data)
            self.assets[key] = dict(file=name, bytes=len(data), sha256=hashlib.sha256(data).hexdigest(),
                                    license="LicenseRef-ProjectOriginal")
        (self.source / "bay.json").write_text(json.dumps(dict(assets=self.assets)))
        (self.source / "log.txt").write_text("Do not export")

    def test_packed_copy(self):
        repack(self.source, self.dest)
        result = json.loads((self.dest / "bay.json").read_bytes())
        self.assertEqual({p.name for p in self.dest.iterdir()},
                         {"bay.json"} | {a["file"] for a in result["assets"].values()})
        for key, asset in result["assets"].items():
            original = self.assets[key]
            raw = (self.source / original["file"]).read_bytes()
            wire = (self.dest / asset["file"]).read_bytes()
            self.assertEqual(asset["bytes"], len(wire))
            self.assertEqual(asset["sha256"], hashlib.sha256(wire).hexdigest())
            self.assertEqual(asset["license"], original["license"])
            if key in ("mesh-1", "ambient", "visibility", "lut"):
                self.assertEqual(asset["compression"], "deflate")
                self.assertEqual(asset["rawBytes"], len(raw))
                self.assertLess(len(wire), len(raw))
                self.assertEqual(zlib.decompress(wire), raw)
            else:
                self.assertEqual(asset, original)
                self.assertEqual(wire, raw)
        self.assertEqual(pack(self.dest, result), json.loads((self.dest / "bay.json").read_bytes()))
        with self.assertRaises(FileExistsError):
            repack(self.source, self.dest)
        self.assertTrue((self.dest / "bay.json").is_file())

    def test_reject_bad_input_and_leave_source_intact(self):
        (self.source / "light.bin").write_bytes(b"broken")
        with self.assertRaisesRegex(ValueError, "light.bin"):
            repack(self.source, self.dest)
        self.assertFalse(self.dest.exists())
        self.assertTrue((self.source / "hall-1.glb").is_file())
