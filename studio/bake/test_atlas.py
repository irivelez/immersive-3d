"""Run from the checkout root with python3 -m unittest studio.bake.test_atlas."""
import math
import unittest

from studio.bake.atlas import unwrap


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
