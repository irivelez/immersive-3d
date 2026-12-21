"""Pure-Python geometry for the classical orders (no bpy, so it can be tested anywhere).

Everything here returns a `Geo`: vertex list, face list (outward winding) and a material
slot per face. `orders.py` turns a Geo into a cached Blender mesh.

Conventions: metres, Z up. A column stands on z = 0 with its axis on the origin. An Ionic
capital spreads its volutes along local X and shows their faces to +Y and -Y, so a row of
columns along X (a porch front) needs no rotation; a row along Y is rotated 90 degrees.

Evidence, analogy and invention (see also the pull request):
  * Ionic proportions follow the Hellenistic Ionic of Asia Minor (Priene, Didyma, Magnesia),
    by analogy: Asiatic base with two scotiae and paired astragals under a horizontally
    fluted torus, 24 flutes with fillets, volutes of about three turns with a channel and a
    rim, egg-and-dart echinus, thin moulded abacus. The volute is a logarithmic spiral
    (radius halves each turn); that construction is our choice, close to Vitruvius 3.5.6.
  * Doric follows Hellenistic stoas (analogy): 20 sharp-arris flutes, three hypotrachelion
    grooves, annulets, a straight-sided echinus; entablature with taenia, regulae and
    guttae, triglyphs (two per bay) and metopes, mutules with guttae.
  * Drum heights vary by a few per cent (invention, deterministic).
"""
import math
import random

TAU = 2.0 * math.pi


class Geo:
    """Vertices, faces, per-face material slots and per-face tags.

    A tag in 0..1 is written to the mesh as the face attribute `ax_random`: the material
    library then treats the face as part of a block this module modelled itself, and takes
    that block's tone and texture offset from the tag (0 means untagged).
    """

    def __init__(self):
        self.v = []
        self.f = []
        self.m = []
        self.r = []

    def add_verts(self, pts):
        i0 = len(self.v)
        self.v.extend(pts)
        return i0

    def face(self, idx, mat=0, flip=False):
        idx = tuple(idx)
        self.f.append(idx[::-1] if flip else idx)
        self.m.append(mat)
        self.r.append(0.0)

    def grid(self, rows, closed=False, mat=0, flip=False):
        """Join row i to row i+1 with quads. Rows are equal-length lists of points."""
        n = len(rows[0])
        starts = []
        for row in rows:
            if len(row) != n:
                raise ValueError(f"grid rows differ in length: {len(row)} != {n}")
            starts.append(self.add_verts(row))
        span = n if closed else n - 1
        for a, b in zip(starts, starts[1:]):
            for j in range(span):
                k = (j + 1) % n
                self.face((a + j, a + k, b + k, b + j), mat, flip)
        return starts

    def poly(self, pts, mat=0, flip=False):
        i0 = self.add_verts(pts)
        self.face(range(i0, i0 + len(pts)), mat, flip)

    def box(self, x0, x1, y0, y1, z0, z1, mat=0, skip=()):
        """Axis-aligned box with outward faces. `skip` names faces to leave out: x0 x1 y0 y1 z0 z1."""
        x0, x1 = sorted((x0, x1))
        y0, y1 = sorted((y0, y1))
        z0, z1 = sorted((z0, z1))
        p = [(x0, y0, z0), (x1, y0, z0), (x1, y1, z0), (x0, y1, z0),
             (x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)]
        i = self.add_verts(p)
        faces = {"z0": (3, 2, 1, 0), "z1": (4, 5, 6, 7), "y0": (0, 1, 5, 4),
                 "x1": (1, 2, 6, 5), "y1": (2, 3, 7, 6), "x0": (3, 0, 4, 7)}
        for name, fc in faces.items():
            if name not in skip:
                self.face([i + c for c in fc], mat)

    def merge(self, other, xf=None, flip=False):
        """Append another Geo, optionally transforming its points; `flip` reverses winding."""
        i0 = len(self.v)
        if xf is None:
            self.v.extend(other.v)
        else:
            self.v.extend(xf(p) for p in other.v)
        for fc, mat in zip(other.f, other.m):
            fc = tuple(i0 + i for i in fc)
            self.f.append(fc[::-1] if flip else fc)
            self.m.append(mat)
        self.r.extend(other.r)

    def tag(self, f0, f1, fn):
        """Tag faces f0..f1-1 with fn(centroid)."""
        for i in range(f0, f1):
            fc = self.f[i]
            c = [sum(self.v[j][a] for j in fc) / len(fc) for a in range(3)]
            self.r[i] = fn(c)

    def mirrored_x(self):
        """A copy mirrored in the YZ plane (x -> -x), faces turned to stay outward."""
        out = Geo()
        out.merge(self, xf=lambda p: (-p[0], p[1], p[2]), flip=True)
        return out

    def triangles(self):
        return sum(len(fc) - 2 for fc in self.f)


def polar(r, a, z):
    return (r * math.cos(a), r * math.sin(a), z)


def lathe_rows(profile, segs, phase=0.0):
    """Rings for a surface of revolution; `profile` is [(r, z)] from bottom to top."""
    return [[polar(r, phase + TAU * j / segs, z) for j in range(segs)] for r, z in profile]


def lathe(g, profile, segs, mat=0, cap_bottom=False, cap_top=False, phase=0.0):
    rows = lathe_rows(profile, segs, phase)
    g.grid(rows, closed=True, mat=mat)
    if cap_bottom and profile[0][0] > 1e-6:
        g.poly(rows[0], mat, flip=True)
    if cap_top and profile[-1][0] > 1e-6:
        g.poly(rows[-1], mat)


def rect_ring(hx, hy, z, cx=0.0, cy=0.0):
    """Counter-clockwise rectangle (seen from above)."""
    return [(cx - hx, cy - hy, z), (cx + hx, cy - hy, z), (cx + hx, cy + hy, z), (cx - hx, cy + hy, z)]


def rect_stack(g, hx, hy, profile, mat=0, cap_bottom=True, cap_top=True, cx=0.0, cy=0.0):
    """A moulded rectangular block: `profile` is [(outset, z)] from bottom to top."""
    rows = [rect_ring(hx + o, hy + o, z, cx, cy) for o, z in profile]
    g.grid(rows, closed=True, mat=mat)
    if cap_bottom:
        g.poly(rows[0], mat, flip=True)
    if cap_top:
        g.poly(rows[-1], mat)


def smoothstep(e0, e1, x):
    t = min(1.0, max(0.0, (x - e0) / (e1 - e0)))
    return t * t * (3.0 - 2.0 * t)


# --------------------------------------------------------------------------- shafts

def fluted_ring(r, z, nfl, fillet, k, depth, wide=1.0, deep=1.0, inset=0.0, phase=0.0, bevel=0.0):
    """One ring of a fluted shaft, counter-clockwise.

    r       radius of the fillets (Ionic) or arrises (Doric)
    fillet  fillet width as a fraction of one flute period (0 for Doric sharp arrises)
    k       interior samples across a flute
    depth   flute depth as a fraction of the flute half-width (1 = semicircle)
    wide    0..1 scales the flute's width (rounded flute ends); 1 = full flute
    deep    0..1 scales its depth; deep = 0 with wide = 1 gives a plain cylinder ring
    inset   radial inset of the whole ring (drum-joint grooves)
    """
    period = TAU / nfl
    half = period * (1.0 - fillet) / 2.0
    R = half * r
    s = max(1e-4, depth * R)
    rc = (R * R + s * s) / (2.0 * s)
    amax = math.asin(min(1.0, R / rc))
    rr = r - inset
    pts = []
    # In a rounded stop (wide < 1) the samples include the ends of the shrunken arc, so the
    # flute meets the plain cylinder in a crisp edge; full rings leave the ends to the
    # fillet vertices.
    stop = wide < 0.999
    bev = bevel if fillet > 0.0 else 0.0
    arris = bevel if fillet <= 0.0 else 0.0
    if arris:
        # a Doric arris worn round: the sharp edge between two flutes becomes a narrow land
        # where each flute wall is `arris` deep (on the plain ring inside a rounded stop)
        da = min(arris, s * 0.5)
        xa = math.sqrt(max(0.0, rc * rc - (da + rc - s) ** 2))
        b_a = (R - xa) / r
        d_a = da * deep
        if stop:
            b_a = min(b_a, 0.5 * R * (1.0 - wide) / r)
            d_a = 0.0
    if bev:
        # the chamfer meets the flute wall where the wall is `bev` deep
        dd = min(bev, s * 0.5)
        xin = math.sqrt(max(0.0, rc * rc - (dd + rc - s) ** 2))
        b_out = bev / r                       # fillet side, angular
        b_in = (R - xin) / r                  # flute side, angular
        d_in = dd if (not stop and deep > 0.999) else dd * deep * (1.0 if not stop else 0.0)
    for i in range(nfl):
        c = phase + i * period
        if bev:
            pts.append(polar(rr, c - half - b_out, z))
            pts.append(polar(rr - d_in, c - half + b_in, z))
        elif arris:
            pts.append(polar(rr - d_a, c - half - b_a, z))
            pts.append(polar(rr - d_a, c - half + b_a, z))
        else:
            pts.append(polar(rr, c - half, z))
        for j in range(1, k + 1):
            if stop:
                a = -amax + 2.0 * amax * (j - 1) / (k - 1) if k > 1 else 0.0
            else:
                a = -amax + 2.0 * amax * j / (k + 1)
            off = rc * math.sin(a) * wide
            d = (rc * math.cos(a) - (rc - s)) * wide * deep
            pts.append(polar(rr - d, c + off / r, z))
        if fillet > 0.0:
            if bev:
                pts.append(polar(rr - d_in, c + half - b_in, z))
                pts.append(polar(rr, c + half + b_out, z))
            else:
                pts.append(polar(rr, c + half, z))
    return pts


