"""Cycles box projection expressed in the studio node builder's scalar operations.

See intern/cycles/kernel/svm/image.h, svm_node_tex_image_box. The image
node always uses its *current* object frame, so replacing only the vector
input cannot restore a rotated source after joining several objects.
"""


def box_weights(g, normal, blend):
    """Normal components below the three-way blend fall out of the sum.

    With all three active, scale the barycentric coordinates about the
    centre of the triangle. With two active, remap just their ratio. The
    clamp also covers a single dominant face.
    """
    if not 0 < blend <= 1:
        raise ValueError("Studio scan box projection requires positive blend")
    margin = (1 - blend) / 2
    xyz = [g.math('ABSOLUTE', c) for c in normal]
    limit = g.mul(g.add(g.add(*xyz[:2]), xyz[2]), margin / (1 + margin))
    active = [g.math('GREATER_THAN', c, limit) for c in xyz]
    x, y, z = [g.mul(c, a) for c, a in zip(xyz, active)]
    triple = g.mul(g.mul(*active[:2]), active[2])
    scale = g.math('DIVIDE', g.madd(triple, margin, 1), g.add(g.add(x, y), z))
    return tuple(g.madd(g.mul(c, scale), 1 / blend, -margin / blend, clamp=True)
                 for c in (x, y, z))


def box_uv(g, normal, vector):
    """Orient each face, including the two opposite signs on the Y and Z axes."""
    def flip(u, when):
        return g.madd(u, g.madd(when, -2., 1.), when)

    nx, ny, nz = normal
    x, y, z = vector
    return ((flip(y, g.math('LESS_THAN', nx, 0.)), z),
            (flip(x, g.math('GREATER_THAN', ny, 0.)), z),
            (flip(y, g.math('GREATER_THAN', nz, 0.)), x))
