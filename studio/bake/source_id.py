"""Reconstruct the per-object material variation Cycles uses before page assembly."""


def object_random(name, instance_id=None):
    """Object Info.Random for the studio's named meshes and duplis.

    Cycles uses the 32-bit dupli ID directly. For an ordinary object it
    folds the name in base 37, then takes the final word of Bob Jenkins'
    public-domain lookup3 on (name, 0). Both paths round to float on the mesh.
    See intern/cycles/blender/object.cpp and intern/cycles/util/hash.h.
    """
    mask = 0xffffffff
    if instance_id is not None:
        return (instance_id & mask) / (1 << 32)
    value = 0
    for byte in name.encode():
        value = (37 * value + (byte if byte < 128 else byte - 256)) & mask
    initial = 0xdeadbeef + 8 + 13
    words = [(initial + value) & mask, initial, initial]
    for step, shift in enumerate((14, 11, 25, 16, 4, 14, 24)):
        i = (step + 2) % 3
        b = words[i - 1]
        rotated = (b << shift) | (b >> (32 - shift))
        words[i] = ((words[i] ^ b) - rotated) & mask
    return words[2] / (1 << 32)
