"""Masonry kit: one-mesh builders for the stone and timber of the hall shell.

A `Part` collects faces into one bmesh with a material slot per name, so a whole wall,
floor or moulding becomes one mesh, and a repeated piece (console, pilaster, coffer,
balustrade panel) is built once and placed many times with `lib.add` (instancing).

Frames: a frame is (origin, u, v, n) with n = u x v. A point (a, b, e) in a frame is
origin + a*u + b*v + e*n, so `a, b` run across a face and `e` comes out of it.

Owner: the shell session.
"""
import math

import bmesh
import bpy
from mathutils import Vector

from .. import materials


def frame(origin, u, v):
    """A plane through `origin` spanned by unit vectors u and v; its normal is u x v."""
    u, v = Vector(u), Vector(v)
    return (Vector(origin), u, v, u.cross(v))


def jitter(*keys):
    """A repeatable number in [0, 1) from integer keys: the same block gets the same value."""
    seed = 0.0
    for i, key in enumerate(keys):
        seed += (key + 0.37) * (12.9898 + 41.13 * i)
    value = math.sin(seed) * 43758.5453
    return value - math.floor(value)


class Part:
    """One mesh under construction. `mirror_x` builds the mirror image (x -> -x) with the
    faces turned so they still face outwards: write a part once for the left side and
    build the right side with mirror_x=True."""

    def __init__(self, name, mirror_x=False):
        self.name = name
        self.bm = bmesh.new()
        self.slots = []
        self.mirror_x = mirror_x
        self.rand = self.bm.faces.layers.float.new("ax_rand")
        self.current_rand = 0.0
        self.smoothed = False

    # -- primitives -------------------------------------------------------------------
    def _slot(self, material):
        if material not in self.slots:
            self.slots.append(material)
        return self.slots.index(material)

    def verts(self, points):
        if self.mirror_x:
            return [self.bm.verts.new((-p[0], p[1], p[2])) for p in points]
        return [self.bm.verts.new((p[0], p[1], p[2])) for p in points]

    def face(self, verts, material, smooth=False):
        if self.mirror_x:
            verts = verts[::-1]
        try:
            f = self.bm.faces.new(verts)
        except ValueError:
            return None
        f.material_index = self._slot(material)
        f[self.rand] = self.current_rand
        if smooth:
            f.smooth = True
            self.smoothed = True
        return f

    def poly(self, points, material, smooth=False):
        return self.face(self.verts(points), material, smooth)

    def box(self, x0, x1, y0, y1, z0, z1, material, skip=""):
        """An axis-aligned box. `skip` lists faces to leave out: x X y Y z Z (lower case is
        the face on the low side)."""
        x0, x1 = sorted((x0, x1))
        y0, y1 = sorted((y0, y1))
        z0, z1 = sorted((z0, z1))
        if x1 - x0 < 1e-6 or y1 - y0 < 1e-6 or z1 - z0 < 1e-6:
            return
        v = self.verts([(x0, y0, z0), (x1, y0, z0), (x1, y1, z0), (x0, y1, z0),
                        (x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)])
        for key, idx in (("z", (3, 2, 1, 0)), ("Z", (4, 5, 6, 7)), ("y", (0, 1, 5, 4)),
                         ("X", (1, 2, 6, 5)), ("Y", (2, 3, 7, 6)), ("x", (3, 0, 4, 7))):
            if key not in skip:
                self.face([v[i] for i in idx], material)

    def quadbox(self, corners, material):
        """A hexahedron from eight corners: bottom four then top four, both counter-clockwise
        seen from above."""
        v = self.verts(corners)
        for idx in ((3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)):
            self.face([v[i] for i in idx], material)

    def bar(self, p0, p1, width, depth, side, material):
        """A straight bar of rectangular section from p0 to p1. `side` is a unit vector across
        the bar for its `width`; depth runs along side x direction (that order keeps the
        faces pointing outwards)."""
        p0, p1, side = Vector(p0), Vector(p1), Vector(side)
        d = (p1 - p0).normalized()
        up = side.cross(d).normalized()
        w, h = side * (width / 2), up * (depth / 2)
        corners = [p0 - w - h, p0 + w - h, p1 + w - h, p1 - w - h,
                   p0 - w + h, p0 + w + h, p1 + w + h, p1 - w + h]
        self.quadbox(corners, material)

    def tile(self, fr, a0, a1, b0, b1, bevel, material, lift=0.0, tilt=(0.0, 0.0)):
        """The visible face of one block or slab: a rectangle in frame `fr` raised by `lift`,
        with its edges chamfered back by `bevel`, so neighbouring tiles meet in a V joint.
        `tilt` slopes the face (metres of rise per metre along a and b)."""
        o, u, v, n = fr
        ac, bc = (a0 + a1) / 2, (b0 + b1) / 2

        def p(a, b, e):
            e = e + tilt[0] * (a - ac) + tilt[1] * (b - bc)
            return o + u * a + v * b + n * e

        if bevel <= 0.0:
            self.poly([p(a0, b0, lift), p(a1, b0, lift), p(a1, b1, lift), p(a0, b1, lift)], material)
            return
        c = min(bevel, (a1 - a0) / 3, (b1 - b0) / 3)
        back = self.verts([o + u * a0 + v * b0 - n * c, o + u * a1 + v * b0 - n * c,
                           o + u * a1 + v * b1 - n * c, o + u * a0 + v * b1 - n * c])
        front = self.verts([p(a0 + c, b0 + c, lift), p(a1 - c, b0 + c, lift),
                            p(a1 - c, b1 - c, lift), p(a0 + c, b1 - c, lift)])
        self.face(front, material)
        for i in range(4):
            j = (i + 1) % 4
            self.face([back[i], back[j], front[j], front[i]], material)

    def prism(self, fr, outline, e0, e1, material, caps=True, smooth=False):
        """Extrude a polygon `outline` [(a, b)] (counter-clockwise) from e0 to e1 along the
        frame normal."""
        o, u, v, n = fr
        lo = self.verts([o + u * a + v * b + n * e0 for a, b in outline])
        hi = self.verts([o + u * a + v * b + n * e1 for a, b in outline])
        count = len(outline)
        for i in range(count):
            j = (i + 1) % count
            self.face([lo[i], lo[j], hi[j], hi[i]], material, smooth)
        if caps:
            self.face(hi, material)
            self.face(lo[::-1], material)

    def sweep(self, fr, path, profile, material, smooth=False, closed=False):
        """Sweep `profile` [(w, e)] along `path` [(a, b)] in frame `fr`. `w` is measured in the
        plane to the left of the path's direction, `e` out of the plane. Corners are mitred."""
        o, u, v, n = fr
        pts = [Vector((a, b)) for a, b in path]
        count = len(pts)
        rings = []
        for i, pt in enumerate(pts):
            dirs = []
            if closed or i > 0:
                dirs.append((pt - pts[i - 1]).normalized())
            if closed or i < count - 1:
                dirs.append((pts[(i + 1) % count] - pt).normalized())
            normals = [Vector((-d.y, d.x)) for d in dirs]
            m = Vector((0.0, 0.0))
            for nn in normals:
                m += nn
            m.normalize()
            scale = 1.0 / max(0.25, m.dot(normals[0]))
            rings.append(self.verts([o + u * (pt.x + m.x * w * scale) + v * (pt.y + m.y * w * scale) + n * e
                                     for w, e in profile]))
        pairs = list(zip(rings, rings[1:]))
        if closed:
            pairs.append((rings[-1], rings[0]))
        for r0, r1 in pairs:
            for j in range(len(profile) - 1):
                self.face([r0[j], r1[j], r1[j + 1], r0[j + 1]], material, smooth)
        return rings

    def cylinder(self, p0, p1, radius, material, segments=16, caps=True, smooth=True, radius1=None):
        """A round bar from p0 to p1 (a roll, bolster, rail or shaft); `radius1`, if given, is
        the radius at p1 (a tapered shaft)."""
        p0, p1 = Vector(p0), Vector(p1)
        axis = (p1 - p0).normalized()
        side = axis.orthogonal().normalized()
        up = axis.cross(side).normalized()
        rings = []
        for c, rad in ((p0, radius), (p1, radius if radius1 is None else radius1)):
            rings.append(self.verts([c + (side * math.cos(2 * math.pi * k / segments) +
                                          up * math.sin(2 * math.pi * k / segments)) * rad
                                     for k in range(segments)]))
        a, b = rings
        for k in range(segments):
            j = (k + 1) % segments
            self.face([a[k], a[j], b[j], b[k]], material, smooth)
        if caps:
            self.face(a[::-1], material)
            self.face(b, material)

    def dome(self, fr, a, b, radius, height, material, segments=10, rings=3):
        """A low dome (a boss or stud) standing on the frame plane at (a, b)."""
        o, u, v, n = fr
        centre = o + u * a + v * b
        layers = []
        for k in range(rings):
            t = k / rings
            r = radius * math.cos(t * math.pi / 2)
            e = height * math.sin(t * math.pi / 2)
            layers.append(self.verts([centre + (u * math.cos(2 * math.pi * s / segments) +
                                                v * math.sin(2 * math.pi * s / segments)) * r + n * e
                                      for s in range(segments)]))
        top = self.verts([centre + n * height])[0]
        for low, high in zip(layers, layers[1:]):
            for s in range(segments):
                t = (s + 1) % segments
                self.face([low[s], low[t], high[t], high[s]], material, smooth=True)
        last = layers[-1]
        for s in range(segments):
            self.face([last[s], last[(s + 1) % segments], top], material, smooth=True)

    # -- output -------------------------------------------------------------------------
    def mesh(self, name=None, smooth_angle=35.0):
        mesh = bpy.data.meshes.new(name or self.name)
        self.bm.to_mesh(mesh)
        self.bm.free()
        for slot in self.slots:
            mesh.materials.append(materials.get(slot))
        if self.smoothed:
            try:
                mesh.set_sharp_from_angle(angle=math.radians(smooth_angle))
            except Exception:
                pass
        mesh.update()
        return mesh