def drum_joints(z0, z1, drums):
    """Joint heights for `drums` equal drums between z0 and z1.

    Equal on purpose: the material library tones each drum on the same spacing,
    (height - base - capital) / drums from the top of the base, so tone and joint agree.
    """
    return [z0 + (z1 - z0) * i / drums for i in range(1, drums)]


def varied_joints(z0, z1, drums, rng, spread=0.25):
    """Joint heights for drums of unequal height, as Greek drums were cut to the quarry block:
    each drum is drawn between 1 - spread and 1 + spread of the mean, then all are scaled to
    fill the shaft. For weathered variants, whose drums carry their own tone (face tags)
    instead of the material's equal spacing."""
    w = [1.0 + spread * (2.0 * rng.random() - 1.0) for _ in range(drums)]
    s = (z1 - z0) / sum(w)
    joints, z = [], z0
    for x in w[:-1]:
        z += x * s
        joints.append(z)
    return joints


def block_index(z, joints):
    """Which drum (0 = the lowest) a height falls in."""
    i = 0
    while i < len(joints) and z > joints[i]:
        i += 1
    return i


def shaft(g, rows_spec, nfl, fillet, k, depth, closed_top=True, mat=0, bevel=0.0, bevel_at=None):
    """Build a shaft from a list of (z, r, wide, deep, inset) rings, bottom to top.
    `bevel_at(z)`, if given, sets the arris chamfer per ring (wear at the foot)."""
    rows = [fluted_ring(r, z, nfl, fillet, k, depth, wide, deep, inset,
                        bevel=bevel_at(z) if bevel_at else bevel)
            for z, r, wide, deep, inset in rows_spec]
    g.grid(rows, closed=True, mat=mat)
    if closed_top:
        g.poly(rows[-1], mat)


def stop_angles(detail):
    return {0: [90.0], 1: [30.0, 60.0, 90.0], 2: [14.0, 30.0, 45.0, 60.0, 75.0, 90.0]}[detail]


def taper(z, z0, z1, r0, r1, entasis):
    """Shaft radius with entasis: straight taper plus a swelling peaking about 2/5 up."""
    t = min(1.0, max(0.0, (z - z0) / (z1 - z0)))
    return r0 + (r1 - r0) * t + entasis * math.sin(math.pi * t ** 0.8)


def shaft_rows(z_fl0, z_fl1, r0, r1, entasis, joints, flute_half, detail, groove_w=0.0035,
               groove_d=0.0022, bottom_stop=True, top_stop=True, extra=(), seed=None):
    """Rings of the fluted part: rounded flute stops at the ends, V-grooves at the joints.

    Returns (z, r, wide, deep, inset) tuples. `extra` adds plain grooves (z, width, depth).
    """
    rows = []
    def rad(z):
        return taper(z, z_fl0, z_fl1, r0, r1, entasis)
    events = []
    angles = stop_angles(detail)
    if bottom_stop:
        events.append((z_fl0, "plain"))
        for a in angles:
            zz = z_fl0 + flute_half * (1.0 - math.cos(math.radians(a)))
            events.append((zz, ("stop", math.sin(math.radians(a)))))
    else:
        events.append((z_fl0, "full"))
    z_full0 = z_fl0 + (flute_half if bottom_stop else 0.0)
    z_full1 = z_fl1 - (flute_half if top_stop else 0.0)
    js = sorted(joints)
    if seed is None:
        # the original column: one pattern of drum steps, every joint alike
        steps = [0.0]
        x = 9173
        for _ in js[:-1]:
            x = (x * 1103515245 + 12345) & 0x7FFFFFFF
            steps.append(0.0006 * ((x / 0x7FFFFFFF) * 2.0 - 1.0) if detail >= 1 else 0.0)
        steps.append(0.0)
        joint_cut = [(zj, groove_w, groove_d) for zj in js]
    else:
        # a variant: its own drum steps (up to 1 mm) and joints a little wider or tighter
        rng = random.Random(seed)
        steps = [0.0] + [0.0010 * (2.0 * rng.random() - 1.0) if detail >= 1 else 0.0 for _ in js[:-1]] + [0.0]
        joint_cut = [(zj, groove_w * (0.75 + 0.6 * rng.random()), groove_d * (0.7 + 0.7 * rng.random()))
                     for zj in js]
    cuts = (joint_cut if detail >= 1 else []) + list(extra)
    for zj, w, d in sorted(cuts):
        if z_full0 + w < zj < z_full1 - w:
            events.append((zj - w / 2, "full"))
            events.append((zj, ("groove", d)))
            events.append((zj + w / 2, "full"))
    if top_stop:
        events.append((z_full1, "full"))
        for a in reversed(angles[:-1]):
            zz = z_fl1 - flute_half * (1.0 - math.cos(math.radians(a)))
            events.append((zz, ("stop", math.sin(math.radians(a)))))
        events.append((z_fl1, "plain"))
    else:
        events.append((z_fl1, "full"))
    events.sort(key=lambda e: e[0])
    def drum_step(z):
        i = 0
        while i < len(js) and z > js[i] + 1e-9:
            i += 1
        return steps[min(i, len(steps) - 1)]
    for z, kind in events:
        r = rad(z) + (drum_step(z) if kind != "plain" and not (isinstance(kind, tuple) and kind[0] == "groove") else 0.0)
        if kind == "plain":
            rows.append((z, r, 1.0, 0.0, 0.0))
        elif kind == "full":
            rows.append((z, r, 1.0, 1.0, 0.0))
        elif kind[0] == "stop":
            rows.append((z, r, kind[1], kind[1], 0.0))
        else:
            rows.append((z, r, 1.0, 1.0, kind[1]))
    # drop rings closer than 0.2 mm (coincident events)
    clean = []
    for row in rows:
        if clean and abs(row[0] - clean[-1][0]) < 2e-4:
            continue
        clean.append(row)
    return clean


# --------------------------------------------------------------------------- Ionic

def asiatic_base_profile(r0, ph, top, detail):
    """Asiatic (Ephesian) Ionic spira and torus above the plinth, as at Didyma (analogy).

    Designed for r0 = 1.0 and a spira-plus-torus height of 0.75, then scaled.
    """
    n = {0: 2, 1: 5, 2: 9}[detail]
    P = []
    def curve(fr, fz, m=n, skip_first=True):
        for i in range(0 if not skip_first else 1, m + 1):
            t = i / m
            P.append((fr(t), fz(t)))
    P.append((1.30, -0.006))
    P.append((1.30, 0.03))
    P.append((1.27, 0.03))
    curve(lambda t: 1.27 - 0.115 * math.sin(math.pi * t) ** 0.85, lambda t: 0.03 + 0.15 * t, n + 2)
    P.append((1.27, 0.185))
    curve(lambda t: 1.27 + 0.035 * math.sin(math.pi * t), lambda t: 0.185 + 0.042 * t, n)
    curve(lambda t: 1.27 + 0.035 * math.sin(math.pi * t), lambda t: 0.227 + 0.042 * t, n)
    P.append((1.25, 0.269))
    curve(lambda t: 1.25 - 0.10 * math.sin(math.pi * t) ** 0.85, lambda t: 0.269 + 0.125 * t, n + 2)
    P.append((1.26, 0.394))
    P.append((1.26, 0.41))
    P.append((1.17, 0.41))
    # the torus, horizontally fluted (reeded) at detail >= 1
    rc, a, b, zc = 1.17, 0.145, 0.145, 0.555
    flutes = 8
    m = {0: 6, 1: flutes * 4, 2: flutes * 8}[detail]
    a0, a1 = -math.pi / 2, math.pi / 2
    for i in range(1, m + 1):
        t = i / m
        ang = a0 + (a1 - a0) * t
        r = rc + a * math.cos(ang)
        z = zc + b * math.sin(ang)
        if detail >= 1:
            # fluting across the visible face of the torus (about -65 to +80 degrees)
            lo, hi = math.radians(-62.0), math.radians(78.0)
            if lo < ang < hi:
                fr = (ang - lo) / (hi - lo) * flutes
                frac = fr - math.floor(fr)
                r -= 0.011 * math.sin(math.pi * frac) ** 0.7
        P.append((r, z))
    P.append((1.10, 0.715))
    P.append((1.10, 0.75))
    P.append((0.0, 0.75))
    sz = (top - ph) / 0.75
    return [(r * r0, ph + z * sz) for r, z in P]


