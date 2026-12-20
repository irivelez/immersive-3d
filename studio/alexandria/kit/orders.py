"""The classical orders: columns and entablatures.

This is the one interface other modules build on, so its two signatures are fixed:

    column_mesh(spec, style, detail)            -> bpy.types.Mesh
    entablature_mesh(length, spec, width, style, detail) -> bpy.types.Mesh

Both return a cached mesh with its materials assigned. Callers place it with
lib.add(...), so every column in the scene is an instance of one mesh.

The bodies below are blockout stubs (a lathe and three boxes). The orders session
replaces them with the real thing: fluted drums with joints, Attic-Ionic bases,
volute capitals, mouldings, dentils. Keep the signatures and the placement rules.
"""
import math

import bpy

from .. import lib, materials


def column_mesh(spec, style="ionic", detail=0):
    """A column standing on z = 0 with its axis on the origin, `spec.height` tall.

    `spec` is a block of dimensions.json such as D.hall.column or D.walk.column
    (height, lower_diameter, upper_diameter, flutes, drums, base_height, capital_height).
    `style` is "ionic" or "doric". A Doric column has no base.
    """
    key = f"AX_column_{style}_{spec.height:.2f}_{spec.lower_diameter:.2f}_d{detail}"
    mesh = bpy.data.meshes.get(key)
    if mesh is not None:
        return mesh
    height = spec.height
    r0, r1 = spec.lower_diameter / 2, spec.upper_diameter / 2
    base = spec.get("base_height", 0.0) if style == "ionic" else 0.0
    cap = spec.capital_height
    profile = []
    if base:
        profile += [(r0 * 1.38, 0.0), (r0 * 1.38, base * 0.30), (r0 * 1.18, base * 0.45),
                    (r0 * 1.28, base * 0.75), (r0 * 1.06, base)]
    z0, z1 = base, height - cap
    steps = 12
    for i in range(steps + 1):
        t = i / steps
        radius = r0 + (r1 - r0) * t + 0.012 * r0 * math.sin(math.pi * t)  # a little entasis
        profile.append((radius, z0 + (z1 - z0) * t))
    if style == "ionic":
        profile += [(r1 * 1.22, z1 + cap * 0.35), (r1 * 1.42, z1 + cap * 0.70), (r1 * 1.42, height)]
    else:
        profile += [(r1 * 1.42, z1 + cap * 0.55), (r1 * 1.50, z1 + cap * 0.56), (r1 * 1.50, height)]
    return lib.lathe(key, profile, segments=24 if detail == 0 else 64,
                     material=materials.get("marble_white"))


def entablature_mesh(length, spec, width, style="ionic", detail=0):
    """An entablature run along +Y from y = 0 to `length`, centred on x = 0, rising from z = 0.

    `spec` gives the heights of architrave, frieze and cornice. `width` is the depth of
    the architrave across the run. Place it at z = column height. To run it along X,
    rotate the object by -90 degrees about Z.
    """
    key = f"AX_entablature_{style}_{length:.2f}_{width:.2f}_{spec.architrave:.2f}_d{detail}"
    mesh = bpy.data.meshes.get(key)
    if mesh is not None:
        return mesh
    a, f, c = spec.architrave, spec.frieze, spec.cornice
    half = width / 2
    boxes = lib.Boxes()
    boxes.add(-half, half, 0, length, 0, a)
    boxes.add(-half + 0.04, half - 0.04, 0, length, a, a + f)
    boxes.add(-half - 0.45, half + 0.45, 0, length, a + f, a + f + c)
    return boxes.mesh(key, materials.get("marble_white"))