def ashlar(part, fr, a0, a1, b0, b1, material, course=0.62, block=1.55, bevel=0.012,
           base=0.0, phase=0.0, relief=0.0015, key=0, vary=0.36):
    """Coursed ashlar laid on the rectangle [a0, a1] x [b0, b1] of frame `fr`.

    Courses are counted from `base` and joints from a global layout, so pieces cut from the
    same wall line up with each other. `vary` scatters the block lengths; with vary = 0 the
    layout is the one the materials library paints in world space (half bond, from y = 0). Each block's face is chamfered back by `bevel` and
    stands proud of the plane by up to `relief`, the way dressed blocks never sit quite flush.
    Returns the number of blocks.
    """
    blocks = 0
    k0 = math.floor((b0 - base) / course + 1e-6)
    k1 = math.ceil((b1 - base) / course - 1e-6)
    bounds = [b0] + [base + k * course for k in range(k0 + 1, k1)
                     if b0 + 0.08 < base + k * course < b1 - 0.08] + [b1]
    for zb, zt in zip(bounds, bounds[1:]):
        k = math.floor(((zb + zt) / 2 - base) / course)
        offset = phase + (0.5 * block if k % 2 else 0.0)
        n0 = math.floor((a0 - offset) / block) - 1
        n1 = math.ceil((a1 - offset) / block) + 1
        joints = [offset + n * block + (jitter(k, n, key) - 0.5) * vary * block for n in range(n0, n1 + 1)]
        cuts = [a0] + [j for j in joints if a0 + 0.22 < j < a1 - 0.22] + [a1]
        clean = [cuts[0]]
        for c in cuts[1:]:
            if c - clean[-1] >= 0.22 or c == a1:
                clean.append(c)
        if len(clean) > 2 and clean[-1] - clean[-2] < 0.22:
            del clean[-2]
        for i, (s0, s1) in enumerate(zip(clean, clean[1:])):
            r = jitter(k, i, key, 3)
            part.current_rand = r
            part.tile(fr, s0, s1, zb, zt, bevel, material, lift=relief * r)
            blocks += 1
    part.current_rand = 0.0
    return blocks
