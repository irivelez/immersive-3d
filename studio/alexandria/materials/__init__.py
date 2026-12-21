"""Material library. Every module asks for a material by name:

    from alexandria import materials
    mesh.materials.append(materials.get("marble_white"))

Behind `get`, each name is a Principled BSDF fed by a CC0 scan where we have one (colour,
roughness and height, box-projected in object space at real-world scale, moved per object
by Object Info > Random, with a large-scale breakup so no tiling shows on a 162 m wall)
and by procedural grain where we do not. On top: masonry joints in world space (ashlar
courses and paving slabs from D.kit, column drums), block-to-block tone, grime in recesses
(Ambient Occlusion) and along the floor, dust on upward faces, foot polish down the nave,
patina on bronze and a bevel so hard edges catch the light. See library.py.

No UV maps are needed. Scans come from studio/scripts/fetch_assets.py (manifest in
studio/assets/manifest.json). If a scan or a node is missing the material still builds,
procedural or flat, and prints one warning line: a material never fails the build.

New names are added to PALETTE first so every module can rely on them.
"""
import bpy

from .scans import set_texture_k, texture_k  # noqa: F401  (board scripts set the texture size)

# name: (fallback base colour in linear RGB, roughness, metallic). The full recipes, with
# the albedo targets the director set, are in library.RECIPES; these colours are used only
# if a recipe cannot be built, and match the targets.
PALETTE = {
    # stone
    "marble_white":     ((0.585, 0.55, 0.50), 0.32, 0.0),  # columns, entablatures, door frames
    "limestone_ashlar": ((0.40, 0.33, 0.24), 0.78, 0.0),   # coursed walls
    "limestone_rough":  ((0.37, 0.30, 0.215), 0.86, 0.0),  # podium, quay, exterior masses
    "granite_red":      ((0.30, 0.16, 0.13), 0.38, 0.0),   # Aswan granite: thresholds, plinths
    "granite_grey":     ((0.10, 0.10, 0.105), 0.40, 0.0),
    "basalt_black":     ((0.065, 0.065, 0.068), 0.42, 0.0),
    "alabaster":        ((0.50, 0.44, 0.34), 0.30, 0.0),   # Egyptian calcite: dados, shrine
    "paving_marble":    ((0.265, 0.24, 0.21), 0.40, 0.0),  # hall floor: honed warm grey slabs
    "paving_limestone": ((0.36, 0.30, 0.22), 0.80, 0.0),   # forecourt, walk, quay
    # plaster
    "stucco_white":     ((0.58, 0.55, 0.49), 0.80, 0.0),
    "stucco_red":       ((0.40, 0.065, 0.042), 0.70, 0.0),
    "stucco_ochre":     ((0.50, 0.32, 0.10), 0.72, 0.0),
    "stucco_blue":      ((0.06, 0.16, 0.32), 0.72, 0.0),
    # wood
    "cedar":            ((0.17, 0.085, 0.045), 0.66, 0.0),  # ceilings, great beams
    "wood_oak":         ((0.29, 0.17, 0.09), 0.55, 0.0),   # tables, stools, chests
    "wood_dark":        ((0.11, 0.06, 0.035), 0.50, 0.0),  # ladders, cupboard frames
    # metal
    "bronze":           ((0.50, 0.33, 0.19), 0.40, 1.0),   # doors, grilles, lamp stands
    "bronze_patina":    ((0.13, 0.24, 0.18), 0.70, 0.3),
    "gold_leaf":        ((0.95, 0.68, 0.30), 0.28, 1.0),
    "iron":             ((0.10, 0.10, 0.10), 0.55, 1.0),
    # organic
    "papyrus":          ((0.40, 0.255, 0.112), 0.80, 0.0),
    "papyrus_aged":     ((0.28, 0.172, 0.074), 0.86, 0.0),
    "parchment":        ((0.55, 0.45, 0.32), 0.70, 0.0),   # title tags (sillyboi)
    "ink":              ((0.022, 0.02, 0.018), 0.45, 0.0), # carbon ink on papyrus: black, a faint sheen
    "leather_red":      ((0.25, 0.06, 0.04), 0.55, 0.0),
    "linen":            ((0.55, 0.50, 0.42), 0.90, 0.0),
    "wool_blue":        ((0.07, 0.12, 0.26), 0.95, 0.0),
    "wool_red":         ((0.33, 0.065, 0.045), 0.95, 0.0),
    "wool_ochre":       ((0.50, 0.33, 0.10), 0.95, 0.0),
    "rope":             ((0.40, 0.32, 0.20), 0.90, 0.0),
    "skin":             ((0.45, 0.28, 0.19), 0.50, 0.0),
    "hair":             ((0.03, 0.02, 0.015), 0.45, 0.0),
    "foliage":          ((0.05, 0.10, 0.03), 0.55, 0.0),
    # ground and sea
    "terracotta":       ((0.45, 0.20, 0.11), 0.75, 0.0),   # roof tiles, jars
    "earth":            ((0.25, 0.19, 0.12), 0.95, 0.0),
    "sand":             ((0.55, 0.46, 0.33), 0.95, 0.0),
    "sea_water":        ((0.02, 0.07, 0.09), 0.025, 0.0),
    # light
    "flame":            ((1.00, 0.45, 0.10), 0.50, 0.0),   # blackbody emission
    "clay":             ((0.60, 0.60, 0.60), 0.60, 0.0),   # the --clay override: keep it plain
}

_warned = set()


def names():
    return sorted(PALETTE)


def warn(message):
    if message not in _warned:
        _warned.add(message)
        print(f"[materials] warning: {message}")


def get(name):
    """Return the shared material called `name`, creating it on first use."""
    key = "AX_" + name
    material = bpy.data.materials.get(key)
    if material is not None:
        return material
    if name not in PALETTE:
        warn(f"unknown material {name!r}: add it to alexandria/materials; using clay")
        colour, roughness, metallic = PALETTE["clay"]
    else:
        colour, roughness, metallic = PALETTE[name]
    material = bpy.data.materials.new(key)
    import os
    from . import library
    for scans_allowed in (True, False):        # never fail a build over a material:
        try:                                   # full recipe, then procedural, then flat
            library.build(material, name, colour, roughness, metallic, scans_allowed=scans_allowed)
            return material
        except Exception as error:
            if os.environ.get("AX_MATERIALS_STRICT"):
                raise
            warn(f"{name}: {type(error).__name__}: {error}; "
                 + ("trying the procedural version" if scans_allowed else "flat colour instead"))
    _flat(material, name, colour, roughness, metallic)
    return material


def _flat(material, name, colour, roughness, metallic):
    try:
        material.use_nodes = True
    except Exception:
        pass
    tree = material.node_tree
    tree.nodes.clear()
    output = tree.nodes.new("ShaderNodeOutputMaterial")
    bsdf = tree.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Base Color"].default_value = (*colour, 1.0)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    if name == "flame":
        bsdf.inputs["Emission Color"].default_value = (*colour, 1.0)
        bsdf.inputs["Emission Strength"].default_value = 40.0
    tree.links.new(bsdf.outputs["BSDF"], output.inputs["Surface"])