def bead_and_reel(r_in, z0, z1, detail, beads=44):
    """Rows for an astragal carved as bead-and-reel (detail 2) or a plain bead."""
    h = z1 - z0
    proj = h * 0.5
    vs = {0: 4, 1: 6, 2: 10}[detail]
    if detail < 2:
        prof = [(r_in + proj * math.sin(math.pi * i / vs), z0 + h * i / vs) for i in range(vs + 1)]
        return lathe_rows(prof, {0: 24, 1: 64}[detail]), True
    per = 12
    segs = beads * per
    rows = []
    for i in range(vs + 1):
        t = i / vs
        z = z0 + h * t
        bump = math.sin(math.pi * t)
        row = []
        for j in range(segs):
            u = (j % per) / per
            if u < 0.64:  # the bead: an elongated ellipsoid
                w = (u - 0.32) / 0.32
                p = max(0.0, 1.0 - w * w) ** 0.5
            else:         # the reel: two thin discs
                w = (u - 0.64) / 0.36
                p = 0.62 if (0.15 < w < 0.42 or 0.58 < w < 0.85) else 0.30
            r = r_in + proj * bump * (0.15 + 0.85 * p) if p > 0 else r_in
            row.append(polar(r, TAU * j / segs, z))
        rows.append(row)
    return rows, True


def egg_and_dart(uc, v):
    """Relief of an egg-and-dart ovolo in [-1, 0] (0 = uncarved surface).

    uc in [-0.5, 0.5) is the position across one egg cell, v in [0, 1] up the ovolo.
    """
    if v < 0.05 or v > 0.93:
        return 0.0
    vc = 0.52
    eu, ev = 0.30, 0.37
    e = (uc / eu) ** 2 + ((v - vc) / ev) ** 2
    su, sv = eu + 0.085, ev + 0.075
    es = (uc / su) ** 2 + ((v - vc) / sv) ** 2
    ground = -1.0
    if e < 1.0:
        # the egg: a dome rising from the carved ground almost to the surface
        return ground + 0.92 * (1.0 - e) ** 0.45
    if es < 1.0:
        # the shell around the egg: a raised rim with a groove on either side
        t = (math.sqrt(es) - 1.0 / math.sqrt(1.0 + 0.0)) if False else (es - 1.0 / (1.0 + 0.0))
        ring = (math.sqrt(e) - 1.0) / (math.sqrt(e / es) - 1.0 + 1e-6)  # 0 at egg edge, 1 at shell edge
        ring = min(1.0, max(0.0, ring))
        return ground + 0.9 * math.sin(math.pi * min(1.0, max(0.0, (ring - 0.2) / 0.8))) ** 0.6
    # between the shells: the dart, an arrowhead pointing down
    du = abs(abs(uc) - 0.5)
    if v > 0.30:
        w = 0.035
    elif v > 0.14:
        w = 0.035 + 0.07 * (0.30 - v) / 0.16
    elif v > 0.08:
        w = 0.105 * (v - 0.08) / 0.06
    else:
        w = 0.0
    if du < w:
        return ground + 0.75 * (1.0 - (du / max(w, 1e-6)) ** 2)
    return ground


def leaf_and_dart(uc, v):
    """Relief of a Lesbian cyma (leaf-and-dart) in [-1, 0]: heart-shaped leaves pointing
    down with a raised rib and hollowed lobes, darts between. uc across a cell, v upward."""
    if v < 0.04 or v > 0.95:
        return 0.0
    # the leaf outline: pointed at the bottom, broad lobes near the top
    w = 0.44 * math.sin(math.pi * min(1.0, (v - 0.04) / 0.86) ** 0.75) ** 0.9
    au = abs(uc)
    if au < w:
        t = au / max(w, 1e-6)
        rib = 0.25 * max(0.0, 1.0 - t / 0.18)
        hollow = 0.30 * math.sin(math.pi * min(1.0, t / 0.9))
        edge = -1.0 + 1.0 * smoothstep(1.0, 0.86, t)
        return min(0.0, max(edge, -0.08 - hollow + rib))
    # the dart between the leaves
    du = 0.5 - au
    dw = 0.05 if v > 0.30 else 0.05 + 0.06 * (0.30 - v) / 0.26 if v > 0.04 else 0.0
    if du < dw and v > 0.10:
        return -1.0 + 0.7 * (1.0 - (du / dw) ** 2)
    return -1.0


def egg_and_shell(g, phi_c, cellw, rad, zat, carve, detail, mat=0):
    """One egg of an egg-and-dart ovolo with its shell, as ring-aligned pieces standing on the
    recessed ground. Local: uc across the cell (cell widths), v up the ovolo in [0, 1], h out
    from the ground in units of `carve`; rad(v) and zat(v) give the uncarved surface."""
    def P(uc, v, h):
        return polar(rad(v) - carve + h * carve, phi_c + uc * cellw, zat(v))
    vc, eu, ev = 0.52, 0.30, 0.37
    su, sv = eu + 0.085, ev + 0.075
    # the egg: rings of constant elliptical radius from a sunk base up to the crown
    na = {1: 12, 2: 32}[detail]
    rhos = {1: [1.0, 1.0, 0.92, 0.74, 0.45],
            2: [1.0, 1.0, 0.97, 0.92, 0.85, 0.75, 0.62, 0.47, 0.30, 0.13]}[detail]
    rows = []
    for i, rho in enumerate(rhos):
        h = -0.12 if i == 0 else 0.92 * (1.0 - rho * rho) ** 0.45
        rows.append([P(eu * rho * math.cos(TAU * j / na), vc + ev * rho * math.sin(TAU * j / na), h)
                     for j in range(na)])
    top = g.grid(rows, closed=True, mat=mat)[-1]
    c = g.add_verts([P(0.0, vc, 0.92)])
    for j in range(na):
        g.face((top + j, top + (j + 1) % na, c), mat)
    # the shell: a rounded rim around the egg, its top running into the upper fillet
    ns = {1: 16, 2: 36}[detail]
    ts = {1: [1.0, 1.0, 0.8, 0.5, 0.2, 0.0, 0.0],
          2: [1.0, 1.0, 0.96, 0.88, 0.75, 0.6, 0.5, 0.4, 0.25, 0.12, 0.04, 0.0, 0.0]}[detail]
    rows = []
    for i, t in enumerate(ts):
        h = -0.12 if i in (0, len(ts) - 1) else 0.9 * math.sin(math.pi * t) ** 0.6
        r = 0.2 + 0.8 * t
        au, av = eu + (su - eu) * r, ev + (sv - ev) * r
        rows.append([P(au * math.cos(TAU * j / ns), vc + av * math.sin(TAU * j / ns), h) for j in range(ns)])
    g.grid(rows, closed=True, mat=mat)


def dart_ridge(g, phi_c, cellw, rad, zat, carve, detail, mat=0):
    """The dart between two shells: a rounded ridge ending in an arrowhead that points down."""
    def P(uc, v, h):
        return polar(rad(v) - carve + h * carve, phi_c + uc * cellw, zat(v))
    vs = {1: [0.085, 0.11, 0.14, 0.20, 0.30, 0.55, 0.80, 0.96],
          2: [0.085, 0.10, 0.12, 0.14, 0.17, 0.20, 0.25, 0.30, 0.40, 0.55, 0.70, 0.85, 0.96]}[detail]
    nd = {1: 4, 2: 6}[detail]
    rows = []
    for v in vs:
        if v > 0.30:
            w = 0.035
        elif v > 0.14:
            w = 0.035 + 0.07 * (0.30 - v) / 0.16
        else:
            w = 0.105 * (v - 0.08) / 0.06
        hm = 0.75 * min(1.0, (v - 0.08) / 0.05)
        rows.append([P(w * (-1.0 + 2.0 * j / nd), v,
                       -0.12 if j in (0, nd) else hm * (1.0 - (-1.0 + 2.0 * j / nd) ** 2))
                     for j in range(nd + 1)])
    g.grid(rows, mat=mat)
    g.poly(rows[0], mat, flip=True)


