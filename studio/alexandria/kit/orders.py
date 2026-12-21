"""The classical orders: columns and entablatures.

This is the one interface other modules build on, so its two signatures are fixed:

    column_mesh(spec, style, detail)            -> bpy.types.Mesh
    entablature_mesh(length, spec, width, style, detail) -> bpy.types.Mesh

Both return a cached mesh with its materials assigned. Callers place it with
lib.add(...), so every column in the scene is an instance of one mesh.

Orientation: an Ionic capital spreads its volutes along local X and shows their faces to
+Y and -Y. A row of columns along X (a porch front) needs no rotation; a row along Y (the
nave) is rotated by 90 degrees about Z. Turning an instance by 180 degrees keeps the
capital right and varies the joints; a quarter turn of a Doric column (20 flutes) is
5 whole flutes.

The geometry itself is plain Python in `orders_geo.py`, so it can be checked without
Blender. Triangles per column mesh (Ionic / Doric): see the pull request.
"""
import math

import bpy

from .. import lib, materials
from ..config import D
from . import orders_geo as geo

VERSION = "v2"


def _mesh(name, g, mats, smooth_angle=34.0):
    """Turn a Geo into a mesh: smooth shading with sharp edges above `smooth_angle`."""
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(g.v, [], g.f)
    for mat in mats:
        mesh.materials.append(mat)
    if any(g.m):
        mesh.polygons.foreach_set("material_index", g.m)
    try:
        mesh.shade_smooth()
    except Exception:
        mesh.polygons.foreach_set("use_smooth", [True] * len(mesh.polygons))
    if smooth_angle is not None:
        try:
            mesh.set_sharp_from_angle(angle=math.radians(smooth_angle))
        except Exception as error:  # older API: leave it smooth
            print(f"[orders] sharp edges not set on {name}: {error}")
    else:
        try:
            mesh.shade_flat()
        except Exception:
            mesh.polygons.foreach_set("use_smooth", [False] * len(mesh.polygons))
    mesh.update()
    return mesh


def column_mesh(spec, style="ionic", detail=0):
    """A column standing on z = 0 with its axis on the origin, `spec.height` tall.

    `spec` is a block of dimensions.json such as D.hall.column or D.walk.column
    (height, lower_diameter, upper_diameter, flutes, drums, base_height, capital_height).
    `style` is "ionic" or "doric". A Doric column has no base.
    """
    key = f"AX_column_{style}_{spec.height:.2f}_{spec.lower_diameter:.2f}_d{detail}_{VERSION}"
    mesh = bpy.data.meshes.get(key)
    if mesh is not None:
        return mesh
    if style == "ionic":
        g = geo.ionic_column(spec.height, spec.lower_diameter, spec.upper_diameter,
                             int(spec.get("flutes", 24)), int(spec.get("drums", 13)),
                             spec.get("base_height", 1.05), spec.capital_height,
                             spec.get("plinth_side", spec.lower_diameter * 1.375), detail)
    else:
        g = geo.doric_column(spec.height, spec.lower_diameter, spec.upper_diameter,
                             int(spec.get("flutes", 20)), int(spec.get("drums", 9)),
                             spec.capital_height, detail)
    mesh = _mesh(key, g, [materials.get("marble_white")])
    print(f"[orders] {key}: {g.triangles()} triangles")
    return mesh


def entablature_mesh(length, spec, width, style="ionic", detail=0):
    """An entablature run along +Y from y = 0 to `length`, centred on x = 0, rising from z = 0.

    `spec` gives the heights of architrave, frieze and cornice. `width` is the depth of
    the architrave across the run. Place it at z = column height. To run it along X,
    rotate the object by -90 degrees about Z. A Doric run puts a triglyph over every
    column and one between (two per bay of `spec.bay`, or D.walk.bay), the first at y = 0.
    """
    key = f"AX_entablature_{style}_{length:.2f}_{width:.2f}_{spec.architrave:.2f}_d{detail}_{VERSION}"
    mesh = bpy.data.meshes.get(key)
    if mesh is not None:
        return mesh
    if style == "doric":
        bay = spec.get("bay", D.walk.bay)
        g = geo.doric_entablature(length, spec.architrave, spec.frieze, spec.cornice, width, bay, detail)
    else:
        g = geo.ionic_entablature(length, spec.architrave, spec.frieze, spec.cornice, width, detail)
    mesh = _mesh(key, g, [materials.get("marble_white")], smooth_angle=30.0)
    print(f"[orders] {key}: {g.triangles()} triangles")
    return mesh
