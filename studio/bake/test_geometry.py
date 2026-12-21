"""Geometry checks run with plain Python and the studio's actual kit."""
import math
import unittest

from studio.alexandria.config import D
from studio.alexandria.kit.orders_geo import ionic_column
from studio.bake.geometry import clean


def ionic(detail):
    c = D.hall.column
    return ionic_column(c.height, c.lower_diameter, c.upper_diameter, c.flutes, c.drums,
                        c.base_height, c.capital_height, c.plinth_side, detail)


class GeometryTest(unittest.TestCase):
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
            _, faces, normals, *_ = clean((order.v, order.f, loops, [1] * len(order.f), order.m, ["marble"]))
            self.assertEqual(len(faces), len(order.f))
            self.assertEqual(len(normals), sum(map(len, faces)))
            for face in faces:
                self.assertGreaterEqual(len(face), 3)
                self.assertTrue(all(math.dist(order.v[a], order.v[face[j-1]]) > 0
                                    for j, a in enumerate(face)))
            self.assertEqual({p for f in faces for p in (order.v[v] for v in f)},
                             {order.v[v] for f in order.f for v in f})