def ionic_capital(g, H, u, z_neck, detail, mat=0, angle=False):
    """Ionic capital from the astragal up; volutes along X, faces to +Y and -Y.

    H is the top of the abacus, u scales the capital (1.0 for a 1.72 m upper diameter),
    z_neck is where the shaft's top fillet ends and the astragal begins.

    angle=True builds the Greek angle capital for a corner column whose outer corner points
    to +X/-Y (as on the Erechtheion north porch and the temple of Athena Nike): volute faces
    to -Y and +X, the corner volute turned through 45 degrees to face the corner with both
    canalis bands sweeping into it, and on the inner faces the two bolsters crossing, their
    volutes meeting at a right angle. The abacus is square.
    """
    abh = 0.16 * u
    zb1 = H - abh                 # underside of the abacus, top of the canalis band
    Rv = 0.53 * u                 # volute radius above the eye
    q = 0.5                       # the radius halves each turn
    ze = zb1 - Rv                 # eye height
    zb0 = ze + Rv * q             # bottom of the canalis band
    xe = 0.80 * u                 # eye distance from the axis
    Yf = 0.96 * u                 # plane of the volute faces
    dome = 0.03 * u               # the eye stands proud of the outer rim
    turns = 3.0
    f_w = 0.22                    # rim (fillet) width as a fraction of one coil
    ch = 0.30                     # channel depth as a fraction of one coil

    # --- astragal (bead and reel) on top of the shaft
    z_ech0 = ze - 0.10 * u
    rows, _ = bead_and_reel(0.865 * u, z_neck, z_ech0, detail)
    g.grid(rows, closed=True, mat=mat)

    # --- echinus with egg-and-dart, mostly hidden behind the bolsters at the sides.
    # The carving is built from ring-aligned pieces (egg, shell, dart) standing on a recessed
    # ground, so the outlines stay crisp instead of stair-stepping across a sampled grid.
    r_e0, r_e1 = 0.885 * u, 1.085 * u
    z_ech1 = zb0
    he = z_ech1 - z_ech0

    def ech_r(v):
        return r_e0 + (r_e1 - r_e0) * (1.0 - (1.0 - v) ** 2)

    def ech_z(v):
        return z_ech0 + he * v

    cellw = TAU / 24
    faces = (-math.pi / 2, 0.0) if angle else (math.pi / 2, -math.pi / 2)   # carved faces
    if detail == 0:
        phis = [TAU * j / 32 for j in range(32)]
        erows = [[polar(ech_r(i / 5), ph, ech_z(i / 5)) for ph in phis] for i in range(6)]
    else:
        carve = 0.030 * u
        v_lo, v_hi = 0.05, 0.93
        nphi, nmid = {1: (48, 6), 2: (96, 11)}[detail]
        phis = [TAU * j / nphi for j in range(nphi)]

        def recess(ph):
            # full depth over the three carved eggs of each face, fading out under the palmettes
            off = math.degrees(min(abs(math.remainder(ph - fc, TAU)) for fc in faces))
            return 1.0 if off <= 24.0 else max(0.06, 1.0 - (off - 24.0) / 4.0)

        mids = [v_lo + (v_hi - v_lo) * i / nmid for i in range(nmid + 1)]
        erows = [[polar(ech_r(0.0), ph, ech_z(0.0)) for ph in phis],
                 [polar(ech_r(v_lo), ph, ech_z(v_lo)) for ph in phis]]
        erows += [[polar(ech_r(v) - carve * recess(ph), ph, ech_z(v)) for ph in phis] for v in mids]
        erows += [[polar(ech_r(v_hi), ph, ech_z(v_hi)) for ph in phis],
                  [polar(ech_r(1.0), ph, ech_z(1.0)) for ph in phis]]
        for face_c in faces:
            for k in (-1, 0, 1):
                egg_and_shell(g, face_c + k * cellw, cellw, ech_r, ech_z, carve, detail, mat)
            for k in (-1.5, -0.5, 0.5, 1.5):
                dart_ridge(g, face_c + k * cellw, cellw, ech_r, ech_z, carve, detail, mat)
    g.grid(erows, closed=True, mat=mat)
    g.poly([polar(r_e0, ph, z_ech0 + 0.002) for ph in phis], mat, flip=True)
    g.poly(erows[-1], mat)

    # --- canalis band core (behind the carved faces)
    if angle:
        cc = Yf - 0.11 * u
        g.box(-cc, cc, -cc, cc, zb0, zb1 + 0.02 * u, mat)
    else:
        g.box(-xe - 0.10 * u, xe + 0.10 * u, -Yf + 0.11 * u, Yf - 0.11 * u, zb0, zb1 + 0.02 * u, mat)

    # --- volute faces: one quarter (x >= 0, y >= 0), then mirrored three times; the band
    # and the volute (spiral and eye) are kept apart for the angle capital
    band = Geo()
    vol = Geo()
    def rho_o(theta):
        return Rv * q ** (theta / TAU)
    def depth_at(s, width):
        if s <= f_w:
            return 0.0
        t = (s - f_w) / (1.0 - f_w)
        return ch * width * math.sin(math.pi * t) ** 0.9
    nch = {0: 1, 1: 4, 2: 8}[detail]
    s_list = [0.0, f_w] + [f_w + (1.0 - f_w) * i / (nch + 1) for i in range(1, nch + 1)] + [1.0]
    W0 = Rv * (1.0 - q)
    back = Yf - 0.12 * u
    # the band, from the centre line to the volute
    nb = {0: 2, 1: 6, 2: 14}[detail]
    band_rows = []
    for i in range(nb + 1):
        x = xe * i / nb
        row = [(x, back, zb1)]
        for s in s_list:
            rho = Rv - s * W0
            y = Yf + dome * (1.0 - rho / Rv) - depth_at(s, W0)
            row.append((x, y, zb1 - s * W0))
        row.append((x, back, zb0))
        band_rows.append(row)
    band.grid(band_rows, mat=mat, flip=True)
    # the spiral, from the top of the volute inwards to the eye
    step = math.radians({0: 24.0, 1: 7.5, 2: 3.6}[detail])
    theta_max = turns * TAU
    nt = int(math.ceil(theta_max / step))
    sp_rows = []
    for i in range(nt + 1):
        th = theta_max * i / nt
        phi = math.pi / 2 - th
        ro = rho_o(th)
        width = ro * (1.0 - q)
        row = []
        for s in s_list:
            rho = ro - s * width
            y = Yf + dome * (1.0 - rho / Rv) - depth_at(s, width)
            row.append((xe + rho * math.cos(phi), y, ze + rho * math.sin(phi)))
        sp_rows.append(row)
    vol.grid(sp_rows, mat=mat, flip=True)
    # the eye: a low boss
    r_eye = rho_o(theta_max) * 1.15
    ne = {0: 8, 1: 16, 2: 28}[detail]
    eye_rows = []
    for ring in range(4):
        t = ring / 3.0
        rr = r_eye * (1.0 - t) + 1e-4
        y = Yf + dome * (1.0 - r_eye / Rv) + 0.018 * u * math.sin(t * math.pi / 2) ** 0.7
        eye_rows.append([(xe + rr * math.cos(TAU * j / ne), y, ze + rr * math.sin(TAU * j / ne))
                         for j in range(ne)])
    vol.grid(eye_rows, closed=True, mat=mat, flip=True)
    vol.poly(eye_rows[-1], mat, flip=True)
    half = Geo()
    half.merge(band)
    half.merge(vol)

    # --- the bolster (pulvinus) behind the right volute, waisted, with a belt (balteus)
    nth = {0: 12, 1: 36, 2: 96}[detail]
    ny = {0: 6, 1: 18, 2: 40}[detail]
    T = (xe, zb1)
    def lam(yabs):
        t = yabs / Yf
        l = 0.80 + 0.20 * t ** 2.2
        if detail >= 1:
            bw, bd = 0.10 * u, 0.026 * u
            if yabs < bw:
                l += 0.035
            dd = abs(yabs - bw)
            if dd < bd:
                l += 0.055 * math.sqrt(max(0.0, 1.0 - (dd / bd) ** 2))
        return l
    bol = Geo()
    b_rows = []
    for i in range(ny + 1):
        eta = -1.0 + 2.0 * i / ny
        row = []
        for j in range(nth + 1):
            th = TAU * j / nth
            phi = math.pi / 2 - th
            ro = rho_o(th)
            px, pz = xe + ro * math.cos(phi), ze + ro * math.sin(phi)
            yend = Yf + dome * (1.0 - ro / Rv)
            y = eta * yend
            l = lam(abs(y))
            if detail >= 1 and 0.06 * TAU < th < 0.80 * TAU:
                # nine reeds around the visible roll; not under the belt; gone at the faces
                tr = (th - 0.06 * TAU) / (0.74 * TAU) * 9.0
                fr = tr - math.floor(tr)
                fade = (1.0 - abs(eta) ** 8) * smoothstep(0.10 * u, 0.16 * u, abs(y))
                l -= 0.022 * math.sin(math.pi * fr) ** 0.6 * fade
            row.append((T[0] + l * (px - T[0]), y, T[1] + l * (pz - T[1])))
        b_rows.append(row)
    bol.grid(b_rows, mat=mat)
    bol_front = Geo()                      # its front half, for the angle capital's corner
    bol_front.grid(b_rows[: ny // 2 + 1], mat=mat)

    # --- corner half-palmettes: three leaves over the outer eggs, from under the volute
    pal = None
    if detail >= 1:
        def r_ech(z):
            v = min(1.0, max(0.0, (z - z_ech0) / he))
            return r_e0 + (r_e1 - r_e0) * (1.0 - (1.0 - v) ** 2)
        pal = Geo()
        nt, ns = {1: (6, 4), 2: (11, 6)}[detail]
        bx, bz = xe - Rv * q ** 0.8 + 0.03 * u, zb0 - 0.035 * u
        for ang, length, wid in ((198.0, 0.24, 0.060), (222.0, 0.21, 0.055), (247.0, 0.17, 0.048)):
            a = math.radians(ang)
            dx, dz = math.cos(a), math.sin(a)
            px, pz = -dz, dx
            rows = []
            for i in range(nt + 1):
                t = 0.04 + 0.92 * i / nt
                w = wid * u * math.sin(math.pi * t ** 0.7) ** 0.8
                row = []
                for j in range(ns + 1):
                    sj = -1.0 + 2.0 * j / ns
                    x = bx + t * length * u * dx + sj * w * px
                    z = bz + t * length * u * dz + sj * w * pz
                    thick = (0.012 * u * (1.0 - sj * sj) ** 0.5 + 0.006 * u * max(0.0, 1.0 - abs(sj) * 3.0)) \
                        * math.sin(math.pi * min(1.0, t * 1.1)) ** 0.5 + 0.012 * u * t ** 3
                    y = math.sqrt(max(0.0, r_ech(z) ** 2 - x * x)) + thick - 0.004 * u
                    row.append((x, y, z))
                rows.append(row)
            leaf = Geo()
            leaf.grid(rows, mat=mat)
            f0 = [leaf.v[i] for i in leaf.f[len(leaf.f) // 2]]
            n = _newell(f0)
            pal.merge(leaf, flip=n[1] < 0)

    if not angle:
        for sx in (1.0, -1.0):
            for sy in (1.0, -1.0):
                g.merge(half, xf=lambda p, sx=sx, sy=sy: (p[0] * sx, p[1] * sy, p[2]), flip=(sx * sy < 0))
            g.merge(bol, xf=lambda p, sx=sx: (p[0] * sx, p[1], p[2]), flip=(sx < 0))
        if pal is not None:
            for sx in (1.0, -1.0):
                for sy in (1.0, -1.0):
                    g.merge(pal, xf=lambda p, sx=sx, sy=sy: (p[0] * sx, p[1] * sy, p[2]), flip=(sx * sy < 0))
    else:
        c45 = math.sqrt(0.5)
        ed = 0.90 * u                      # the corner volute's eye, on the diagonal

        def corner(p):                     # the front-right volute turned to face the corner
            dx, dy = p[0] - xe, p[1] + Yf
            return (ed + (dx - dy) * c45, -ed + (dx + dy) * c45, p[2])

        def sweep(p):                      # the front band's right half sweeping into it
            q = (p[0], -p[1], p[2])
            w = smoothstep(0.35 * u, xe, q[0])
            t = corner(q)
            return tuple(q[i] + w * (t[i] - q[i]) for i in range(3))

        # one face and its inner return; the reflection in the diagonal gives the other face
        side = Geo()
        side.merge(half, xf=lambda p: (-p[0], -p[1], p[2]))                  # front-left volute
        side.merge(bol, xf=lambda p: (-p[0], p[1], p[2]), flip=True)          # its bolster, run
        side.merge(vol, xf=lambda p: (-p[0], p[1], p[2]), flip=True)          # to the inner volute
        side.merge(band, xf=sweep, flip=True)
        if pal is not None:
            side.merge(pal, xf=lambda p: (-p[0], -p[1], p[2]))
            side.merge(pal, xf=lambda p: (p[0], -p[1], p[2]), flip=True)
        g.merge(side)
        g.merge(side, xf=lambda p: (-p[1], -p[0], p[2]), flip=True)
        g.merge(vol, xf=lambda p: corner((p[0], -p[1], p[2])), flip=True)    # the corner volute
        g.merge(bol_front, xf=corner)                                         # and its roll

    # --- abacus: thin, with an ovolo under a fillet; square on an angle capital
    hx, hy = (1.12 * u, 1.12 * u) if angle else (1.18 * u, 1.04 * u)
    ab = [(-0.07 * u, zb1 + 0.0005)]
    m = {0: 1, 1: 4, 2: 7}[detail]
    for i in range(1, m + 1):
        t = i / m
        ab.append((-0.07 * u * (1.0 - math.sin(t * math.pi / 2)), zb1 + 0.095 * u * (1.0 - math.cos(t * math.pi / 2))))
    ab.append((0.0, zb1 + 0.10 * u))
    ab.append((0.006 * u, zb1 + 0.106 * u))
    ab.append((0.006 * u, H))
    rect_stack(g, hx, hy, ab, mat)
    return dict(zb0=zb0, zb1=zb1, ze=ze, xe=xe, Yf=Yf, Rv=Rv)


def worn_plinth(g, hp, ph, e, wear, seed, detail, mat=0):
    """A square plinth whose top arris is worn unevenly: an eased edge that wanders, a few
    chips along the sides and a bigger one at a knocked corner (invention, for variety)."""
    rng = random.Random(seed * 7919 + 17)
    n = {1: 16, 2: 40}[detail]
    corners = [(-1.0, -1.0), (1.0, -1.0), (1.0, 1.0), (-1.0, 1.0)]
    samples = []
    for i in range(4):
        (x0, y0), (x1, y1) = corners[i], corners[(i + 1) % 4]
        for j in range(n):
            t = j / n
            samples.append((x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, i + t))
    side = 2.0 * hp
    chips = [(rng.random() * 4.0, (0.05 + 0.10 * rng.random()) / side, 0.008 + 0.018 * rng.random())
             for _ in range(2 + rng.randrange(3))]
    chips.append((float(rng.randrange(4)), (0.10 + 0.10 * rng.random()) / side, 0.02 + 0.02 * rng.random()))
    p1, p2 = rng.random() * TAU, rng.random() * TAU

    def chamfer(sp):
        c = e + wear * 0.003 * (1.0 + 0.5 * math.sin(sp * 5.1 + p1) + 0.5 * math.sin(sp * 11.3 + p2))
        for sc, w, d in chips:
            ds = abs(math.remainder(sp - sc, 4.0))
            if ds < w:
                c += wear * d * (1.0 - (ds / w) ** 2)
        return c

    cs = [chamfer(sp) for _, _, sp in samples]
    rows = [[(sx * (hp - e), sy * (hp - e), 0.0) for sx, sy, _ in samples],
            [(sx * hp, sy * hp, e) for sx, sy, _ in samples],
            [(sx * hp, sy * hp, ph - c) for (sx, sy, _), c in zip(samples, cs)],
            [(sx * (hp - c), sy * (hp - c), ph) for (sx, sy, _), c in zip(samples, cs)]]
    g.grid(rows, closed=True, mat=mat)
    g.poly(rows[-1], mat)


def ionic_column(height, d0, d1, flutes, drums, base_h, cap_h, plinth_side, detail, seed=3, wear=0.0,
                 angle=False):
    g = Geo()
    r0, r1 = d0 / 2.0, d1 / 2.0
    u = d1 / 1.72
    sb = r0 / 1.0
    # plinth with arrises eased by a 12 mm chamfer
    hp = plinth_side / 2.0
    ph = 0.30 * (base_h / 1.05)
    e = 0.012
    if wear > 0.0 and detail >= 1:
        worn_plinth(g, hp, ph, e, wear, seed, detail)
    else:
        rect_stack(g, hp - e, hp - e, [(0.0, 0.0), (e, e), (e, ph - e), (0.0, ph)], mat=0, cap_bottom=False)
    # spira and torus
    segs = {0: 28, 1: 64, 2: 160}[detail]
    prof = asiatic_base_profile(sb, ph, base_h, detail)
    lathe(g, prof, segs, cap_top=False)
    # the shaft: bottom fillet and apophyge, fluted drums, top apophyge and fillet
    nfl = flutes
    k = {0: 2, 1: 5, 2: 8}[detail]
    fillet = 0.22
    depth = 0.82
    bevel = 0.0015 if detail >= 2 else 0.0
    flute_half = math.pi / nfl * (1.0 - fillet) * r0
    z_cap = height - cap_h
    cap_info_neck = None
    # capital geometry fixes where the neck ends
    abh = 0.16 * u
    ze = height - abh - 0.53 * u
    z_ech0 = ze - 0.10 * u
    z_neck = z_ech0 - 0.085 * u
    z_fl0 = base_h + 0.15 * sb + 0.04 * sb
    z_fl1 = z_cap - 0.03
    rows = []
    apo = {0: 2, 1: 4, 2: 7}[detail]
    rf0 = r0 + 0.075 * sb
    rows.append((base_h - 0.03, rf0, 1.0, 0.0, 0.0))
    rows.append((base_h + 0.035 * sb, rf0, 1.0, 0.0, 0.0))
    za0, za1 = base_h + 0.035 * sb, base_h + 0.15 * sb
    for i in range(1, apo + 1):
        t = i / apo
        rows.append((za0 + (za1 - za0) * (1.0 - math.cos(t * math.pi / 2)),
                     r0 + 0.075 * sb * (1.0 - math.sin(t * math.pi / 2)), 1.0, 0.0, 0.0))
    joints = drum_joints(base_h, z_cap, drums)
    rows += shaft_rows(z_fl0, z_fl1, r0, r1, 0.022 * sb, joints, flute_half, detail,
                       seed=seed if wear > 0.0 else None)
    zt0 = z_fl1 + 0.04 * u
    zt1 = z_neck - 0.04 * u
    if detail >= 1 and z_fl1 + 0.004 < z_cap < zt0 - 0.004:
        # the joint between the top drum and the capital block
        w, d = 0.0035, 0.0022
        rr = taper(z_cap, z_fl0, z_fl1, r0, r1, 0.022 * sb)
        rows += [(z_cap - w / 2, rr, 1.0, 0.0, 0.0), (z_cap, rr, 1.0, 0.0, d), (z_cap + w / 2, rr, 1.0, 0.0, 0.0)]
    rows.append((zt0, r1, 1.0, 0.0, 0.0))
    for i in range(1, apo + 1):
        t = i / apo
        rows.append((zt0 + (zt1 - zt0) * math.sin(t * math.pi / 2),
                     r1 + 0.045 * u * (1.0 - math.cos(t * math.pi / 2)), 1.0, 0.0, 0.0))
    rows.append((z_neck, r1 + 0.045 * u, 1.0, 0.0, 0.0))
    bevel_at = None
    if wear > 0.0 and detail >= 2:
        # the fillets' arrises worn rounder at the foot, where people brush past
        bevel_at = lambda z: bevel + wear * 0.0055 * (1.0 - smoothstep(z_fl0, z_fl0 + 1.6, z))
    shaft(g, rows, nfl, fillet, k, depth, closed_top=True, bevel=bevel, bevel_at=bevel_at)
    ionic_capital(g, height, u, z_neck, detail, angle=angle)
    return g


# --------------------------------------------------------------------------- Doric

def doric_column(height, d0, d1, flutes, drums, cap_h, detail, seed=5, wear=0.0):
    g = Geo()
    r0, r1 = d0 / 2.0, d1 / 2.0
    u = d1 / 1.17
    nfl = flutes
    k = {0: 2, 1: 5, 2: 10}[detail]
    depth = 0.34
    z_cap = height - cap_h
    # annulets and echinus sit on the shaft top; the flutes stop under the annulets
    z_ann0 = z_cap
    flute_half = math.pi / nfl * r1
    neck = [(z_cap - 0.42 * u - 0.03 * i * u, 0.009 * u, 0.006 * u) for i in range(3)]
    weathered = wear > 0.0 and detail >= 1
    if weathered:
        # a variant: drums of unequal height, its own joints and drum steps, arrises worn round
        # (most at the foot, where people brush past, and a little differently on every drum),
        # and one tag per drum so each drum takes its own tone and veining
        rng = random.Random(seed * 7 + 1)
        joints = varied_joints(0.0, z_cap, drums, rng)
        arris = [rng.random() for _ in range(drums)]
        tags = [0.05 + 0.9 * rng.random() for _ in range(drums + 1)]
        bevel_at = lambda z: 0.0006 + wear * (0.0040 * (1.0 - smoothstep(0.0, 1.8, z))
                                              + 0.0016 * arris[block_index(z, joints)])
    else:
        joints = drum_joints(0.0, z_cap, drums)
        bevel_at = None
    rows = shaft_rows(0.0, z_ann0, r0, r1, 0.012 * (d0 / 1.5), joints, flute_half * 0.8, detail,
                      bottom_stop=False, top_stop=True, extra=neck if detail >= 1 else (),
                      seed=seed if wear > 0.0 else None)
    shaft(g, rows, nfl, 0.0, k, depth, closed_top=True, bevel_at=bevel_at)
    # annulets: three small steps, then a straight-sided Hellenistic echinus
    segs = {0: 24, 1: 64, 2: 128}[detail]
    ra = r1 + 0.012 * u
    zc = z_cap
    prof = [(r1 - 0.01 * u, zc - 0.002)]
    for i in range(3):
        z0 = zc + i * 0.022 * u
        prof += [(ra + 0.004 * i * u, z0), (ra + 0.004 * i * u, z0 + 0.014 * u),
                 (ra + 0.004 * i * u - 0.006 * u, z0 + 0.022 * u)]
    z_e0 = zc + 0.066 * u
    z_e1 = height - 0.25 * u
    r_top = 0.80 * u
    m = {0: 3, 1: 8, 2: 14}[detail]
    for i in range(m + 1):
        t = i / m
        # nearly straight cone, rounding into the abacus at the top
        r = (ra + 0.01 * u) + (r_top - ra - 0.01 * u) * (t + 0.18 * math.sin(math.pi * t) * (1 - t))
        z = z_e0 + (z_e1 - z_e0) * (1.0 - (1.0 - t) ** 1.15)
        prof.append((r, z))
    prof.append((r_top - 0.03 * u, z_e1 + 0.004))
    prof.append((0.0, z_e1 + 0.004))
    lathe(g, prof, segs)
    # abacus: a plain square slab with eased arrises
    hs = 0.82 * u
    e = 0.01 * u
    rect_stack(g, hs - e, hs - e, [(0.0, z_e1), (e, z_e1 + e), (e, height - e), (0.0, height)])
    if weathered:
        g.tag(0, len(g.f), lambda c: tags[block_index(c[2], joints + [z_cap])])
    return g


# --------------------------------------------------------------------------- entablatures

def extrude_profile(g, half, length, mat=0, caps=True):
    """Extrude a symmetric section along +Y. `half` is [(x, z)] for x >= 0, from the soffit
    centre outward, up the face and back to the top centre."""
    outline = [(-x, z) for x, z in reversed(half)] + [(x, z) for x, z in half]
    # drop duplicated centre points
    clean = []
    for p in outline:
        if not clean or abs(p[0] - clean[-1][0]) > 1e-7 or abs(p[1] - clean[-1][1]) > 1e-7:
            clean.append(p)
    if abs(clean[0][0] - clean[-1][0]) < 1e-7 and abs(clean[0][1] - clean[-1][1]) < 1e-7:
        clean.pop()
    rows = [[(x, 0.0, z) for x, z in clean], [(x, length, z) for x, z in clean]]
    g.grid(rows, closed=True, mat=mat, flip=True)
    if caps:
        g.poly(rows[0], mat, flip=False)
        g.poly(rows[1], mat, flip=True)
    return clean


def cyma(P, x0, z0, x1, z1, n, recta=True):
    """Append an S-curve from (x0, z0) to (x1, z1): cyma recta (concave below) or reversa."""
    for i in range(1, n + 1):
        t = i / n
        if recta:
            s = 0.5 - 0.5 * math.cos(math.pi * t)
            xx = x0 + (x1 - x0) * s
            zz = z0 + (z1 - z0) * t
        else:
            xx = x0 + (x1 - x0) * t
            zz = z0 + (z1 - z0) * (0.5 - 0.5 * math.cos(math.pi * t))
        P.append((xx, zz))


def ionic_entablature(length, a, f, c, width, detail):
    g = Geo()
    hw = width / 2.0
    n = {0: 2, 1: 5, 2: 8}[detail]
    # soffit with a sunk panel down the middle (analogy: Hellenistic architrave soffits)
    pw = min(0.45, hw * 0.48)
    P = [(0.0, 0.028), (pw, 0.028), (pw + 0.028, 0.0), (hw, 0.0)]
    # architrave: three fasciae, each a little proud of the one below, a cyma reversa crown
    P += [(hw, 0.27 * a), (hw + 0.024, 0.275 * a), (hw + 0.024, 0.56 * a),
          (hw + 0.048, 0.565 * a), (hw + 0.048, 0.86 * a)]
    crown0, crown1 = (hw + 0.048, 0.86 * a), (hw + 0.115, 0.955 * a)
    carved = detail >= 2
    if carved:
        P += [(hw + 0.02, 0.865 * a), (hw + 0.02, 0.95 * a), crown1]
    else:
        cyma(P, crown0[0], crown0[1], crown1[0], crown1[1], n, recta=False)
    P += [(hw + 0.125, 0.955 * a), (hw + 0.125, a)]
    # frieze: plain, with a small crowning moulding
    P += [(hw + 0.02, a), (hw + 0.02, a + 0.90 * f)]
    cyma(P, hw + 0.02, a + 0.90 * f, hw + 0.075, a + 0.975 * f, n, recta=False)
    P += [(hw + 0.08, a + 0.975 * f), (hw + 0.08, a + f)]
    zc = a + f
    # cornice: dentil band, ovolo, corona with a drip, cyma reversa, sima
    xd = hw + 0.08
    P += [(xd, zc + 0.31 * c)]
    def ovolo(t):
        return (xd + 0.20 * math.sin(t * math.pi / 2), zc + 0.31 * c + 0.10 * c * (1.0 - math.cos(t * math.pi / 2)))
    if carved:
        # the ovolo is carved separately below; the section steps in behind it
        P += [(xd - 0.03, zc + 0.315 * c), (xd - 0.03, zc + 0.395 * c), ovolo(1.0)]
    else:
        for i in range(1, n + 1):
            P.append(ovolo(i / n))
    xs = xd + 0.21
    P += [(xs, zc + 0.43 * c)]
    xcor = hw + 0.82
    P += [(xcor - 0.05, zc + 0.43 * c), (xcor - 0.05, zc + 0.405 * c), (xcor, zc + 0.405 * c),
          (xcor, zc + 0.72 * c)]
    cyma(P, xcor, zc + 0.72 * c, xcor + 0.045, zc + 0.78 * c, n, recta=False)
    P += [(xcor + 0.045, zc + 0.79 * c)]
    cyma(P, xcor + 0.045, zc + 0.79 * c, xcor + 0.14, zc + 0.975 * c, n + 2, recta=True)
    P += [(xcor + 0.14, zc + c), (0.0, zc + c)]
    extrude_profile(g, P, length)
    if carved:
        # egg-and-dart on the ovolo over the dentils, one egg over each dentil
        pitch = 0.285
        count = int(round(length / pitch))
        per = 8
        nv = 7
        carve = 0.022
        prof = []
        for i in range(nv + 1):
            t = i / nv
            x, z = ovolo(t)
            dx = 0.20 * math.cos(t * math.pi / 2) * math.pi / 2
            dz = 0.10 * c * math.sin(t * math.pi / 2) * math.pi / 2
            ln = math.hypot(dx, dz) or 1.0
            prof.append((x, z, dz / ln, -dx / ln, t))   # outward normal (down and out)
        for sgn in (1.0, -1.0):
            rows = []
            for j in range(count * per + 1):
                y = length * j / (count * per)
                cell = y / (length / count)
                uc = cell - math.floor(cell) - 0.5
                row = []
                for x, z, nx, nz, t in prof:
                    d = egg_and_dart(uc, 0.02 + 0.96 * t) * carve
                    row.append((sgn * (x + nx * d), y, z + nz * d))
                rows.append(row)
            g.grid(rows, mat=0, flip=(sgn > 0))
        # Lesbian cyma (leaf-and-dart) crowning the architrave
        pitch = 0.22
        count = int(round(length / pitch))
        per, nv, carve = 6, 6, 0.018
        prof = []
        for i in range(nv + 1):
            t = i / nv
            sc = 0.5 - 0.5 * math.cos(math.pi * t)
            x = crown0[0] + (crown1[0] - crown0[0]) * t
            z = crown0[1] + (crown1[1] - crown0[1]) * sc
            dx = crown1[0] - crown0[0]
            dz = (crown1[1] - crown0[1]) * 0.5 * math.pi * math.sin(math.pi * t)
            ln = math.hypot(dx, dz) or 1.0
            prof.append((x, z, dz / ln, -dx / ln, t))
        for sgn in (1.0, -1.0):
            rows = []
            for j in range(count * per + 1):
                y = length * j / (count * per)
                cell = y / (length / count)
                uc = cell - math.floor(cell) - 0.5
                rows.append([(sgn * (x + nx * leaf_and_dart(uc, t) * carve), y, z + nz * leaf_and_dart(uc, t) * carve)
                             for x, z, nx, nz, t in prof])
            g.grid(rows, mat=0, flip=(sgn > 0))
    # dentils on both faces (a continuous band at detail 0)
    zd0, zd1 = zc + 0.035 * c, zc + 0.30 * c
    proj = 0.17
    if detail == 0:
        for s in (1.0, -1.0):
            x0, x1 = s * xd, s * (xd + proj)
            g.box(x0, x1, 0.0, length, zd0, zd1, skip=("x0",) if s > 0 else ("x1",))
    else:
        dw, gap = 0.19, 0.095
        pitch = dw + gap
        count = int((length - gap) // pitch)
        off = (length - (count * pitch - gap)) / 2.0
        for s in (1.0, -1.0):
            for i in range(count):
                y0 = off + i * pitch
                x0, x1 = s * (xd - 0.01), s * (xd + proj)
                g.box(x0, x1, y0, y0 + dw, zd0, zd1, skip=("x0",) if s > 0 else ("x1",))
    return g


def gutta(g, x, y, z_top, h, r_top, r_bot, segs, mat=0):
    prof = [(r_top, z_top + 0.003), (r_bot, z_top - h)]
    rows = [[(x + r * math.cos(TAU * j / segs), y + r * math.sin(TAU * j / segs), z) for j in range(segs)]
            for r, z in prof]
    g.grid(rows, closed=True, mat=mat, flip=True)
    g.poly(rows[-1], mat, flip=False)


def doric_entablature(length, a, f, c, width, bay, detail):
    g = Geo()
    hw = width / 2.0
    n = {0: 2, 1: 4, 2: 7}[detail]
    P = [(0.0, 0.0), (hw, 0.0), (hw, 0.89 * a), (hw + 0.05, 0.89 * a), (hw + 0.05, a)]
    xm = hw - 0.02                    # metope face, a little behind the triglyphs
    zf1 = a + 0.90 * f
    P += [(xm, a), (xm, zf1), (hw + 0.045, zf1), (hw + 0.045, a + f)]
    zc = a + f
    xsoff = hw + 0.10
    xcor = hw + 0.66
    zsoff = zc + 0.10 * c
    P += [(xsoff, zc), (xsoff, zsoff), (xcor - 0.04, zsoff + 0.035 * c), (xcor - 0.04, zsoff + 0.005 * c),
          (xcor, zsoff + 0.005 * c), (xcor, zc + 0.56 * c)]
    cyma(P, xcor, zc + 0.56 * c, xcor + 0.03, zc + 0.62 * c, n, recta=False)
    P += [(xcor + 0.03, zc + 0.64 * c)]
    cyma(P, xcor + 0.03, zc + 0.64 * c, xcor + 0.12, zc + 0.96 * c, n + 2, recta=True)
    P += [(xcor + 0.12, zc + c), (0.0, zc + c)]
    extrude_profile(g, P, length)

    half_pitch = bay / 2.0
    count = max(1, int(round(length / half_pitch)))
    pitch = length / count
    tw = 0.40 * pitch                 # triglyph width; metope = 0.6 pitch
    part = tw / 6.0
    xt = hw + 0.015
    zt0, zg, zt1 = a, a + 0.80 * f, zf1
    gseg = {0: 0, 1: 6, 2: 8}[detail]
    for s in (1.0, -1.0):
        def X(x):
            return s * x
        fl = s < 0
        for i in range(count + 1):
            yc = i * pitch
            y0, y1 = yc - tw / 2.0, yc + tw / 2.0
            if i == 0:
                y0 = 0.0
            if i == count:
                y1 = length
            if detail == 0:
                g.box(X(xm - 0.01), X(xt), y0, y1, zt0, zt1, skip=("x0",) if s > 0 else ("x1",))
                continue
            # triglyph shaft with two glyphs and two half-glyphs, open at the back
            ys = [yc - 3 * part, yc - 2.5 * part, yc - 1.5 * part, yc - part, yc - 0.5 * part,
                  yc + 0.5 * part, yc + part, yc + 1.5 * part, yc + 2.5 * part, yc + 3 * part]
            xs = [xt - 0.5 * part, xt, xt, xt - 0.5 * part, xt, xt, xt - 0.5 * part, xt, xt, xt - 0.5 * part]
            plan = [(xm - 0.01, ys[0])] + list(zip(xs, ys)) + [(xm - 0.01, ys[-1])]
            plan = [(x, min(max(y, 0.0), length)) for x, y in plan]
            plan = [pt for j, pt in enumerate(plan)
                    if j == 0 or abs(pt[0] - plan[j - 1][0]) > 1e-9 or abs(pt[1] - plan[j - 1][1]) > 1e-9]
            if len(plan) < 3:
                continue
            rows = [[(X(x), y, zt0) for x, y in plan], [(X(x), y, zg) for x, y in plan]]
            g.grid(rows, mat=0, flip=fl)
            # the head over the glyphs
            g.box(X(xm - 0.01), X(xt), y0, y1, zg, zt1, skip=("x0",) if s > 0 else ("x1",))
            # regula and guttae under the taenia
            zr = 0.89 * a
            g.box(X(hw - 0.005), X(hw + 0.035), max(0.0, y0), min(length, y1), zr - 0.045, zr)
            if gseg:
                for j in range(6):
                    gy = yc - tw / 2.0 + tw * (j + 0.5) / 6.0
                    if 0.0 < gy < length:
                        gutta(g, X(hw + 0.018), gy, zr - 0.045, 0.05, 0.017, 0.021, gseg)
        # mutules on the soffit, over each triglyph and each metope
        if detail >= 1:
            for i in range(2 * count + 1):
                yc = i * pitch / 2.0
                y0, y1 = max(0.0, yc - tw / 2.0), min(length, yc + tw / 2.0)
                if y1 - y0 < 0.05:
                    continue
                xm0, xm1 = hw + 0.13, xcor - 0.08
                g.box(X(xm0), X(xm1), y0, y1, zsoff - 0.035, zsoff + 0.001)
                if detail >= 2:
                    for row in range(3):
                        gx = xm0 + (xm1 - xm0) * (row + 0.5) / 3.0
                        for j in range(6):
                            gy = yc - tw / 2.0 + tw * (j + 0.5) / 6.0
                            if 0.0 < gy < length:
                                gutta(g, X(gx), gy, zsoff - 0.035, 0.035, 0.014, 0.016, 6)
    return g


# --------------------------------------------------------------------------- nave elevation

def _newell(pts):
    nx = ny = nz = 0.0
    for i, a in enumerate(pts):
        b = pts[(i + 1) % len(pts)]
        nx += (a[1] - b[1]) * (a[2] + b[2])
        ny += (a[2] - b[2]) * (a[0] + b[0])
        nz += (a[0] - b[0]) * (a[1] + b[1])
    return nx, ny, nz


def face_toward(g, pts, target, mat=0):
    """Add a polygon whose normal points toward the point `target`."""
    n = _newell(pts)
    c = [sum(p[i] for p in pts) / len(pts) for i in range(3)]
    d = [target[i] - c[i] for i in range(3)]
    flip = (n[0] * d[0] + n[1] * d[1] + n[2] * d[2]) < 0.0
    g.poly(pts, mat, flip=flip)


def face_dir(g, pts, direction, mat=0):
    """Add a polygon whose normal points along `direction`."""
    n = _newell(pts)
    flip = (n[0] * direction[0] + n[1] * direction[1] + n[2] * direction[2]) < 0.0
    g.poly(pts, mat, flip=flip)


def clerestory_wall(length, bays, bay, z0, z1, thick, sill, head, width, splay, rebate,
                    grille=None, frame=True, frame_mat=2):
    """The clerestory wall over one colonnade, centred on x = 0 and on y = 0 (it runs from
    -length/2 to +length/2). The OUTER face is at x = -thick/2, the nave face at +thick/2.

    Each bay has one opening: straight through the outer `rebate` (the grille sits there),
    then the jambs and the soffit splay outwards by `splay` a side to the nave face; the
    sill stays level. Every arris is sharp: the reveal edges cut the sun shafts.
    """
    g = Geo()
    t = thick / 2.0
    hw = width / 2.0
    xo, xr, xi = -t, -t + rebate, t
    centres = [-length / 2.0 + (k + 0.5) * bay for k in range(bays)]
    y_lo, y_hi = -length / 2.0, length / 2.0
    for x, w_half, top, out in ((xo, hw, head, -1.0), (xi, hw + splay, head + splay, 1.0)):
        d = (out, 0.0, 0.0)
        face_dir(g, [(x, y_lo, z0), (x, y_hi, z0), (x, y_hi, sill), (x, y_lo, sill)], d)
        face_dir(g, [(x, y_lo, top), (x, y_hi, top), (x, y_hi, z1), (x, y_lo, z1)], d)
        edges = [y_lo]
        for yc in centres:
            edges += [yc - w_half, yc + w_half]
        edges.append(y_hi)
        for ya, yb in zip(edges[0::2], edges[1::2]):
            if yb - ya > 1e-6:
                face_dir(g, [(x, ya, sill), (x, yb, sill), (x, yb, top), (x, ya, top)], d)
    for yc in centres:
        target = (0.0, yc, 0.5 * (sill + head))
        sections = ((xo, xr, hw, hw, head, head), (xr, xi, hw, hw + splay, head, head + splay))
        for xa, xb, wa, wb, ha, hb in sections:
            a = [(xa, yc - wa, sill), (xa, yc + wa, sill), (xa, yc + wa, ha), (xa, yc - wa, ha)]
            b = [(xb, yc - wb, sill), (xb, yc + wb, sill), (xb, yc + wb, hb), (xb, yc - wb, hb)]
            for j in range(4):
                k = (j + 1) % 4
                tgt = (0.5 * (xa + xb), yc, 0.5 * (sill + head))
                face_toward(g, [a[j], a[k], b[k], b[j]], tgt)
        if grille is not None:
            g.merge(grille, xf=lambda p, yc=yc: (p[0] + 0.5 * (xo + xr), p[1] + yc, p[2] + sill))
        if frame:
            window_frame(g, xi, yc, hw + splay, sill, head + splay, frame_mat)
    # no bottom face: the wall stands on the cornice (coplanar faces would flicker)
    g.box(-t, t, y_lo, y_hi, z0, z1, skip=("x0", "x1", "z0"))
    return g


# A Greek window frame on the nave face: two fasciae and an outer cyma reversa, as on
# door frames of the fourth and third centuries (analogy). (offset from the opening, projection)
FRAME = [(0.0, 0.0), (0.0, 0.055), (0.13, 0.055), (0.135, 0.075), (0.22, 0.075),
         (0.235, 0.085), (0.255, 0.105), (0.275, 0.112), (0.29, 0.112), (0.29, 0.0)]


def window_frame(g, xface, yc, w_half, z_sill, z_head, mat):
    """Frame up the jambs and across the head of an opening in the wall face x = xface
    (the nave side, normal +X), standing on a projecting sill course."""
    # path around the opening: left jamb up, across the head, right jamb down
    path = [((yc - w_half, z_sill), (-1.0, 0.0)), ((yc - w_half, z_head), (-1.0, 1.0)),
            ((yc + w_half, z_head), (1.0, 1.0)), ((yc + w_half, z_sill), (1.0, 0.0))]
    rows = []
    for (py, pz), (oy, oz) in path:
        rows.append([(xface + p, py + oy * d, pz + oz * d) for d, p in FRAME])
    g.grid(rows, mat=mat, flip=True)
    # sill course under the frame and the opening
    dmax = FRAME[-1][0]
    g.box(xface - 0.02, xface + 0.13, yc - w_half - dmax - 0.06, yc + w_half + dmax + 0.06,
          z_sill - 0.17, z_sill, mat, skip=("x0",))


def clerestory_grille(width, height, across=3, high=4, member=0.12, rim=0.20, deep=0.12, embed=0.04, mat=1):
    """A strong grid of bronze-clad timber: `across` x `high` lights in a rim (director's spec).

    Local frame: the grille stands in the plane x = 0, spanning y in [-width/2, width/2]
    and z in [0, height], with `embed` extra on every side to seat it in the stone.
    Returns the Geo and its open fraction.
    """
    g = Geo()
    hw = width / 2.0
    d = deep / 2.0
    y0, y1 = -hw - embed, hw + embed
    z0, z1 = -embed, height + embed
    g.box(-d, d, y0, y1, z0, rim, mat)
    g.box(-d, d, y0, y1, height - rim, z1, mat)
    g.box(-d, d, y0, -hw + rim, rim, height - rim, mat)
    g.box(-d, d, hw - rim, y1, rim, height - rim, mat)
    inner_w = width - 2 * rim
    inner_h = height - 2 * rim
    light_w = (inner_w - (across - 1) * member) / across
    light_h = (inner_h - (high - 1) * member) / high
    for i in range(1, across):
        yc = -hw + rim + i * light_w + (i - 0.5) * member
        g.box(-d, d, yc - member / 2, yc + member / 2, rim, height - rim, mat)
    for j in range(1, high):
        zc = rim + j * light_h + (j - 0.5) * member
        g.box(-d * 0.9, d * 0.9, -hw + rim, hw - rim, zc - member / 2, zc + member / 2, mat)
    # round bronze bosses where the members cross or meet the rim: they print as nodes in
    # the pattern of sun on the floor (invention, after studded bronze door leaves)
    ys = [-hw + rim / 2] + [-hw + rim + i * light_w + (i - 0.5) * member for i in range(1, across)] + [hw - rim / 2]
    zs = [rim / 2] + [rim + j * light_h + (j - 0.5) * member for j in range(1, high)] + [height - rim / 2]
    segs = 12
    rb = member * 0.72
    for iy, yc in enumerate(ys):
        for iz, zc in enumerate(zs):
            on_rim_y = iy in (0, len(ys) - 1)
            on_rim_z = iz in (0, len(zs) - 1)
            if on_rim_y and on_rim_z:
                continue
            ring0 = [(-d - 0.022, yc + rb * math.cos(TAU * j / segs), zc + rb * math.sin(TAU * j / segs)) for j in range(segs)]
            ring1 = [(d + 0.022, yc + rb * math.cos(TAU * j / segs), zc + rb * math.sin(TAU * j / segs)) for j in range(segs)]
            starts = g.grid([ring0, ring1], closed=True, mat=mat)
            n = _newell([g.v[starts[0]], g.v[starts[0] + 1], g.v[starts[1] + 1], g.v[starts[1]]])
            cx = (g.v[starts[0]][1] + g.v[starts[0] + 1][1]) / 2 - yc
            cz = (g.v[starts[0]][2] + g.v[starts[0] + 1][2]) / 2 - zc
            if n[1] * cx + n[2] * cz < 0:
                for fi in range(len(g.f) - segs, len(g.f)):
                    g.f[fi] = g.f[fi][::-1]
            face_dir(g, list(ring0), (-1.0, 0.0, 0.0), mat)
            face_dir(g, list(ring1), (1.0, 0.0, 0.0), mat)
    open_area = across * high * light_w * light_h
    return g, open_area / (width * height)


def anta(width, proj, embed, height, base_h, cap_h, r0, detail):
    """A pilaster closing a colonnade against an end wall: moulded base, plain shaft and a
    moulded Ionic anta capital. Local: centred on x = 0, the wall face at y = 0, projecting
    to +Y; built open on the wall side."""
    g = Geo()
    hx = width / 2.0
    def ring(o, z):
        return [(-hx - o, -embed, z), (-hx - o, proj + o, z), (hx + o, proj + o, z), (hx + o, -embed, z)]
    prof = asiatic_base_profile(1.0, 0.30 * (base_h / 1.05), base_h, min(detail, 1))
    pl = 0.30 * (base_h / 1.05)
    rows = [ring(0.30, 0.0), ring(0.30, pl)]
    for r, z in prof:
        if r < 0.5:
            continue
        rows.append(ring((r - 1.10) * r0 + 0.02, z))
    zs1 = height - cap_h
    rows.append(ring(0.0, base_h))
    rows.append(ring(0.0, zs1))
    n = {0: 2, 1: 5, 2: 8}[detail]
    # anta capital: astragal, ovolo, cavetto and a crowning fillet
    zc = zs1
    for i in range(1, n + 1):
        t = i / n
        rows.append(ring(0.03 * math.sin(math.pi * t), zc + 0.08 * t))
    zc += 0.08
    for i in range(1, n + 1):
        t = i / n
        rows.append(ring(0.10 * math.sin(t * math.pi / 2), zc + 0.26 * (1 - math.cos(t * math.pi / 2))))
    zc += 0.26
    rows.append(ring(0.10, zc + 0.04))
    zc += 0.04
    for i in range(1, n + 1):
        t = i / n
        rows.append(ring(0.10 + 0.08 * (1 - math.cos(t * math.pi / 2)), zc + 0.30 * math.sin(t * math.pi / 2)))
    rows.append(ring(0.18, height))
    # monotonic heights
    clean = []
    for row in rows:
        if clean and row[0][2] <= clean[-1][0][2] + 1e-6:
            continue
        clean.append(row)
    g.grid(clean, mat=0, flip=True)
    g.poly(clean[-1], 0, flip=True)
    return g
