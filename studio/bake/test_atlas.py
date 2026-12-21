"""Run from the checkout root with python3 -m unittest studio.bake.test_atlas."""
import math
import random
import unittest

from studio.bake.atlas import _pack, unwrap


def signed_area(poly):
    return sum(poly[i-1][0] * y - poly[i-1][1] * x for i, (x, y) in enumerate(poly)) / 2


def drum(count=12):
    """A tapered test drum. Rotate loop starts so face order cannot define the seam."""
    verts = [(r * math.cos(i * math.tau / count), r * math.sin(i * math.tau / count), z)
             for z, r in [(0, 1), (1, .96), (2, .92), (3, .88)] for i in range(count)]
    faces = [tuple(reversed(range(count)))]
    for row in range(3):
        for i in range(count):
            a, b = row * count + i, row * count + (i + 1) % count
            quad = a, b, b + count, a + count
            faces.append(quad[i % 4:] + quad[:i % 4])
    faces.append(tuple(range(3 * count, 4 * count)))
    return verts, faces


class AtlasTest(unittest.TestCase):
    def test_skyline_reserves_disjoint_integer_rectangles(self):
        rng = random.Random(59)
        charts = [(rng.randrange(1, 9), rng.randrange(10, 51), None) for _ in range(500)]
        charts.extend([(7, 460, None), (50, 500, None)])
        charts.sort(key=lambda chart: chart[1], reverse=True)
        slots = _pack(charts, density=1, size=512, margin=2)
        self.assertEqual(len(slots), len(charts))
        rows = [0] * 512
        for (x, y, w, h), (width, height, _) in zip(slots, charts):
            self.assertEqual((w, h), (width + 4, height + 4))
            self.assertTrue(0 <= x <= 512 - w and 0 <= y <= 512 - h)
            mask = ((1 << w) - 1) << x
            for line in range(y, y + h):
                self.assertFalse(rows[line] & mask)
                rows[line] |= mask

    def test_separate_instances_and_linear_weight(self):
        square = [(0, 0, 0), (4, 0, 0), (4, 4, 0), (0, 4, 0)]
        args = (square * 2, [(0, 1, 2, 3), (4, 5, 6, 7)], [1, .25], 512, 5)
        (a, b), stats = unwrap(*args)
        self.assertEqual(unwrap(*args), ([a, b], stats))
        self.assertEqual(stats["charts"], 2)
        self.assertAlmostEqual(signed_area(a) / signed_area(b), 16)
        self.assertAlmostEqual(math.dist(a[0], a[1]) * 512 / 4, stats["density"])
        self.assertAlmostEqual(stats["occupancy"], signed_area(a) + signed_area(b))
        self.assertLessEqual(stats["occupancy"], stats["packed"])
        self.assertLessEqual(stats["packed"], 1)
        for corner in a + b:
            for t in corner:
                self.assertTrue(5 <= 512 * t <= 512 - 5)
        gap = max(max(min(q[k] for q in b) - max(q[k] for q in a),
                      min(q[k] for q in a) - max(q[k] for q in b)) for k in (0, 1))
        self.assertGreaterEqual(512 * gap, 10)

    def test_share_inside_planar_patch_split_at_crease(self):
        vertices = [(0, 0, 0), (1, 0, 0), (1, 1, 0), (0, 1, 0), (0, 0, 1)]
        (a, b, _), stats = unwrap(vertices, [(0, 1, 2), (0, 2, 3), (0, 3, 4)], [1] * 3, 256, 2)
        self.assertEqual(stats["charts"], 2)
        self.assertEqual([a[0], a[2]], b[:2])

    def test_overlapping_fan_cannot_share_chart(self):
        # The fifth triangle folds onto the first despite identical normals.
        vertices = [(0, 0, 0), (1, 0, 0), (0, 1, 0), (-1, 0, 0), (0, -1, 0),
                    (1, 0, 0), (0, 1, 0)]
        faces = [(0, i, i+1) for i in range(1, 6)]
        uv, stats = unwrap(vertices, faces, [1] * 5, 128, 3)
        self.assertEqual(stats["charts"], 2)
        self.assertGreater(math.dist(uv[0][0], uv[-1][0]), 6 / 128)

    def test_closed_quad_belts_have_one_seam_and_a_density_break(self):
        vertices, faces = drum()
        uv, stats = unwrap(vertices, faces, [1] * 25 + [.5] * 13, 512, 4)
        self.assertEqual(stats["charts"], 4)  # two caps, one belt per weight
        self.assertTrue(all(signed_area(poly) > 0 for poly in uv))
        for start in (1, 13, 25):
            seams = 0
            for j in range(12):
                a, b = start + j, start + (j + 1) % 12
                shared = set(faces[a]) & set(faces[b])
                seams += any(uv[a][faces[a].index(k)] != uv[b][faces[b].index(k)] for k in shared)
            self.assertEqual(seams, 1)

    def test_unusable_input(self):
        vertices = [(0, 0, 0), (1, 0, 0), (0, 1, 0)]
        with self.assertRaisesRegex(ValueError, "Zero-area"):
            unwrap(vertices, [(0, 0, 1)], [1], 128, 2)
        with self.assertRaisesRegex(ValueError, "at least 9px"):
            unwrap(vertices, [(0, 1, 2)], [1], 8, 4)
        with self.assertRaisesRegex(ValueError, "positive"):
            unwrap(vertices, [(0, 1, 2)], [0], 128, 2)

    def test_open_fluted_belt_and_detached_caps(self):
        vertices, faces = drum()
        for index in (0, -1):
            copy = [vertices[i] for i in faces[index]]
            faces[index] = tuple(range(len(vertices), len(vertices) + len(copy)))
            vertices.extend(copy)
        uv, stats = unwrap(vertices, faces, [1] * len(faces), 512, 2)
        self.assertEqual(stats["charts"], 3)
        self.assertTrue(all(signed_area(poly) > 0 for poly in uv))

    def test_chamfered_paving_is_a_single_receiver(self):
        vertices = [(x, y, z) for inset, z in [(0, -.004), (.004, 0)]
                    for x, y in [(inset, inset), (1-inset, inset), (1-inset, 1-inset), (inset, 1-inset)]]
        faces = [(4, 5, 6, 7)] + [(i, (i+1) % 4, (i+1) % 4 + 4, i+4) for i in range(4)]
        uv, stats = unwrap(vertices, faces, [1] * 5, 256, 2)
        self.assertEqual(stats["charts"], 1)
        self.assertTrue(all(signed_area(poly) > 0 for poly in uv))
        self.assertAlmostEqual(sum(map(signed_area, uv)), stats["occupancy"])

    def test_diagonal_bars_fit_without_wasting_the_bounding_square(self):
        vertices = [(0, 0, 0), (1, 1, 0), (.98, 1.02, 0), (-.02, .02, 0)]
        uv, stats = unwrap(vertices, [(0, 1, 2, 3)], [1], 512, 2)
        self.assertGreater(signed_area(uv[0]), .018)
        self.assertLess(stats["packed"], .03)

    def test_subpixel_cap_uses_at_least_one_pixel_within_its_gutter(self):
        vertices = [(0, 0, 0), (32, 0, 0), (32, 32, 0), (0, 32, 0),
                    (0, 0, 1), (.0001, 0, 1), (.0001, .0001, 1), (0, .0001, 1)]
        uv, stats = unwrap(vertices, [(0, 1, 2, 3), (4, 5, 6, 7)], [1, 1], 256, 2)
        self.assertAlmostEqual(signed_area(uv[1]) * 256**2, 1)
        self.assertAlmostEqual(stats["occupancy"], sum(map(signed_area, uv)))

    def test_drum_joints_straddle_texel_boundaries_after_packing(self):
        from studio.alexandria.config import D
        from studio.alexandria.kit.orders_geo import drum_joints
        from studio.bake.atlas import _charts
        from studio.bake.geometry import clean
        from studio.bake.test_geometry import ionic

        order = ionic(1)
        data = (order.v, order.f, [None] * sum(map(len, order.f)), [1] * len(order.f), order.m, ["marble"])
        vertices, faces, _, weights, *_ = clean(data)
        c = D.hall.column
        joints = drum_joints(c.base_height, c.height - c.capital_height, c.drums)
        [(width, _, belt)] = [chart for chart in _charts(vertices, faces, weights) if chart[1] > 18]
        for size in (256, 896):
            uv, stats = unwrap(vertices, faces, weights, size, 2, snap=True)
            rows = {}
            for i in belt:
                self.assertGreater(signed_area(uv[i]), 0.)
                for v, (u, _) in zip(faces[i], uv[i]):
                    z = vertices[v][2]
                    self.assertEqual(rows.setdefault(z, u * size), u * size)
            self.assertAlmostEqual(rows[min(rows)] - rows[max(rows)], width * stats["density"], delta=.04)
            self.assertGreater(rows[min(rows)] - rows[joints[0]], stats["density"])
            for joint in joints:
                centre = rows[joint]
                self.assertAlmostEqual(centre, round(centre), delta=.016)
                self.assertTrue(centre < rows[joint - .00175] < round(centre) + .5)
                self.assertTrue(centre > rows[joint + .00175] > round(centre) - .5)

    def test_short_column_profiles_gain_samples_only_along_the_generator(self):
        from studio.bake.atlas import _belt_chart
        poly = {0: [(0., 0.), (.1, 0.), (.1, .024), (0., .024)]}
        width, height, strips = _belt_chart(8., .024, poly, 168)
        self.assertAlmostEqual(width, .060)
        self.assertAlmostEqual(height, 8.)
        self.assertAlmostEqual(signed_area(strips[0]), .006)
        self.assertAlmostEqual(_belt_chart(.7, .024, poly, 28)[0], .024)

    def test_meshopt_grid_preserves_seam_and_thin_joints(self):
        vertices, faces = drum()
        args = (vertices, faces, [1] * len(faces), 1792, 2)
        raw, _ = unwrap(*args)
        snapped, stats = unwrap(*args, snap=True)
        self.assertNotEqual(raw, snapped)
        self.assertEqual(stats["charts"], 3)
        self.assertTrue(all(signed_area(poly) > 0 for poly in snapped))
        for first, second in zip(raw, snapped):
            self.assertLessEqual(max(abs(a-b) for p, q in zip(first, second)
                                     for a, b in zip(p, q)) * 1792, 1 / 64)
        self.assertEqual(len({pt for poly in raw for pt in poly}),
                         len({pt for poly in snapped for pt in poly}))
        from studio.bake.atlas import _snap_chart
        # Both quads share an edge. The short side of one is below a grid
        # step, so the whole island must retain the original coordinates.
        shared = .2000001
        polys = [[(0., 0.), (shared, 0.), (shared, 1.), (0., 1.)],
                 [(shared, 0.), (.2000002, 0.), (.2000002, 1.), (shared, 1.)]]
        _snap_chart(polys, [0, 1], 65536)
        self.assertEqual(polys[0][1], (shared, 0.))
        self.assertEqual(polys[1][0], (shared, 0.))
        self.assertGreater(signed_area(polys[1]), 0)
