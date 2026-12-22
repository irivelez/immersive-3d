"""Geometry checks run with plain Python and the studio's actual kit."""
import math
import struct
import unittest

from studio.alexandria.config import D
from studio.alexandria.kit import orders_geo
from studio.alexandria.kit.orders_geo import ionic_column
from studio.bake.geometry import _shaft_faces, clean, focal_column, paper_normals


def ionic(detail):
    c = D.hall.column
    return ionic_column(c.height, c.lower_diameter, c.upper_diameter, c.flutes, c.drums,
                        c.base_height, c.capital_height, c.plinth_side, detail)


class GeometryTest(unittest.TestCase):
    def test_folded_paper_keeps_positions_and_valid_smooth_normals(self):
        points = [(4, 81, .8), (4.01, 81, .8), (4.01, 81.01, .8)]
        outward = [(0., 0., 1.)] * 3
        self.assertIs(paper_normals(points, outward), outward)
        self.assertEqual(paper_normals(points, [(0., 0., -1.)] * 3), outward)
        with self.assertRaises(ValueError):
            paper_normals([points[0]] * 3, outward)

    def test_fine_shaft_keeps_review_base_and_capital_at_float32_precision(self):
        from studio.bake.atlas import _topology, unwrap

        hall = D.hall
        spec = hall.column
        hybrid = focal_column(orders_geo, spec)
        start, end = _shaft_faces(hybrid, spec.base_height)
        review = ionic(1)
        first, last = _shaft_faces(review, spec.base_height)
        fine = ionic(2)
        a, b = _shaft_faces(fine, spec.base_height)
        self.assertLess(hybrid.triangles() - review.triangles(), 22_000)
        self.assertGreater(hybrid.triangles(), review.triangles())
        self.assertEqual(len(hybrid.f), first + (b - a) + len(review.f) - last)
        changed = set()
        for source, low, high, offset in ((review, 0, first, 0), (fine, a, b, start),
                                          (review, last, len(review.f), end)):
            for index in range(low, high):
                j = index - low + offset
                self.assertEqual(source.m[index], hybrid.m[j])
                for k, l in zip(source.f[index], hybrid.f[j], strict=True):
                    if source.v[k] != hybrid.v[l]:
                        self.assertIs(source, fine)
                        x, y, z = source.v[k]
                        u, v, w = hybrid.v[l]
                        self.assertEqual(z, w)
                        self.assertAlmostEqual(math.hypot(x, y), math.hypot(u, v), places=12)
                        changed.add(round(z, 6))
        self.assertEqual(changed, {round(spec.base_height + .19 * spec.lower_diameter / 2, 6),
                                   round(spec.height - spec.capital_height - .03, 6)})

        def f32(x):
            return struct.unpack('f', struct.pack('f', x))[0]

        # Put the column at the actual mid-hall distance from the origin,
        # rotate its local X axis to face along the nave, then quantize.
        for side in (-1, 1):
            cx, cy = side * hall.nave_width / 2, hall.bay * 15
            xyz = [(f32(cx - side*y), f32(cy + side*x), f32(z)) for x, y, z in hybrid.v]
            loops = [None] * sum(map(len, hybrid.f))
            points, faces, _, weights, *_ = clean((xyz, hybrid.f, loops, [1] * len(hybrid.f),
                                                    hybrid.m, ["marble"]))
            normals, _ = _topology(points, faces)
            coords, _ = unwrap(points, faces, weights, 768, 2, snap=True)
            # Both diagonals must agree with the quad's Newell normal as well
            # as pointing outward. The original twisted stops only passed the latter.
            rim = hybrid.f[end - 1]
            for i in range(start, end - 1 + len(rim)):
                p = [points[k] for k in faces[i]]
                uv = [(f32(x), f32(y)) for x, y in coords[i]]
                a, b, c = normals[i]
                if i >= end - 1:
                    j = i - (end - 1)
                    self.assertEqual(faces[i][1:], (rim[j-1], rim[j]))
                    self.assertGreater(c, .999)
                for j in range(len(p)):
                    (x, y, z), (u, v, w), (s, t, h) = p[j-2], p[j-1], p[j]
                    nx = (v-y)*(h-z) - (w-z)*(t-y)
                    ny = (w-z)*(s-x) - (u-x)*(h-z)
                    nz = (u-x)*(t-y) - (v-y)*(s-x)
                    self.assertGreater(nx*a + ny*b + nz*c, 0.)
                    if i < end - 1:
                        self.assertGreater(nx * (x+u+s-3*cx) + ny * (y+v+t-3*cy), 0.)
                    (x, y), (u, v), (s, t) = uv[j-2], uv[j-1], uv[j]
                    self.assertGreater((u-x)*(t-y) - (v-y)*(s-x), 0.)

    def test_dense_cap_fan_only_applies_to_level_circles(self):
        def cap(n, aspect=1., lift=0.):
            points = [(math.cos(i * math.tau / n), aspect * math.sin(i * math.tau / n),
                       lift if i == 0 else 0.) for i in range(n)]
            return points, [tuple(range(n))], [(0, 0, 1)] * n, [1], [0], ["marble"]

        for source in (cap(256), cap(288, aspect=.95), cap(288, lift=.001)):
            self.assertIs(clean(source), source)
        self.assertEqual(len(clean(cap(288))[1]), 288)

    def test_remove_pole_edges_keep_the_surviving_corner_normal(self):
        vertices = [(0, 0, 0), (1, 0, 0), (0, 1, 0), (0, 1, 0)]
        faces = [(0, 1, 2, 3), (1, 3, 0), (2, 0, 1, 3)]
        data = (vertices, faces, list(range(11)), [1, .5, .25], [0, 1, 1], ["base", "shaft"])
        fixed = clean(data)
        self.assertEqual(fixed[1], [(0, 1, 2), (1, 3, 0), (0, 1, 3)])
        self.assertEqual(fixed[2], [0, 1, 2, 4, 5, 6, 8, 9, 10])
        self.assertEqual(fixed[3:], data[3:])
        self.assertIs(clean(fixed), fixed)
        self.assertEqual(len(faces[0]), 4)

    def test_draft_and_review_column_keep_area_and_all_flutes(self):
        for detail in (0, 1):
            order = ionic(detail)
            loops = [None] * sum(map(len, order.f))
            points, faces, normals, *_ = clean((order.v, order.f, loops, [1] * len(order.f), order.m, ["marble"]))
            self.assertGreater(len(faces), len(order.f))
            self.assertEqual(len(normals), sum(map(len, faces)))
            for face in faces:
                self.assertGreaterEqual(len(face), 3)
                self.assertTrue(all(math.dist(points[a], points[face[j-1]]) > 0
                                    for j, a in enumerate(face)))
            self.assertTrue({order.v[v] for f in order.f for v in f} <= {points[v] for f in faces for v in f})

    def test_console_profile_has_no_collinear_ears_or_changed_tags(self):
        points = [(0, 0, -1.2)] + [(.28 + 1.17 * t*t*(3-2*t), 0, -1.2 + 1.2*t)
                                    for t in (i/10 for i in range(11))] + [(0, 0, 0)]
        ring = tuple(range(len(points)))
        for face in (ring, ring[::-1]):
            mesh = (points, [face], [(0, -1, 0)] * len(face), [.5], [0], ["marble"], [(.25, 9)])
            xyz, faces, loops, weights, indices, _, tags = clean(mesh)
            self.assertEqual(len(faces), len(face)-2)
            self.assertEqual(tags, [(.25, 9)] * len(faces))
            self.assertEqual(weights, [.5] * len(faces))
            self.assertEqual(indices, [0] * len(faces))
            self.assertEqual(len(loops), 3 * len(faces))
            for a, b, c in faces:
                x, _, z = xyz[a]
                u, _, v = xyz[b]
                p, _, q = xyz[c]
                area = (u-x)*(q-z) - (p-x)*(v-z)
                self.assertGreater(area if face == ring else -area, .01)

    def test_flutes_get_six_texels_each_and_recesses_have_samples(self):
        from studio.bake.atlas import _anchor, _charts, unwrap
        for detail in (0, 1):
            order = ionic(detail)
            loops = [None] * sum(map(len, order.f))
            v, f, _, w, *_ = clean((order.v, order.f, loops, [1] * len(order.f), order.m, ["marble"]))
            charts = list(_charts(v, f, w))
            # The only chart spanning the entire fluted part of the shaft.
            [(short, long, drum)] = [chart for chart in charts if chart[1] > 18]
            self.assertGreater(long * 7, 6 * D.hall.column.flutes)
            self.assertLess(short, 9)
            self.assertGreater(len(drum), 250)
            size = 256
            uv, stats = unwrap(v, f, w, size, 2, snap=True)
            self.assertGreater(stats["reanchored"], 0)
            self.assertLess(stats["charts"], 600)
            for _, _, polygons in charts:
                self.assertFalse(_anchor(uv, polygons, (0, 0, size, size), size, 2))
            for i in drum:
                area = sum(uv[i][j-1][0] * y - uv[i][j-1][1] * x
                           for j, (x, y) in enumerate(uv[i]))
                self.assertGreater(area, 0)
