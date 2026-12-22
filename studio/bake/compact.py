"""Per-attribute precision for the pinned Blender meshopt exporter."""
from contextlib import contextmanager


@contextmanager
def gltf_precision(meshopt):
    """Keep full hall coordinates and use the stock precision for unit normals.

    Blender 5.2.6 uses one shared exponential filter setting for both. At
    162 m its default snaps neighbouring vertices together. Conversely,
    storing tiny normal components at the same precision as positions costs
    more than the positions themselves. Only the single-threaded export is
    wrapped. No changes to the installed add-on survive the call.
    """
    encoder = meshopt.MeshoptEncoder
    original = encoder.encode_attribute
    bits = meshopt.EXP_FILTER_BITS

    def encode(attribute_name, *args, **kwargs):
        meshopt.EXP_FILTER_BITS = bits if attribute_name == "NORMAL" else 24
        try:
            return original(attribute_name, *args, **kwargs)
        finally:
            meshopt.EXP_FILTER_BITS = 24

    try:
        meshopt.EXP_FILTER_BITS = 24
        encoder.encode_attribute = staticmethod(encode)
        yield
    finally:
        encoder.encode_attribute = staticmethod(original)
        meshopt.EXP_FILTER_BITS = bits
