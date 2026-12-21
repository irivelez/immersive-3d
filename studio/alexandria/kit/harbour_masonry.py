"""Masonry helpers for the harbour: walls with real openings, prisms, ledges and boxes.

Owner: the harbour session. Everything is built from flat quads so stone reads as stone:
window slits are cut as recesses with jambs, sill, head and a back face, never painted on.
"""
import math

import bmesh
from mathutils import Matrix, Vector

from .. import lib


class Mesher:
    """Collects faces into one bmesh. Points are tuples or Vectors in the mesh's own frame."""

    def __init__(self):
        self.bm = bmesh.new()

    def poly(self, points):
        verts = [self.bm.verts.new(tuple(p)) for p in points]
        try:
            self.bm.faces.new(verts)
        except ValueError:
            pass

    def quad(self, a, b, c, d):
        self.poly((a, b, c, d))

    def box(self, x0, x1, y0, y1, z0, z1, matrix=None):
        x0, x1 = sorted((x0, x1))
        y0, y1 = sorted((y0, y1))
        z0, z1 = sorted((z0, z1))
        p = [Vector(v) for v in ((x0, y0, z0), (x1, y0, z0), (x1, y1, z0), (x0, y1, z0),
                                 (x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1))]
        if matrix is not None:
            p = [matrix @ v for v in p]
        for face in ((3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)):
            self.poly([p[i] for i in face])

    def oriented_box(self, centre, half, yaw, pitch=0.0):
        """A box of half-extents `half` = (hx, hy, hz) turned by `yaw` about Z (and `pitch` about X)."""
        m = Matrix.Translation(Vector(centre)) @ Matrix.Rotation(yaw, 4, 'Z') @ Matrix.Rotation(pitch, 4, 'X')
        hx, hy, hz = half
        self.box(-hx, hx, -hy, hy, -hz, hz, matrix=m)

    def prism(self, sides, r0, r1, z0, z1, rot=0.0, cx=0.0, cy=0.0, caps=True, flat=True):
        """A regular prism (tapering from apothem r0 to r1 when flat, else circumradius)."""
        k0 = 1.0 if not flat else 1.0 / math.cos(math.pi / sides)
        ring0, ring1 = [], []
        for i in range(sides):
            a = rot + (i + 0.5) * 2.0 * math.pi / sides if flat else rot + i * 2.0 * math.pi / sides
            ring0.append((cx + r0 * k0 * math.cos(a), cy + r0 * k0 * math.sin(a), z0))
            ring1.append((cx + r1 * k0 * math.cos(a), cy + r1 * k0 * math.sin(a), z1))
        for i in range(sides):
            j = (i + 1) % sides
            self.quad(ring0[i], ring0[j], ring1[j], ring1[i])
        if caps:
            self.poly(list(reversed(ring0)))
            self.poly(ring1)

    def panel(self, origin, t, n, u0, u1, v0, v1, openings=(), depth=0.4, back=True):
        """A vertical wall face with rectangular openings cut as recesses.

        `origin` is the point at u = 0, v = 0; `t` the unit vector along u, `n` the outward
        normal; up is +Z. `openings` are (u0, u1, v0, v1) inside the panel.
        """
        origin, t, n = Vector(origin), Vector(t), Vector(n)
        up = Vector((0.0, 0.0, 1.0))

        def p(u, v, d=0.0):
            return origin + t * u + up * v + n * d

        us = sorted({u0, u1, *[o[0] for o in openings], *[o[1] for o in openings]})
        vs = sorted({v0, v1, *[o[2] for o in openings], *[o[3] for o in openings]})
        for i in range(len(us) - 1):
            for j in range(len(vs) - 1):
                ua, ub, va, vb = us[i], us[i + 1], vs[j], vs[j + 1]
                uc, vc = (ua + ub) / 2, (va + vb) / 2
                if any(o[0] < uc < o[1] and o[2] < vc < o[3] for o in openings):
                    continue
                self.quad(p(ua, va), p(ub, va), p(ub, vb), p(ua, vb))
        for ou0, ou1, ov0, ov1 in openings:
            d = -depth
            self.quad(p(ou0, ov0), p(ou0, ov0, d), p(ou0, ov1, d), p(ou0, ov1))      # left jamb
            self.quad(p(ou1, ov0), p(ou1, ov1), p(ou1, ov1, d), p(ou1, ov0, d))      # right jamb
            self.quad(p(ou0, ov0), p(ou1, ov0), p(ou1, ov0, d), p(ou0, ov0, d))      # sill
            self.quad(p(ou0, ov1), p(ou0, ov1, d), p(ou1, ov1, d), p(ou1, ov1))      # head
            if back:
                self.quad(p(ou0, ov0, d), p(ou1, ov0, d), p(ou1, ov1, d), p(ou0, ov1, d))

    def ledge(self, sides, r_out, r_in, z, rot=0.0, cx=0.0, cy=0.0):
        """Horizontal ring between two regular polygons (apothems r_out > r_in), facing up."""
        k = 1.0 / math.cos(math.pi / sides)
        for i in range(sides):
            a0 = rot + (i + 0.5) * 2.0 * math.pi / sides
            a1 = rot + (i + 1.5) * 2.0 * math.pi / sides
            o0 = (cx + r_out * k * math.cos(a0), cy + r_out * k * math.sin(a0), z)
            o1 = (cx + r_out * k * math.cos(a1), cy + r_out * k * math.sin(a1), z)
            i1 = (cx + r_in * k * math.cos(a1), cy + r_in * k * math.sin(a1), z)
            i0 = (cx + r_in * k * math.cos(a0), cy + r_in * k * math.sin(a0), z)
            self.quad(o0, o1, i1, i0)

    def mesh(self, name, material=None, smooth=None):
        bmesh.ops.remove_doubles(self.bm, verts=self.bm.verts, dist=1e-4)
        return lib.finish(self.bm, name, material, smooth)


def faces_of(sides, rot=0.0):
    """For a regular prism: (outward normal, along-face unit vector) of each side.

    Face i is centred at angle rot + i * 2 pi / sides; the vector along it satisfies
    t x up = n, so a panel built on it faces outwards.
    """
    out = []
    for i in range(sides):
        a = rot + i * 2.0 * math.pi / sides
        n = Vector((math.cos(a), math.sin(a), 0.0))
        t = Vector((0.0, 0.0, 1.0)).cross(n)
        out.append((n, t))
    return out


def merged(meshers):
    """Not used for now: each part keeps its own mesh and material."""
    return meshers
