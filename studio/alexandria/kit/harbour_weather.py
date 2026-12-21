"""What the sea and the fire do to the harbour's surfaces: foam, the wet band, soot.

Owner: the harbour session.

Seen from a ship's deck a few metres above the water, flat foam a few hundred metres off is
foreshortened to nothing. The foam that reads is the foam that stands up: white water
climbing a rock or a quay face as each wave breaks on it, with the dark wet band above, and
the bow wave a ship pushes up as it moves. `shore(name)` is a variant of a library material
with that band, set by height above the still sea; `foam()` is the material of bow waves,
wakes and oar splashes; `soot(material, z0, z1)` darkens a stone above z0, as smoke from the
Pharos fire would.

Observation and physics, not evidence: in a swell of 0.2 to 0.4 m the splash on a rock
reaches about a metre above still water and the wet band twice that; a bow wave stands about
V^2 / 2g high (0.3 m at 4 knots).
"""
import bpy

from .. import materials
from ..config import D
from ..materials.nodes import G


class _Into(G):
    """The materials team's graph helper, adding to an existing node tree instead of clearing it."""

    def __init__(self, material):
        self.tree = material.node_tree
        self.nodes = self.tree.nodes
        self.links = self.tree.links
        self.count = 60
        self._cache = {}


def _surface(material):
    """The output node of a material and the shader socket feeding its surface."""
    for node in material.node_tree.nodes:
        if node.bl_idname == "ShaderNodeOutputMaterial" and node.inputs["Surface"].is_linked:
            if getattr(node, "is_active_output", True):
                return node, node.inputs["Surface"].links[0].from_socket
    return None, None


def _bsdf(g, colour, rough):
    bsdf = g.node("ShaderNodeBsdfPrincipled")
    g.set(bsdf, "Base Color", colour)
    g.set(bsdf, "Roughness", rough)
    return bsdf.outputs[0]


def _mix(g, a, b, fac):
    mix = g.node("ShaderNodeMixShader")
    g.put(mix.inputs[0], fac)
    g.links.new(a, mix.inputs[1])
    g.links.new(b, mix.inputs[2])
    return mix.outputs[0]


def foam():
    """White water: lace-like, broken into streaks and holes, a little translucent at its edges."""
    material = bpy.data.materials.get("hb_foam")
    if material is not None:
        return material
    material = bpy.data.materials.new("hb_foam")
    g = G(material)
    w = g.world()
    lace = g.noise(g.vmul(w, (1.4, 1.4, 3.0)), 1.0, detail=4.0, rough=0.6, distortion=0.5)
    fine = g.noise(w, 6.0, detail=2.0)
    alpha = g.smooth(0.42, 0.6, g.madd(fine, 0.3, g.mul(lace, 0.85)))
    bsdf = g.node("ShaderNodeBsdfPrincipled")
    g.set(bsdf, "Base Color", (0.80, 0.82, 0.82))
    g.set(bsdf, "Roughness", 0.45)
    g.set(bsdf, "Alpha", alpha)
    g.output(bsdf.outputs[0])
    return material


def shore(name, splash=1.0):
    """The library material `name` with the waterline on it: foam to about 0.6 x `splash` m
    above still water, ragged and patchy, and the stone dark and glossy with wet to about
    2 x `splash` m."""
    key = f"hb_{name}_shore"
    material = bpy.data.materials.get(key)
    if material is not None:
        return material
    base = materials.get(name)
    out, surface = _surface(base)
    if out is None:
        return base
    material = base.copy()
    material.name = key
    out, surface = _surface(material)
    g = _Into(material)
    w = g.world()
    h = g.sub(g.split(w)[2], D.site.sea_level)                      # height above still water
    ragged = g.noise(g.vmul(w, (0.45, 0.45, 0.2)), 1.0, detail=3.0)  # the splash line wanders
    hr = g.madd(ragged, -1.6 * splash, g.add(h, 0.8 * splash))       # h - 1.6 splash (ragged - 0.5)
    wet = g.smooth(2.1 * splash, 0.9 * splash, hr)
    lace = g.smooth(0.4, 0.62, g.noise(g.vmul(w, (2.2, 2.2, 4.5)), 1.0, detail=3.0, distortion=0.4))
    band = g.mul(g.smooth(0.7 * splash, 0.25 * splash, hr), g.smooth(-0.8, -0.35, h))
    # waves break in sets, so along a shore the white water comes in patches tens of metres
    # long with quieter stretches between, not as one unbroken line
    sets = g.smooth(0.38, 0.6, g.noise(g.vmul(w, (0.022, 0.022, 0.0)), 1.0, detail=2.0))
    froth = g.mul(g.mul(band, g.madd(lace, 0.7, 0.3)), g.madd(sets, 0.8, 0.2))
    shaded = _mix(g, surface, _bsdf(g, (0.05, 0.045, 0.04), 0.16), g.mul(wet, 0.5))
    shaded = _mix(g, shaded, _bsdf(g, (0.78, 0.80, 0.80), 0.5), froth)
    g.links.new(shaded, out.inputs["Surface"])
    return material


def soot(material, z0, z1, strength=0.55):
    """Darken `material` in place with soot rising from z0 (none) to z1 (full), in drifts."""
    out, surface = _surface(material)
    if out is None or material.get("hb_soot"):
        return material
    g = _Into(material)
    w = g.world()
    z = g.split(w)[2]
    drift = g.noise(g.vmul(w, (0.35, 0.35, 0.12)), 1.0, detail=3.0, distortion=0.6)
    amount = g.mul(g.smooth(z0, z1, z), g.madd(drift, 0.9, 0.1))
    shaded = _mix(g, surface, _bsdf(g, (0.035, 0.03, 0.028), 0.9), g.mul(amount, strength))
    g.links.new(shaded, out.inputs["Surface"])
    material["hb_soot"] = True
    return material
