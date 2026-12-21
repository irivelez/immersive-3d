"""Check the wire format without Blender or any render assets."""
import io
import struct
import unittest
import zlib

import numpy as np

from studio.bake.tiles import encode


class TileTest(unittest.TestCase):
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
