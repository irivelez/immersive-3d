"""Run with python3 -m unittest studio.bake.test_partition."""
from array import array
from math import hypot
import unittest

from studio.bake.atlas import unwrap
from studio.bake.partition import split


def fixture(points, faces):
    return (points, faces, [(0, 0, 1)] * sum(map(len, faces)), [1] * len(faces),
            [1] * len(faces), ["unused", "floor"])


def area(page):
    # Signed XY area also catches winding reversals and duplicate polygons.
    points, faces = page[:2]
    return sum(points[face[i-1]][0] * points[j][1] - points[j][0] * points[face[i-1]][1]
               for face in faces for i, j in enumerate(face)) / 2


class PartitionTest(unittest.TestCase):
    def test_whole_object_stays_on_its_designated_page(self):
        mesh = fixture([(0, 1, 0), (1, 1, 0), (1, 5, 0), (0, 5, 0),
                        (0, 4, 1), (1, 4, 1), (1, 5, 1)], [(0, 1, 2, 3), (4, 5, 6)])
        front, back = split((*mesh, ["desk", "paper"]), [3], subdivisions=[2, 4],
                            anchors={0: 1.5, 1: 1.5})
        self.assertIsNone(back)
        self.assertEqual(front[0], mesh[0])
        self.assertEqual(front[1], mesh[1])
        self.assertEqual(front[6], ["desk", "paper"])
        with self.assertRaises(ValueError):
            list(split(mesh, [3], anchors={2: 1.5}))

    def test_long_floor_no_cut_caps_or_empty_draw_calls(self):
        mesh = fixture([(0, 0, 0), (2, 0, 0), (2, 162, 0), (0, 162, 0)], [(0, 1, 2, 3)])
        before, first, bay, last, after = split(mesh, [0, 2.7, 8.1, 162])
        self.assertIsNone(before)
        self.assertIsNone(after)
        for part, length in zip((first, bay, last), (2.7, 5.4, 153.9)):
            self.assertAlmostEqual(area(part), 2 * length)
            self.assertEqual(list(map(len, part[1])), [4])
            self.assertEqual(part[4:], ([0], ["floor"]))
        self.assertEqual(mesh[4], [1])

    def test_shared_intersection_has_two_independent_corner_normals(self):
        mesh = fixture([(0, 0, 0), (1, 0, 0), (1, 4, 0), (0, 4, 0)], [(0, 1, 2), (0, 2, 3)])
        mesh[2][:3] = [(1, 0, 0), (1, 0, 0), (0, 1, 0)]
        mesh[3][1] = .5
        mesh[4][1] = 0
        pages = list(split(mesh, [1, 3]))
        self.assertAlmostEqual(sum(map(area, pages)), area(mesh))
        for page in pages:
            points, faces, normals, weights, indices, slots = page
            self.assertEqual([slots[i] for i in indices], ["floor", "unused"])
            self.assertEqual(weights, [1, .5])
            self.assertEqual(len(set(faces[0]) & set(faces[1])), 2)
            self.assertEqual(len(normals), sum(map(len, faces)))
            unwrap(points, faces, weights, 128, 2)
        for y, pair in ((1, pages[:2]), (3, pages[1:])):
            expected = [(4-y)/hypot(4-y, y), y/hypot(4-y, y), 0]
            for points, faces, normals, *_ in pair:
                key = (y / 4, y, 0)
                self.assertEqual(points.count(key), 1)
                index = points.index(key)
                a = normals[faces[0].index(index)]
                b = normals[len(faces[0]) + faces[1].index(index)]
                for actual, target in zip(a, expected):
                    self.assertAlmostEqual(actual, target)
                self.assertEqual(b, (0, 0, 1))

    def test_plane_faces_go_to_positive_side_even_at_blender_precision(self):
        y = array('f', [2.7])[0]
        mesh = fixture([(0, 0, 0), (0, y, 0), (1, y, 0), (1, y, 1)], [(0, 2, 1), (1, 2, 3)])
        left, right = split(mesh, [2.7])
        self.assertEqual([len(left[1]), len(right[1])], [1, 1])
        self.assertEqual(max(p[1] for p in left[0]), 2.7)
        self.assertEqual({p[1] for p in right[0]}, {2.7})

    def test_coincident_instances_are_not_welded(self):
        mesh = fixture([(0, 0, 0), (1, 0, 0), (0, 1, 0)] * 2, [(0, 1, 2), (3, 4, 5)])
        for points, (a, b), *_ in split(mesh, [.5]):
            self.assertTrue(set(a).isdisjoint(b))
            self.assertEqual([points[i] for i in a], [points[i] for i in b])

    def test_concave_face_can_leave_two_disconnected_islands(self):
        shape = [(0, 0), (3, 0), (3, 3), (2, 3), (2, 1), (1, 1), (1, 3), (0, 3)]
        for face in (tuple(range(8)), tuple(reversed(range(8)))):
            mesh = fixture([(x, y, 0) for x, y in shape], [face])
            left, right = split(mesh, [2])
            self.assertAlmostEqual(area(left) + area(right), area(mesh))
            self.assertAlmostEqual(abs(area(right)), 2)
            for polygon in right[1]:
                xs = [right[0][i][0] for i in polygon]
                self.assertTrue(max(xs) <= 1 or min(xs) >= 2)

    def test_reject_invalid_cuts_and_loop_counts(self):
        mesh = fixture([(0, 0, 0), (0, 1, 0), (0, 0, 1)], [(0, 1, 2)])
        for cuts in ([1, 0], [0, 0], [float("nan")], [8, 8.00000001]):
            with self.assertRaises(ValueError):
                list(split(mesh, cuts))
        mesh[2].pop()
        with self.assertRaisesRegex(ValueError, "corner"):
            list(split(mesh, []))

    def test_internal_cedar_cuts_share_topology_normals_and_material_tags(self):
        mesh = fixture([(0, 0, 0), (1, 0, 0), (1, 162, 0), (0, 162, 0)], [(0, 1, 2, 3)])
        tag = (.371, 15)
        pages = list(split((*mesh, [tag]), [81], subdivisions=range(0, 163, 9)))
        self.assertEqual(len(pages), 2)
        for page in pages:
            points, faces, loops, weights, _, slots, tags = page
            self.assertEqual(slots, ["floor"])
            self.assertEqual(tags, [tag] * 9)
            self.assertEqual(len(points), 20)
            self.assertEqual(loops, [(0, 0, 1)] * 36)
            self.assertAlmostEqual(area(page), 81)
            self.assertEqual(unwrap(points, faces, weights, 256, 2)[1]["charts"], 1)
            for f in faces:
                self.assertEqual(max(points[i][1] for i in f) - min(points[i][1] for i in f), 9)
        with self.assertRaisesRegex(ValueError, "attribute"):
            list(split((*mesh, []), []))

    def test_transformed_vertices_close_to_plane_make_no_sliver(self):
        mesh = fixture([(0, 0, 0), (1, 0, 0), (1, 78.30001, 0), (0, 78.29999, 0)], [(0, 1, 2, 3)])
        front, rear = split(mesh, [78.3])
        self.assertIsNone(rear)
        self.assertEqual(len(front[1]), 1)
        self.assertAlmostEqual(area(front), 78.3)
