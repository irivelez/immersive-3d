"""Material library. Every module asks for a material by name:

    from alexandria import materials
    mesh.materials.append(materials.get("marble_white"))

This is the stub: flat colours, so the whole scene builds from day one. The materials
session replaces `get` with scanned PBR sets and procedural wear. The names stay, and
new names are added here first so every module can rely on them.

Rules for the real library:
  * no UV maps assumed: project by object or world coordinates (box projection),
    and vary by Object Info > Random so instances do not repeat;
  * real-world scale: one texture unit means one metre;
  * a material must look right in Cycles on a GPU and stay cheap enough for a 24 GB card.
"""
import bpy

# name: (base colour in linear RGB, roughness, metallic)
PALETTE = {
    # stone
    "marble_white":     ((0.78, 0.76, 0.71), 0.35, 0.0),   # columns, entablatures, door frames
    "limestone_ashlar": ((0.66, 0.59, 0.47), 0.75, 0.0),   # coursed walls
    "limestone_rough":  ((0.60, 0.53, 0.42), 0.90, 0.0),   # podium, quay, exterior masses
    "granite_red":      ((0.42, 0.22, 0.18), 0.30, 0.0),   # Aswan granite: thresholds, plinths
    "granite_grey":     ((0.30, 0.30, 0.31), 0.35, 0.0),
    "basalt_black":     ((0.05, 0.05, 0.055), 0.40, 0.0),
    "alabaster":        ((0.80, 0.70, 0.52), 0.25, 0.0),   # Egyptian calcite: dados, shrine
    "paving_marble":    ((0.70, 0.68, 0.63), 0.22, 0.0),   # hall floor, large polished slabs
    "paving_limestone": ((0.62, 0.56, 0.46), 0.70, 0.0),   # forecourt, walk, quay
    # plaster
    "stucco_white":     ((0.80, 0.78, 0.72), 0.60, 0.0),
    "stucco_red":       ((0.45, 0.10, 0.07), 0.55, 0.0),
    "stucco_ochre":     ((0.62, 0.42, 0.14), 0.55, 0.0),
    "stucco_blue":      ((0.10, 0.22, 0.42), 0.55, 0.0),
    # wood
    "cedar":            ((0.30, 0.15, 0.07), 0.55, 0.0),   # ceilings, great beams
    "wood_oak":         ((0.36, 0.23, 0.12), 0.50, 0.0),   # tables, stools, chests
    "wood_dark":        ((0.12, 0.07, 0.04), 0.45, 0.0),   # ladders, cupboard frames
    # metal
    "bronze":           ((0.36, 0.22, 0.10), 0.35, 1.0),   # doors, grilles, lamp stands
    "bronze_patina":    ((0.16, 0.24, 0.19), 0.65, 0.6),
    "gold_leaf":        ((0.90, 0.62, 0.20), 0.25, 1.0),
    "iron":             ((0.10, 0.10, 0.10), 0.50, 1.0),
    # organic
    "papyrus":          ((0.66, 0.54, 0.33), 0.80, 0.0),
    "papyrus_aged":     ((0.48, 0.36, 0.20), 0.85, 0.0),
    "parchment":        ((0.78, 0.70, 0.54), 0.70, 0.0),   # title tags (sillyboi)
    "leather_red":      ((0.30, 0.06, 0.04), 0.55, 0.0),
    "linen":            ((0.78, 0.74, 0.64), 0.90, 0.0),
    "wool_blue":        ((0.08, 0.14, 0.30), 0.95, 0.0),
    "wool_red":         ((0.36, 0.07, 0.05), 0.95, 0.0),
    "wool_ochre":       ((0.55, 0.36, 0.10), 0.95, 0.0),
    "rope":             ((0.45, 0.36, 0.22), 0.90, 0.0),
    "skin":             ((0.50, 0.30, 0.20), 0.55, 0.0),
    "hair":             ((0.03, 0.02, 0.015), 0.50, 0.0),
    "foliage":          ((0.06, 0.14, 0.03), 0.60, 0.0),
    # ground and sea
    "terracotta":       ((0.50, 0.22, 0.12), 0.75, 0.0),   # roof tiles, jars
    "earth":            ((0.30, 0.22, 0.14), 0.95, 0.0),
    "sand":             ((0.62, 0.52, 0.36), 0.95, 0.0),
    "sea_water":        ((0.02, 0.07, 0.09), 0.05, 0.0),
    # light
    "flame":            ((1.00, 0.45, 0.10), 0.50, 0.0),   # emissive in the real library
    "clay":             ((0.60, 0.60, 0.60), 0.60, 0.0),
}


def names():
    return sorted(PALETTE)


def get(name):
    """Return the shared material called `name`, creating it on first use."""
    key = "AX_" + name
    material = bpy.data.materials.get(key)
    if material is not None:
        return material
    if name not in PALETTE:
        raise KeyError(f"unknown material {name!r}; add it to alexandria/materials first")
    colour, roughness, metallic = PALETTE[name]
    material = bpy.data.materials.new(key)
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
    return material
