"""Cedar ceilings of the great hall: the coffered nave ceiling between the clerestory walls
and the beamed aisle ceilings. Every repeated piece (coffer, great beam, aisle beam) is one
cached mesh, placed many times with lib.add.

Evidence, analogy, invention: timber roofs and coffered ceilings over Greek halls are
attested (stoas, the Hellenistic halls of Pergamon and Priene; marble coffers in the
Erechtheion and Parthenon porches, analogy). Spans, sizes and the cedar are our design.

Owner: the shell session.
"""
import math

import bpy

from . import masonry
from .masonry import frame


class Part(masonry.Part):
    """masonry's Part, writing each face's random value (`current_rand`) to the face attribute
    `ax_random`, the one the materials read: for blocks a module models itself they draw no
    painted joints and give each block its own tone. masonry names its layer `ax_rand`, which
    nothing reads. The shell builds every mesh with this class."""

    def __init__(self, name, mirror_x=False):
        super().__init__(name, mirror_x)
        self.bm.faces.layers.float.remove(self.rand)
        self.rand = self.bm.faces.layers.float.new("ax_random")


def _cached(name):
    return bpy.data.meshes.get(name)


def coffer(wx, wy, depth, rib, detail):
    """One coffer, centred on the origin. z = 0 is the soffit of its ribs and it rises to z = depth,
    so place it with its soffit where the ribs should hang. `rib` is the full rib width shared
    with the next coffer; three receding steps (two at detail 0) hold the shadow, and at
    detail 2 a gilt rosette hangs in the middle."""
    name = f"AX_coffer_{wx:.2f}x{wy:.2f}_{depth:.2f}_d{detail}"
    mesh = _cached(name)
    if mesh is not None:
        return mesh
    part = Part(name)
    hx, hy = wx / 2, wy / 2
    r = rib / 2
    if detail == 0:
        steps = [(0.0, 0.0), (0.0, depth * 0.55), (0.14, depth * 0.55), (0.14, depth)]
    else:
        steps = [(0.0, 0.0), (0.02, depth * 0.40), (0.13, depth * 0.40), (0.15, depth * 0.70),
                 (0.24, depth * 0.70), (0.26, depth)]
    rings = [(hx, hy, 0.0)] + [(hx - r - inset, hy - r - inset, z) for inset, z in steps]

    def ring(sx, sy, z):
        return part.verts([(-sx, -sy, z), (sx, -sy, z), (sx, sy, z), (-sx, sy, z)])

    built = [ring(*spec) for spec in rings]
    for a, b in zip(built, built[1:]):
        for j in range(4):
            k = (j + 1) % 4
            part.face([a[j], b[j], b[k], a[k]], "cedar")
    part.face(built[-1][::-1], "cedar")
    if detail >= 2:
        rosette(part, depth, min(0.42, min(hx, hy) - r - 0.36))
    return part.mesh(name)


def rosette(part, depth, radius):
    """A gilt rosette of eight petals hanging from the coffer's panel at z = depth."""
    fr = frame((0.0, 0.0, depth), (1.0, 0.0, 0.0), (0.0, -1.0, 0.0))   # normal points down
    o, u, v, n = fr
    petals, rings = 8, 4
    segments = petals * 4
    layers = []
    for k in range(rings + 1):
        t = k / rings
        verts = []
        for s in range(segments):
            ang = 2 * math.pi * s / segments
            lobe = 0.72 + 0.28 * abs(math.cos(petals / 2 * ang))
            rr = radius * lobe * (1.0 - t) ** 0.9
            e = 0.10 * math.sin(t * math.pi / 2) + 0.03 * (1 - t)
            verts.append(o + u * (rr * math.cos(ang)) + v * (rr * math.sin(ang)) + n * e)
        layers.append(part.verts(verts))
    tip = part.verts([o + n * 0.14])[0]
    for low, high in zip(layers, layers[1:]):
        for s in range(segments):
            t = (s + 1) % segments
            part.face([low[s], low[t], high[t], high[s]], "gold_leaf", smooth=True)
    for s in range(segments):
        part.face([layers[-1][s], layers[-1][(s + 1) % segments], tip], "gold_leaf", smooth=True)


def great_beam(span, width, depth, detail):
    """A transverse cedar beam along X, centred on the origin, hanging from z = depth down to 0.
    Its soffit carries a sunk panel and its lower arrises are chamfered."""
    name = f"AX_great_beam_{span:.2f}_{width:.2f}_{depth:.2f}_d{detail}"
    mesh = _cached(name)
    if mesh is not None:
        return mesh
    part = Part(name)
    h, w = depth, width / 2
    c = 0.07 if detail else 0.0
    # section in the (y, z) plane, extruded along x
    fr = frame((0.0, 0.0, 0.0), (0.0, 1.0, 0.0), (0.0, 0.0, 1.0))   # normal +x
    if detail:
        outline = [(-w + c, 0.0), (w - c, 0.0), (w, c), (w, h * 0.62), (w - 0.04, h * 0.66),
                   (w - 0.04, h), (-w + 0.04, h), (-w + 0.04, h * 0.66), (-w, h * 0.62), (-w, c)]
    else:
        outline = [(-w, 0.0), (w, 0.0), (w, h), (-w, h)]
    part.prism(fr, outline, -span / 2, span / 2, "cedar")
    if detail:
        # a sunk panel along the soffit
        part.box(-span / 2 + 0.6, span / 2 - 0.6, -w * 0.45, w * 0.45, -0.025, 0.0, "cedar", skip="Z")
    return part.mesh(name)


def aisle_beam(length, width, depth, detail):
    """A cedar beam of the aisle ceiling along X from x = 0 to `length`, hanging from z = depth to 0."""
    name = f"AX_aisle_beam_{length:.2f}_{width:.2f}_{depth:.2f}_d{detail}"
    mesh = _cached(name)
    if mesh is not None:
        return mesh
    part = Part(name)
    w = width / 2
    fr = frame((0.0, 0.0, 0.0), (0.0, 1.0, 0.0), (0.0, 0.0, 1.0))
    c = 0.04 if detail else 0.0
    outline = [(-w + c, 0.0), (w - c, 0.0), (w, c), (w, depth), (-w, depth), (-w, c)] if c else \
        [(-w, 0.0), (w, 0.0), (w, depth), (-w, depth)]
    part.prism(fr, outline, 0.0, length, "cedar")
    return part.mesh(name)
