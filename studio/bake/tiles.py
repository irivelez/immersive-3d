"""Pack matched linear-light and surface maps as one streaming unit."""
import struct
import zlib

import numpy as np

ENCODING = "AXT2"


def _preview_codes(planes):
    """Spend the preview bits on luminance, preserving full spatial resolution.

    Round signed chroma relative to the original green, then reconstruct
    against the rounded one. This keeps neutral surfaces exactly neutral,
    even in dark shafts. Retain black and white endpoints in each channel.
    """
    def rounded(values, step):
        return np.minimum(255., step * np.rint(values.astype(np.float32) / step))

    for i, green, chroma in ((0, 1, 2), (4, 2, 4)):
        original = planes[i + 1].astype(np.float32)
        base = rounded(original, green)
        for j in (i, i + 2):
            delta = rounded(planes[j] - original, chroma)
            planes[j] = np.clip(base + delta, 0, 255)
        planes[i + 1] = base
        planes[i + 3] = rounded(planes[i + 3], 8)


def encode(path, light, colour, factors, *, preview=False):
    """Two stacked RGBA8 planes. The colour transform precedes lossless deflate.

    Log irradiance holds the blue shadows and the sunlit paving at once. Square
    root encoding of the linear base colour spends more codes on dark stone.
    Store R−G and B−G alongside G, then difference each row. Both transforms
    wrap modulo 256, preserving every encoded byte including the two factors.
    Row zero is still the lower edge of the atlas.
    """
    h, w, _ = light.shape
    if not (light.shape == colour.shape == factors.shape == (h, w, 3) and h == w):
        raise ValueError("Expected matching square RGB maps")
    if not all(np.isfinite(a).all() for a in (light, colour, factors)):
        raise ValueError("Non-finite surface data")
    planes = np.empty((8, h, w), dtype=np.uint8)
    def store(i, values):
        planes[i] = np.rint(np.clip(values, 0., 1.) * 255.)
    for i in range(3):
        store(i, np.log2(1. + np.maximum(light[:, :, i], 0.) * 4096.) / 19.)
        store(4 + i, np.sqrt(np.maximum(0., colour[:, :, i])))
    store(3, factors[:, :, 1])
    store(7, factors[:, :, 0])
    if preview:
        _preview_codes(planes)
    _write_codes(path, planes)


def _write_codes(path, planes):
    w = planes.shape[2]
    planes[0::4] -= planes[1::4]
    planes[2::4] -= planes[1::4]
    planes[:, :, 1:] -= planes[:, :, :-1]
    path.write_bytes(struct.pack("<4sI", ENCODING.encode("ascii"), w) + zlib.compress(planes, level=6))


def write(out, suffix, light, colour, factors, margin):
    size = len(light)
    if factors[:, :, 2].max() < .9 or colour.max() <= 0:
        raise ValueError("No material samples")
    encode(out / f"light{suffix}.bin", light, colour, factors)
    divisor = min(4, margin, size // 256) if size >= 768 else 1
    while size % divisor:
        divisor -= 1
    if divisor > 1:
        s = size // divisor
        def small(a):
            return a.reshape(s, divisor, s, divisor, 3).mean(axis=(1, 3))
        encode(out / f"preview{suffix}.bin", small(light), small(colour), small(factors), preview=True)
    return divisor
