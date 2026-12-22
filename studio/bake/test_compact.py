"""Check the exporter override without starting Blender."""
from types import SimpleNamespace
import unittest

from studio.bake.compact import gltf_precision


class PrecisionTest(unittest.TestCase):
    def test_restore_exporter_on_failure(self):
        class Encoder:
            @staticmethod
            def encode_attribute(field):
                if field == "FAIL":
                    raise RuntimeError("interrupted")
                return module.EXP_FILTER_BITS

        module = SimpleNamespace(MeshoptEncoder=Encoder, EXP_FILTER_BITS=12)
        saved = Encoder.encode_attribute
        with self.assertRaisesRegex(RuntimeError, "interrupted"):
            with gltf_precision(module):
                self.assertEqual(Encoder.encode_attribute("POSITION"), 24)
                self.assertEqual(Encoder.encode_attribute("NORMAL"), 12)
                self.assertEqual(Encoder.encode_attribute("POSITION"), 24)
                Encoder.encode_attribute("FAIL")
        self.assertIs(Encoder.encode_attribute, saved)
        self.assertEqual(module.EXP_FILTER_BITS, 12)
