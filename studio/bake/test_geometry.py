"""Geometry checks run with plain Python and the studio's actual kit."""
import math
import struct
import unittest

from studio.alexandria.config import D
from studio.alexandria.kit import orders_geo
from studio.alexandria.kit.orders_geo import ionic_column
from studio.bake.geometry import _shaft_faces, clean, focal_column


def ionic(detail):
    c = D.hall.column
    return ionic_column(c.height, c.lower_diameter, c.upper_diameter, c.flutes, c.drums,
                        c.base_height, c.capital_height, c.plinth_side, detail)


class GeometryTest(unittest.TestCase):
    def test_fine_shaft_keeps_review_base_and_capital_at_float32_precision(self):
        from studio.bake.atlas import unwrap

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
        for source, low, high, offset in ((review, 0, first, 0), (fine, a, b, start),
                                          (review, last, len(review.f), end)):
            for index in range(low, high):
                j = index - low + offset
                self.assertEqual(source.m[index], hybrid.m[j])
                self.assertEqual([source.v[k] for k in source.f[index]],
                                 [hybrid.v[k] for k in hybrid.f[j]])

        def f32(x):
            return struct.unpack('f', struct.pack('f', x))[0]

        # Put the column at the actual mid-hall distance from the origin,
        # rotate its local X axis to face along the nave, then quantize.
        cx, cy = hall.nave_width / 2, hall.bay * 15
        xyz = [(f32(cx - y), f32(cy + x), f32(z)) for x, y, z in hybrid.v]
        loops = [None] * sum(map(len, hybrid.f))
        points, faces, _, weights, *_ = clean((xyz, hybrid.f, loops, [1] * len(hybrid.f),
                                                hybrid.m, ["marble"]))
        coords, _ = unwrap(points, faces, weights, 768, 2, snap=True)
        # Try both diagonals, including the 1.5 mm chamfers at the flute lips.
        for i in range(start, end - 1):
            p = [points[k] for k in faces[i]]
            uv = [(f32(x), f32(y)) for x, y in coords[i]]
            for j in range(4):
                (x, y, z), (u, v, w), (s, t, h) = p[j-2], p[j-1], p[j]
                nx = (v-y)*(h-z) - (w-z)*(t-y)
                ny = (w-z)*(s-x) - (u-x)*(h-z)
                self.assertGreater(nx * (x+u+s-3*cx) + ny * (y+v+t-3*cy), 0.)
                (x, y), (u, v), (s, t) = uv[j-2], uv[j-1], uv[j]
                self.assertGreater((u-x)*(t-y) - (v-y)*(s-x), 0.)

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
