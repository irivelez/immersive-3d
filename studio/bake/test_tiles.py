"""Check the wire format without Blender or any render assets."""
import io
import struct
import unittest
import zlib

import numpy as np

from studio.bake.tiles import _preview_codes, encode


class TileTest(unittest.TestCase):
    def test_preview_precision_and_neutral_axis(self):
        codes = np.arange(256, dtype=np.uint8)
        source = np.array([np.roll(codes, k) for k in (17, 0, 193, 49, 99, 10, 89, 61)])
        preview = source.copy()
        _preview_codes(preview)
        errors = np.max(np.abs(preview.astype(int) - source), axis=1)
        self.assertTrue(np.all(errors <= [1, 0, 1, 4, 3, 1, 3, 4]))
        grey = np.tile(codes, (8, 1))
        _preview_codes(grey)
        for j in (0, 2, 4, 6):
            np.testing.assert_array_equal(grey[j], grey[j // 4 * 4 + 1])
        self.assertTrue((grey[:, 0] == 0).all() and (grey[:, 255] == 255).all())

    def test_restore_every_code_after_chroma_and_row_prediction(self):
        # Coprime strides exercise both scalar channels and wraparound in
        # every colour. Invert the two transfer curves before calling encode.
        pixels = np.arange(256).reshape(16, 16)
        planes = np.array([(pixels * (2 * i + 1) + i * 31) % 256 for i in range(8)])
        light = (2 ** (planes[:3].transpose(1, 2, 0) * (19 / 255)) - 1) / 4096
        colour = (planes[4:7].transpose(1, 2, 0) / 255) ** 2
        factors = np.stack([planes[7], planes[3], np.full_like(pixels, 255)], axis=2) / 255

        class Output(io.BytesIO):
            write_bytes = io.BytesIO.write

        out = Output()
        encode(out, light, colour, factors)
        raw = out.getvalue()
        self.assertEqual(struct.unpack("<4sI", raw[:8]), (b"AXT2", 16))
        diffs = np.frombuffer(zlib.decompress(raw[8:]), dtype=np.uint8).reshape(8, 16, 16)
        decoded = np.cumsum(diffs.astype(np.int32), axis=2)
        for channel in (0, 2, 4, 6):
            decoded[channel] += decoded[(channel // 4) * 4 + 1]
        np.testing.assert_array_equal(decoded % 256, planes)
