"""Geometry helpers for the approach. Owner: the approach session.

A Builder collects many parts into one bmesh, so a whole paved court or a whole wall of
ashlar is a single mesh. Every face carries the attribute `ax_random` (0..1), one value
per block, so the material library can vary block from block without UV maps.
"""
import math
import random

import bmesh
import bpy

from .. import materials

# Box faces for 8 points ordered (x0,y0,z0) (x1,y0,z0) (x1,y1,z0) (x0,y1,z0), then z1.
BOX = ((3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7))


class Builder:
    """Accumulate parts into one bmesh; `use` switches material, `block` starts a new block."""

    def __init__(self, name, seed=1):
        self.name = name
        self.bm = bmesh.new()
        self.names = []
        self.index = 0
        self.rng = random.Random(seed)
        self.value = 0.0
        try:
            self.layer = self.bm.faces.layers.float.new("ax_random")
        except Exception:  # an API change must never stop the build
            self.layer = None

    # -- bookkeeping -------------------------------------------------------------------
    def use(self, material):
        if material not in self.names:
            self.names.append(material)
        self.index = self.names.index(material)
        return self

    def block(self, value=None):
        """A new modelled block: its faces share one value in 0.001..1. The material
        library draws no joints on tagged ashlar and paving faces: these have real ones."""
        self.value = 0.001 + 0.998 * self.rng.random() if value is None else value
        return self

    def plain(self):
        """A mass modelled without joints: untagged (0), so the library draws its own."""
        self.value = 0.0
        return self

    def verts(self, points):
        new = self.bm.verts.new
        return [new(p) for p in points]

    def face(self, verts, smooth=False):
        f = self.bm.faces.new(verts)
        f.material_index = self.index
        f.smooth = smooth
        if self.layer is not None:
            f[self.layer] = self.value
        return f

    def mesh(self):
        bm = self.bm
        if len(bm.faces):
            bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
        mesh = bpy.data.meshes.new(self.name)
        bm.to_mesh(mesh)
        bm.free()
        for name in self.names:
            mesh.materials.append(materials.get(name))
        mesh.update()
        return mesh

    # -- solids ------------------------------------------------------------------------
    def hexa(self, points):
        """A six-sided solid from 8 points in BOX order (they need not be a box)."""
        v = self.verts(points)
        for f in BOX:
            self.face([v[i] for i in f])
        return self

    def box(self, x0, x1, y0, y1, z0, z1):
        x0, x1 = sorted((x0, x1))
        y0, y1 = sorted((y0, y1))
        z0, z1 = sorted((z0, z1))
        return self.hexa([(x0, y0, z0), (x1, y0, z0), (x1, y1, z0), (x0, y1, z0),
                          (x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)])

    def cbox(self, x0, x1, y0, y1, z0, z1, b):
        """A box with every edge chamfered by `b`: how a dressed block catches light."""
        x0, x1 = sorted((x0, x1))
        y0, y1 = sorted((y0, y1))
        z0, z1 = sorted((z0, z1))
        cx, cy, cz = (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2
        hx, hy, hz = (x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2
        b = min(b, hx * 0.45, hy * 0.45, hz * 0.45)
        if b <= 1e-4:
            return self.box(x0, x1, y0, y1, z0, z1)
        corner = {}
        for sx in (-1, 1):
            for sy in (-1, 1):
                for sz in (-1, 1):
                    corner[(sx, sy, sz)] = self.verts([
                        (cx + sx * hx, cy + sy * (hy - b), cz + sz * (hz - b)),
                        (cx + sx * (hx - b), cy + sy * hy, cz + sz * (hz - b)),
                        (cx + sx * (hx - b), cy + sy * (hy - b), cz + sz * hz)])
        loop = ((-1, -1), (1, -1), (1, 1), (-1, 1))
        for s in (-1, 1):
            self.face([corner[(s, a, c)][0] for a, c in loop])
            self.face([corner[(a, s, c)][1] for a, c in loop])
            self.face([corner[(a, c, s)][2] for a, c in loop])
        for a in (-1, 1):
            for c in (-1, 1):
                self.face([corner[(a, c, -1)][0], corner[(a, c, -1)][1], corner[(a, c, 1)][1], corner[(a, c, 1)][0]])
                self.face([corner[(a, -1, c)][0], corner[(a, -1, c)][2], corner[(a, 1, c)][2], corner[(a, 1, c)][0]])
                self.face([corner[(-1, a, c)][1], corner[(-1, a, c)][2], corner[(1, a, c)][2], corner[(1, a, c)][1]])
        for vx, vy, vz in corner.values():
            self.face([vx, vy, vz])
        return self

    def slab(self, x0, x1, y0, y1, tops, depth=0.3, b=0.0):
        """A paving slab: corner top heights `tops` for (x0,y0) (x1,y0) (x1,y1) (x0,y1),
        top edges chamfered by `b`, or by four chamfers for the y0, x1, y1 and x0 edges, so
        each arris can be worn or chipped on its own. The hidden bottom face is left out."""
        corners = ((x0, y0), (x1, y0), (x1, y1), (x0, y1))
        inward = ((1, 1), (-1, 1), (-1, -1), (1, -1))
        edges = tuple(b) if isinstance(b, (tuple, list)) else (b, b, b, b)
        low = min(tops) - depth
        bottom = self.verts([(x, y, low) for x, y in corners])
        if max(edges) > 0:
            bx = (edges[3], edges[1], edges[1], edges[3])         # the x-side edge at each corner
            by = (edges[0], edges[0], edges[2], edges[2])         # and the y-side edge
            ring = self.verts([(x, y, t - (ex + ey) / 2) for (x, y), t, ex, ey in zip(corners, tops, bx, by)])
            top = self.verts([(x + sx * ex, y + sy * ey, t)
                              for (x, y), (sx, sy), t, ex, ey in zip(corners, inward, tops, bx, by)])
        else:
            ring = top = self.verts([(x, y, t) for (x, y), t in zip(corners, tops)])
        for i in range(4):
            j = (i + 1) % 4
            self.face((bottom[i], bottom[j], ring[j], ring[i]))
            if max(edges) > 0:
                self.face((ring[i], ring[j], top[j], top[i]))
        self.face(top)
        return self

    def loft(self, x0, x1, y0, y1, profile, mask=(1, 1, 1, 1), caps=True):
        """A moulding: the rectangle x0..x1, y0..y1 grown outwards by d at height z for
        each (d, z) of `profile`, bottom to top. `mask` scales d on the sides
        (x0, x1, y0, y1), so a side that abuts something can stay flush (0)."""
        mx0, mx1, my0, my1 = mask
        rings = []
        for d, z in profile:
            rings.append(self.verts([(x0 - d * mx0, y0 - d * my0, z), (x1 + d * mx1, y0 - d * my0, z),
                                     (x1 + d * mx1, y1 + d * my1, z), (x0 - d * mx0, y1 + d * my1, z)]))
        for low, high in zip(rings, rings[1:]):
            for i in range(4):
                j = (i + 1) % 4
                self.face((low[i], low[j], high[j], high[i]))
        if caps:
            self.face(list(reversed(rings[0])))
            self.face(rings[-1])
        return self

    def slab_quad(self, pts, tops, depth=0.3, b=0.0):
        """A slab on any convex quad (counter-clockwise from above), top edges chamfered."""
        low = min(tops) - depth
        bottom = self.verts([(x, y, low) for x, y in pts])
        if b > 0:
            inset = []
            n = len(pts)
            for i in range(n):
                (px, py), (cx, cy), (nx, ny) = pts[i - 1], pts[i], pts[(i + 1) % n]
                e1 = (cx - px, cy - py)
                e2 = (nx - cx, ny - cy)
                l1 = math.hypot(*e1) or 1.0
                l2 = math.hypot(*e2) or 1.0
                n1 = (-e1[1] / l1, e1[0] / l1)
                n2 = (-e2[1] / l2, e2[0] / l2)
                k = b / max(0.2, 1.0 + n1[0] * n2[0] + n1[1] * n2[1])
                inset.append((cx + k * (n1[0] + n2[0]), cy + k * (n1[1] + n2[1])))
            ring = self.verts([(x, y, t - b) for (x, y), t in zip(pts, tops)])
            top = self.verts([(x, y, t) for (x, y), t in zip(inset, tops)])
        else:
            ring = top = self.verts([(x, y, t) for (x, y), t in zip(pts, tops)])
        for i in range(4):
            j = (i + 1) % 4
            self.face((bottom[i], bottom[j], ring[j], ring[i]))
            if b > 0:
                self.face((ring[i], ring[j], top[j], top[i]))
        self.face(top)
        return self

    def bridge(self, a, b):
        """A solid between two matching closed outlines of 3D points (a swept section)."""
        p = self.verts(a)
        q = self.verts(b)
        n = len(a)
        self.face(p)
        self.face(list(reversed(q)))
        for i in range(n):
            j = (i + 1) % n
            self.face((p[i], p[j], q[j], q[i]))
        return self

    def prism(self, outline, axis, a0, a1):
        """Extrude a closed outline of (u, v) points along `axis` from a0 to a1.
        axis 'x': (u, v) are (y, z); 'y': (x, z); 'z': (x, y)."""
        def at(u, v, a):
            if axis == "x":
                return (a, u, v)
            if axis == "y":
                return (u, a, v)
            return (u, v, a)
        p = self.verts([at(u, v, a0) for u, v in outline])
        q = self.verts([at(u, v, a1) for u, v in outline])
        n = len(outline)
        self.face(p)
        self.face(list(reversed(q)))
        for i in range(n):
            j = (i + 1) % n
            self.face((p[i], p[j], q[j], q[i]))
        return self

    def lathe(self, profile, segments, centre=(0.0, 0.0, 0.0), axis="z", smooth=True, caps=True):
        """Revolve (radius, height) pairs about an axis through `centre`."""
        cx, cy, cz = centre
        rings = []
        for r, h in profile:
            ring = []
            for i in range(segments):
                t = 2 * math.pi * i / segments
                c, s = r * math.cos(t), r * math.sin(t)
                if axis == "z":
                    ring.append((cx + c, cy + s, cz + h))
                elif axis == "x":
                    ring.append((cx + h, cy + c, cz + s))
                else:
                    ring.append((cx + c, cy + h, cz + s))
            rings.append(self.verts(ring))
        for low, high in zip(rings, rings[1:]):
            for i in range(segments):
                j = (i + 1) % segments
                self.face((low[i], low[j], high[j], high[i]), smooth=smooth)
        if caps:
            self.face(list(reversed(rings[0])))
            self.face(rings[-1])
        return self


def pave(b, x0, x1, y0, y1, height, rng, row=(1.2, 2.1), length=(1.3, 2.5), joint=0.008,
         bevel=0.012, depth=0.3, wear=0.004, skip=None, crack=0.07, repair=0.025, repair_with="limestone_rough",
         mortar=None, recess=0.004):
    """Lay courses of slabs across Y (each course a row along X) over a rectangle.

    `height(x, y)` is the finished surface, so a drainage fall is just a function.
    Each slab sits a few millimetres proud or sunk and a little out of plane, as laid
    stone does after centuries of feet. Each arris gets its own chamfer about `bevel`,
    and about one in eight is worn or chipped to twice that. With `mortar` (a material)
    the joints are filled to `recess` below the lowest arris of each slab, so they read as
    pointed joints rather than open trenches.
    """
    g = joint / 2
    y = y0
    while y < y1 - 1e-3:
        yb = min(y1, y + rng.uniform(*row))
        if y1 - yb < row[0] * 0.6:
            yb = y1
        x = x0
        first = True
        while x < x1 - 1e-3:
            span = rng.uniform(*length) * (rng.uniform(0.35, 1.0) if first else 1.0)
            first = False
            xb = min(x1, x + span)
            if x1 - xb < length[0] * 0.5:
                xb = x1
            if not (skip and skip(x, xb, y, yb)):
                lift = rng.uniform(-wear, wear * 0.5)
                corners = ((x + g, y + g), (xb - g, y + g), (xb - g, yb - g), (x + g, yb - g))
                tops = [height(cx, cy) + lift + rng.uniform(-wear, wear) * 0.6 for cx, cy in corners]
                edges = (tuple(bevel * (rng.uniform(1.6, 2.6) if rng.random() < 0.12 else rng.uniform(0.55, 1.0))
                               for _ in range(4)) if bevel > 0 else 0.0)
                if mortar:
                    # the half-joint round this slab, each side pointed to just below its own arris
                    keep = b.index
                    b.use(mortar).block()
                    e = edges if bevel > 0 else (0.0, 0.0, 0.0, 0.0)
                    cell = ((x, y), (xb, y), (xb, yb), (x, yb))
                    for i, (ia, ib) in enumerate(((0, 1), (1, 2), (2, 3), (3, 0))):
                        (ax_, ay_), (bx_, by_) = cell[ia], cell[ib]
                        nx, ny = (0.0, g) if i == 0 else (-g, 0.0) if i == 1 else (0.0, -g) if i == 2 else (g, 0.0)
                        za, zb = tops[ia] - e[i] - recess, tops[ib] - e[i] - recess
                        b.face(b.verts([(ax_, ay_, za), (bx_, by_, zb), (bx_ + nx, by_ + ny, zb),
                                        (ax_ + nx, ay_ + ny, za)]))
                    b.index = keep
                roll = rng.random() if wear > 0 else 1.0
                if roll < repair:
                    keep = b.index
                    b.use(repair_with)
                    b.block().slab(x + g, xb - g, y + g, yb - g, [t - wear * 0.8 for t in tops], depth,
                                   tuple(e * 0.6 for e in edges) if bevel > 0 else 0.0)
                    b.index = keep
                elif roll < repair + crack and xb - x > 0.9:
                    # a slab broken across, the two halves settled unevenly
                    u0, u1 = rng.uniform(0.3, 0.7), rng.uniform(0.3, 0.7)
                    c0, c1 = x + (xb - x) * u0, x + (xb - x) * u1
                    gc = 0.0015
                    sink = rng.uniform(0.003, 0.010)
                    left = ((x + g, y + g), (c0 - gc, y + g), (c1 - gc, yb - g), (x + g, yb - g))
                    right = ((c0 + gc, y + g), (xb - g, y + g), (xb - g, yb - g), (c1 + gc, yb - g))
                    tl = [height(px, py) + lift + rng.uniform(-wear, wear) * 0.6 for px, py in left]
                    tr = [height(px, py) + lift - sink + rng.uniform(-wear, wear) * 0.6 for px, py in right]
                    b.block().slab_quad(left, tl, depth, bevel)
                    b.slab_quad(right, tr, depth, bevel)
                else:
                    b.block().slab(x + g, xb - g, y + g, yb - g, tops, depth, edges)
            x = xb
        y = yb
    return b


def ashlar(b, x0, x1, y0, y1, z0, z1, rng, course=0.62, block=1.55, joint=0.006, bevel=0.012,
           holes=(), along="y"):
    """Coursed ashlar: chamfered blocks in courses with staggered joints. The wall runs
    along `along` ('x' or 'y'); `holes` is a list of (a0, a1, z0, z1) openings to leave out."""
    z = z0
    k = 0
    a_lo, a_hi = (y0, y1) if along == "y" else (x0, x1)
    g = joint / 2
    while z < z1 - 1e-3:
        zt = min(z1, z + course * rng.uniform(0.92, 1.08))
        if z1 - zt < course * 0.4:
            zt = z1
        a = a_lo
        start = (0.5 if k % 2 else 0.0) * block + rng.uniform(-0.2, 0.2)
        cuts = sorted(c for h0, h1, hz0, hz1 in holes if hz0 < zt and hz1 > z for c in (h0, h1))
        first = True
        while a < a_hi - 1e-3:
            span = block * rng.uniform(0.75, 1.3)
            if first:
                span = max(0.4, span - start)
                first = False
            ab = min(a_hi, a + span)
            if a_hi - ab < 0.35:
                ab = a_hi
            for c in cuts:  # a block never bridges the edge of an opening
                if a + 1e-3 < c < ab - 1e-3:
                    ab = c
                    break
            open_here = any(h0 < ab - 1e-3 and h1 > a + 1e-3 and hz0 < zt and hz1 > z
                            for h0, h1, hz0, hz1 in holes)
            if not open_here:
                if along == "y":
                    b.block().cbox(x0, x1, a + g, ab - g, z + g, zt - g, bevel)
                else:
                    b.block().cbox(a + g, ab - g, y0, y1, z + g, zt - g, bevel)
            a = ab
        z = zt
        k += 1
    return b
