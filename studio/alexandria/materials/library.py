"""How each material is built. One layered recipe serves stone, wood, plaster and cloth:

    scan (or procedural grain) -> normalised to the albedo target -> per object, per block
    and large-scale variation -> joints -> grime in recesses (AO), near the floor, dust on
    upward faces, foot polish -> bevelled edges and bump -> Principled BSDF

Metals, papyrus, water and flame have their own recipes below. Targets are linear base
colours chosen to the director's albedo bands (luminance before variation):
white marble 0.50-0.60, limestone 0.28-0.38, honed paving 0.20-0.28, alabaster 0.40-0.50,
cedar 0.08-0.14, dark wood 0.05-0.10, papyrus 0.30-0.42, linen 0.45-0.55, grey granite and
basalt 0.06-0.12. Nothing in the hall above 0.65.
"""
import os
from statistics import NormalDist

from ..config import D
from . import scans
from .nodes import G

ASHLAR = D.kit.ashlar
PAVING = D.kit.paving
COLUMN = D.hall.column
DRUM = (COLUMN.height - COLUMN.base_height - COLUMN.capital_height) / COLUMN.drums

# name: recipe parameters on top of DEFAULTS. Invented values are tuned by eye on the
# material board under the hall sun; the albedo bands come from the director.
DEFAULTS = dict(
    target=(0.5, 0.5, 0.5), rough=0.6, rough_var=0.08, metallic=0.0,
    asset=None, tile=None, chroma=0.6, contrast=1.0, rough_contrast=0.6, relief=0.002,
    grain=3.0, grain_amp=0.18, breakup=False, objvar=0.04, macro=0.06,
    joints=None, bevel=None, grime=0.3, grime_dist=0.12, floor_grime=0.0, dust=0.0,
    dust_where="up", polish=0.0, sss=0.0, sss_radius=(1.0, 0.8, 0.6), sss_scale=0.01,
    sheen=0.0, specular=0.5, space="object",
    blockvar=0.08, blockhue=0.035, joint_dark=0.45, jitter=0.0, odd=0.0, bedding=0.0, stains=0.0,
    normal=0.5, grain_small=2.8, clusters=0.0, soften=0.0, soft_edge=0.0, dull=0.0, vast=0.0, batches=0.0, aisle_dark=0.0, veins=0.0, grime_tint=None, tooling=0.0,
    blockrough=0.05, broad=0.0, grain_dir=None, handrub=None, path_rough=0.22, facets=0.16, floor_reach=0.7,
    pits=0.0, edge_dirt=0.0, path_dark=0.05,
)

RECIPES = {
    # stone
    # columns: fine white marble, honed rather than polished. Procedural, not the scan, whose
    # mottling read as camouflage on the consoles and as coarse concrete on the shafts: albedo
    # about 0.56, +/-6 % object to object and +/-4 % drum to drum, broad tone over 1-2 m,
    # fine grey veins a few millimetres wide, dust only deep in hollows and at the feet,
    # 3 mm edge highlights (bevel). Roughness 0.34-0.48.
    "marble_white": dict(target=(0.60, 0.555, 0.495), rough=0.41, rough_var=0.2, grain=1.6, grain_amp=0.05,
                         relief=0.0, joints="drums", grime=0.12, grime_dist=0.05,
                         grime_tint=(0.42, 0.39, 0.34), floor_grime=0.08, floor_reach=1.8, dust=0.0,
                         sss=0.0, objvar=0.06, macro=0.04, blockvar=0.04, blockhue=0.012, normal=0.0,
                         veins=0.1, broad=0.05, bevel=0.003),
    # walls: dressed limestone, tight Greek joints (anathyrosis) read by the worn arris, not by mortar
    # Dressed faces: the boulder scan's relief reads as crumpled foil under grazing clerestory
    # light, so it gives colour only; the tooling bump stands in for a dressed surface.
    # Block to block +/-4 % with no hue shift, a 5 mm hairline joint barely darker, no arris
    # shadow and short-range grime, so that from 20 m a wall reads as one surface with a fine
    # grid (Didyma), not as tiles.
    "limestone_ashlar": dict(target=(0.37, 0.335, 0.28), rough=0.8, asset="rock_boulder_dry", contrast=0.12,
                             chroma=0.1, relief=0.0, joints="ashlar", breakup=True, grime=0.25,
                             grime_dist=0.15, floor_grime=0.15, dust=0.35, macro=0.05, objvar=0.02,
                             blockvar=0.04, blockhue=0.004, blockrough=0.03, joint_dark=0.9, jitter=0.001,
                             bedding=0.008, normal=0.0, tooling=0.0015, bevel=0.004),
    "limestone_rough": dict(target=(0.37, 0.31, 0.23), rough=0.86, asset="rock_boulder_dry", contrast=0.6,
                            relief=0.005, breakup=True, grime=0.3, grime_dist=0.2, floor_grime=0.2, dust=0.45,
                            macro=0.06, objvar=0.035, normal=0.35),
    # hall floor: honed warm grey marble slabs, roughness about 0.5 at the edges, worn to about
    # 0.2 down the middle where everyone walks, broken by scuffs and slab to slab +/-0.06
    "paving_marble": dict(target=(0.275, 0.24, 0.20), rough=0.5, rough_var=0.04, asset="marble014", tile=2.4,
                          chroma=0.35, contrast=0.6, relief=0.0003, joints="paving", breakup=True,
                          grime=0.3, grime_dist=0.2, dust=0.5, dust_where="edges", polish=0.9, macro=0.06,
                          bevel=None, blockvar=0.08, blockhue=0.04, joint_dark=0.5, jitter=0.0015, odd=0.1,
                          stains=0.1, normal=0.0, vast=0.12, batches=0.06, aisle_dark=0.1, blockrough=0.06),
    # approach paving: Alexandria's local stone, a fairly uniform cream oolitic limestone. Isotropic
    # mottling and fine pores; each stone +/-12 % in value and a little warmer or cooler; dirt worked
    # into the joints and gathered at the foot of steps and column bases; a slightly darker, polished
    # track down the middle; a little dust. Procedural: the boulder scan's streaks ran along each long
    # stone and read as wooden decking in S3.
    "paving_limestone": dict(target=(0.36, 0.31, 0.24), rough=0.8, rough_var=0.08, grain=2.6, grain_amp=0.22,
                             relief=0.0005, joints="paving", grime=0.7, grime_dist=0.3,
                             grime_tint=(0.2, 0.16, 0.11), edge_dirt=0.35, dust=0.3, macro=0.08, bevel=None,
                             normal=0.0, vast=0.1, batches=0.05, blockvar=0.12, blockhue=0.03, pits=1.0,
                             polish=0.7, path_rough=0.45, path_dark=0.1),
    # The red dado and plinths: a dark, fine-grained red stone like Egyptian porphyry, a deep
    # purple-red ground (albedo about 0.05) with a few small pinkish feldspar crystals of 2-8 mm, so that
    # from a few metres it reads as one dark red stone, not a speckled counter top. Polished,
    # a little dusty. (Aswan's coarse rose granite read as kitchen-counter pink at hall scale.)
    "granite_red": dict(target=(1.0, 1.0, 1.0), rough=0.26, grain=70.0, clusters=0.0, facets=0.05,
                        soften=0.2, soft_edge=0.03, dull=0.12, relief=0.0, grime=0.2, dust=0.3, bevel=0.003,
                        minerals=((0.05, 0.016, 0.022, 0.05), (0.2, 0.12, 0.12, 0.11), (0.12, 0.026, 0.034, 1.0))),
    "granite_grey": dict(target=(1.0, 1.0, 1.0), rough=0.32, grain=20.0, grain_small=1.9, clusters=0.3,
                         soften=0.4, soft_edge=0.035, dull=0.12, relief=0.0002, grime=0.25, dust=0.35, bevel=0.003,
                         minerals=((0.05, 0.049, 0.049, 0.2), (0.1, 0.1, 0.102, 0.42), (0.16, 0.158, 0.153, 1.0))),
    # Also the honed bands of the hall floor (#14): tile to tile +/-8 %, a soft sheen like the slabs.
    "basalt_black": dict(target=(0.08, 0.079, 0.082), rough=0.46, grain=30.0, grain_amp=0.3,
                         relief=0.0004, grime=0.2, dust=0.2, objvar=0.08, macro=0.05),
    "alabaster": dict(target=(0.50, 0.44, 0.34), rough=0.3, asset="travertine009", chroma=0.8,
                      relief=0.0004, sss=0.25, sss_radius=(1.0, 0.85, 0.6), sss_scale=0.02, grime=0.3, dust=0.25,
                      normal=0.0),
    # plaster
    "stucco_white": dict(target=(0.58, 0.55, 0.49), rough=0.8, asset="plastered_wall", chroma=0.2,
                         contrast=0.8, relief=0.0015, grime=0.35, floor_grime=0.2, dust=0.3, macro=0.07,
                         normal=0.35),
    "stucco_red": dict(target=(0.30, 0.05, 0.035), rough=0.7, asset="plastered_wall", chroma=0.0,
                       contrast=0.8, relief=0.0012, grime=0.35, floor_grime=0.2, dust=0.25, normal=0.35),
    "stucco_ochre": dict(target=(0.50, 0.32, 0.10), rough=0.72, asset="plastered_wall", chroma=0.0,
                         contrast=0.8, relief=0.0012, grime=0.35, floor_grime=0.2, dust=0.25, normal=0.35),
    "stucco_blue": dict(target=(0.06, 0.16, 0.32), rough=0.72, asset="plastered_wall", chroma=0.0,
                        contrast=0.8, relief=0.0012, grime=0.35, floor_grime=0.2, dust=0.25, normal=0.35),
    # wood: one oak scan, re-toned; cedar aged and slightly faded
    # Cedar ceilings, beams and decks: dark oiled umber, albedo about 0.10, grain along x. On
    # flat faces that a module left as one slab (soffits, ceiling decks), boards 0.24 m wide and
    # 3-5 m long, +/-10 % board to board, with a soft seam; boards a module cut itself (with
    # ax_random) keep their own joints and tone. No relief bump: it read as pits.
    "cedar": dict(target=(0.135, 0.098, 0.07), rough=0.62, rough_var=0.06, asset="oak_veneer_01", tile=1.6,
                  chroma=0.2, contrast=0.85, relief=0.0, joints="planks", blockvar=0.1, blockhue=0.02,
                  blockrough=0.04, joint_dark=0.55, grime=0.3, grime_dist=0.2, dust=0.15, macro=0.06,
                  objvar=0.06, normal=0.0, grain_dir="x", bevel=0.005),
    "wood_oak": dict(target=(0.27, 0.165, 0.095), rough=0.55, asset="oak_veneer_01", chroma=0.6, relief=0.0006,
                     grime=0.35, dust=0.2, objvar=0.08, normal=0.3),
    # rails, posts and furniture: dark timber, albedo about 0.09, tops rubbed to a sheen by hands
    "wood_dark": dict(target=(0.125, 0.082, 0.054), rough=0.52, asset="oak_veneer_01", tile=1.2, chroma=0.4,
                      relief=0.0, grime=0.2, dust=0.0, objvar=0.1, normal=0.0, handrub=0.35, bevel=0.003),
    # organic and cloth
    "parchment": dict(target=(0.55, 0.45, 0.32), rough=0.7, grain=40.0, grain_amp=0.12, relief=0.0002,
                      bevel=None, objvar=0.1, grime=0.4),
    "leather_red": dict(target=(0.25, 0.06, 0.04), rough=0.55, grain=120.0, grain_amp=0.15, relief=0.0004,
                        bevel=None, objvar=0.08, grime=0.4),
    "linen": dict(target=(0.55, 0.50, 0.42), rough=0.9, grain=400.0, grain_amp=0.1, relief=0.0003,
                  bevel=None, sheen=0.4, objvar=0.06, grime=0.3),
    "wool_blue": dict(target=(0.07, 0.12, 0.26), rough=0.95, grain=200.0, grain_amp=0.15, relief=0.0005,
                      bevel=None, sheen=0.8, objvar=0.06, grime=0.3),
    "wool_red": dict(target=(0.33, 0.065, 0.045), rough=0.95, grain=200.0, grain_amp=0.15, relief=0.0005,
                     bevel=None, sheen=0.8, objvar=0.06, grime=0.3),
    "wool_ochre": dict(target=(0.50, 0.33, 0.10), rough=0.95, grain=200.0, grain_amp=0.15, relief=0.0005,
                       bevel=None, sheen=0.8, objvar=0.06, grime=0.3),
    "rope": dict(target=(0.40, 0.32, 0.20), rough=0.9, grain=150.0, grain_amp=0.25, relief=0.001,
                 bevel=None, objvar=0.08),
    "skin": dict(target=(0.45, 0.28, 0.19), rough=0.5, grain=200.0, grain_amp=0.05, relief=0.0001, bevel=None,
                 sss=0.3, sss_radius=(1.0, 0.35, 0.2), sss_scale=0.005, objvar=0.2, grime=0.0),
    "hair": dict(target=(0.03, 0.02, 0.015), rough=0.45, grain=300.0, grain_amp=0.2, bevel=None,
                 sheen=0.3, objvar=0.3, grime=0.0),
    "foliage": dict(target=(0.05, 0.10, 0.03), rough=0.55, grain=8.0, grain_amp=0.3, bevel=None,
                    sss=0.15, sss_radius=(0.4, 1.0, 0.2), objvar=0.15, grime=0.3),
    "terracotta": dict(target=(0.45, 0.20, 0.11), rough=0.75, grain=20.0, grain_amp=0.2, relief=0.0008,
                       objvar=0.08, grime=0.4, dust=0.3),
    "earth": dict(target=(0.25, 0.19, 0.12), rough=0.95, grain=4.0, grain_amp=0.3, relief=0.01,
                  bevel=None, macro=0.12, space="world", grime=0.2),
    "sand": dict(target=(0.55, 0.46, 0.33), rough=0.95, grain=6.0, grain_amp=0.15, relief=0.004,
                 bevel=None, macro=0.08, space="world", grime=0.2),
    "iron": dict(target=(0.10, 0.10, 0.10), rough=0.55, metallic=1.0, grain=8.0, grain_amp=0.3,
                 relief=0.0004, grime=0.4),
    "gold_leaf": dict(target=(0.95, 0.68, 0.30), rough=0.28, rough_var=0.1, metallic=1.0, grain=25.0,
                      grain_amp=0.12, relief=0.0002, grime=0.3, objvar=0.02),
}


def build(material, name, colour, roughness, metallic, scans_allowed=True):
    g = G(material)
    if name in ("clay", "ink"):                            # ink: thin strokes, nothing to weather
        return simple(g, colour, roughness, metallic)
    special = {"bronze": bronze, "bronze_patina": bronze, "papyrus": papyrus, "papyrus_aged": papyrus,
               "sea_water": sea_water, "flame": flame}
    if name in special:
        return special[name](g, name, colour, roughness)
    spec = dict(DEFAULTS)
    spec.update(RECIPES.get(name, dict(target=colour, rough=roughness, metallic=metallic)))
    if not scans_allowed:
        spec["asset"] = None
    off = switched_off()
    if "nogrime" in off:
        spec.update(grime=0.0, dust=0.0, floor_grime=0.0, stains=0.0, edge_dirt=0.0)
    if "nobump" in off:
        spec.update(relief=0.0, normal=0.0, tooling=0.0, bevel=None)
    if "nosss" in off:
        spec.update(sss=0.0)
    return layered(g, spec)


def switched_off():
    """Material layers turned off for a render A/B test (see abtest.py): AX_MAT_TEST=nogrime,nobump"""
    return set(os.environ.get("AX_MAT_TEST", "").split(","))


def simple(g, colour, roughness, metallic):
    bsdf = g.node("ShaderNodeBsdfPrincipled")
    g.set(bsdf, "Base Color", colour)
    g.set(bsdf, "Roughness", roughness)
    g.set(bsdf, "Metallic", metallic)
    g.output(bsdf.outputs[0])
    return bsdf


# -- shared layers ------------------------------------------------------------------------

def coords(g, spec):
    """Texture space in metres: object space moved, flipped and stretched a little per object."""
    if spec["space"] == "world":
        return g.world()
    jitter = g.white(w=g.random())                        # three random numbers per object
    offset = g.vscale(jitter, 97.0)
    stretch = g.madd(g.random(), 0.12, 0.94)              # 0.94 .. 1.06
    return g.vadd(g.vscale(g.obj(), stretch), offset)


def joints(g, spec):
    """World-space masonry: (joint mask, joint height in metres, block random vector) or None."""
    kind = spec["joints"]
    if not kind:
        return None
    x, y, z = g.split(g.world())
    if kind == "planks":                                   # boards along x, 0.24 m wide, 3-5 m long,
        width, length = 0.24, 4.0                          # butt joints staggered; flat faces only
        board = g.floor(g.mul(y, 1.0 / width))
        run = g.madd(g.split(g.white(g.join(board, 3.0, 7.0)))[0], length, x)
        piece = g.floor(g.mul(run, 1.0 / length))
        flat = g.smooth(0.6, 0.8, g.math('ABSOLUTE', g.split(g.normal())[2]))
        d = g.math('MINIMUM', g.edge(y, width), g.edge(run, length))
        d = g.madd(g.sub(1.0, flat), 1.0, d)              # no seams on beam sides
        rb = g.vlerp(g.white(g.join(g.mul(g.random(), 7.0), 5.0, 2.0)), g.white(g.join(board, piece, 11.0)), flat)
        half, arris = 0.0025, 0.003
    elif kind == "drums":                                  # column drums, in object space
        _, _, oz = g.split(g.obj())
        drum = g.floor(g.mul(g.sub(oz, COLUMN.base_height), 1.0 / DRUM))
        rb = g.white(g.join(drum, g.mul(g.random(), 7.0), 1.7))
        # Columns whose drums a module cut itself (ax-orders' variants, tagged with ax_random)
        # take each drum's tone from that, so the steps do not line up along the colonnade.
        fr = g.face_random()
        own = g.math('GREATER_THAN', fr, 1e-6)
        rb = g.vlerp(rb, g.white(w=g.mul(fr, 997.0)), own)
        return None, None, rb
    elif kind == "ashlar":
        nx, ny, _ = g.split(g.normal())
        across = g.math('GREATER_THAN', g.math('ABSOLUTE', nx), g.math('ABSOLUTE', ny))
        u = g.lerp(x, y, across)                           # run of the wall: y on x-facing faces
        course = g.floor(g.mul(z, 1.0 / ASHLAR.course_height))
        odd = g.mul(g.fract(g.mul(course, 0.5)), 2.0)      # 0 or 1: half-bond every other course
        u = g.madd(odd, ASHLAR.block_length * 0.5, u)
        block = g.floor(g.mul(u, 1.0 / ASHLAR.block_length))
        d = g.math('MINIMUM', g.edge(u, ASHLAR.block_length), g.edge(z, ASHLAR.course_height))
        half = min(ASHLAR.joint, 0.005) / 2               # a hairline
        rb = g.white(g.join(course, block, g.mul(across, 3.0)))
        arris = 0.004
    else:                                                  # paving slabs on the shared module
        sx = g.add(x, PAVING.slab / 2)                     # a slab is centred on the axis
        d = g.math('MINIMUM', g.edge(sx, PAVING.slab), g.edge(y, PAVING.slab))
        half = PAVING.joint / 2
        rb = g.white(g.join(g.floor(g.mul(sx, 1.0 / PAVING.slab)), g.floor(g.mul(y, 1.0 / PAVING.slab)), 5.0))
        arris = 0.006
    if spec["jitter"]:                                     # chipped, uneven arrises
        wobble = g.noise(g.world(), 9.0, detail=3.0)
        d = g.math('MAXIMUM', g.madd(g.sub(wobble, 0.5), 2.0 * spec["jitter"], d), 0.0)
    mask = g.sub(1.0, g.smooth(half, half + 0.0015, d))
    depth = 0.0015 if kind == "ashlar" else 0.003
    height = g.mul(g.smooth(half, half + arris, d), depth)  # worn arris rolling into the joint
    # Faces tagged with `ax_random` belong to blocks a module modelled itself: they have real
    # joints, so draw none, and take each block's variation from its own random value.
    fr = g.face_random()
    own = g.math('GREATER_THAN', fr, 1e-6)
    free = g.sub(1.0, own)
    mask, height = g.mul(mask, free), g.mul(height, free)
    rb = g.vlerp(rb, g.white(w=g.mul(fr, 997.0)), own)
    return mask, height, rb


def sample(g, spec, vec):
    """Colour ratio around 1 (vector), roughness offset around 0, height 0..1."""
    paths = scans.find(spec["asset"]) if spec["asset"] else None
    if paths:
        images = {m: scans.image(p, m == "color") for m, p in paths.items() if m in ("color", "rough", "height")}
        st = scans.stats(spec["asset"], images)
        tile = spec["tile"] or scans.manifest().get(spec["asset"], {}).get("real_size_m", 2.0)
        v = g.vscale(vec, 1.0 / tile)
        if spec["grain_dir"] == "x":                       # wood grain along the beams: the scan's
            v = grain_along_x(g, v)                        # grain runs along V of the box projection

        def take(vv):
            return {m: g.image(img, vv) for m, img in images.items()}

        a = take(v)
        nmap = None
        if "normal" in paths and spec["normal"]:           # scan detail as a proper normal map
            nmap = g.triplanar_normal(scans.image(paths["normal"], False), v, spec["normal"])
        if spec["breakup"]:                                # a second, shifted and scaled copy,
            b = take(g.vadd(g.vscale(v, 0.73), (0.31, 0.57, 0.11)))   # blended by large noise
            w = g.smooth(0.42, 0.58, g.noise(g.world(), 0.09, detail=1.0))
            a = {m: (g.vlerp(a[m], b[m], w) if m == "color" else g.lerp(a[m], b[m], w)) for m in a}
        mean = [max(c, 1e-3) for c in st["color"]]
        rgb = g.vmath('DIVIDE', a["color"], tuple(mean))
        lum = g.mul(g.luma(a["color"]), 1.0 / max(sum(c * w for c, w in zip(mean, (0.2126, 0.7152, 0.0722))), 1e-3))
        ratio = g.vlerp(lum, rgb, spec["chroma"])
        ratio = g.vadd(g.vscale(g.vmath('SUBTRACT', ratio, (1.0, 1.0, 1.0)), spec["contrast"]), (1.0, 1.0, 1.0))
        rough = g.mul(g.sub(a["rough"], st["rough"]), spec["rough_contrast"]) if "rough" in a else 0.0
        height = a.get("height", 0.5)
        return ratio, rough, height, nmap
    if spec.get("minerals") and spec["soft_edge"]:        # crystalline stone, soft: mineral blobs
        s, w = spec["grain"], spec["soft_edge"]
        (dk, dk_upper), (qz, qz_upper), (fs, _) = [((r, gg, b), u) for r, gg, b, u in spec["minerals"]]
        warp = g.noise(vec, s * 0.35, detail=2.0, colour=True)
        wv = g.vadd(vec, g.vscale(warp, 0.5 / s))

        def blobs(offset, scale, frac, detail):           # noise above a level: rounded, ragged
            level = 0.5 + 0.1 * NormalDist().inv_cdf(1.0 - min(max(frac, 0.01), 0.99))
            return g.smooth(level - w, level + w, g.noise(g.vadd(wv, offset), scale, detail=detail))

        cell = g.voronoi(wv, s, output="Color")            # feldspar crystals: faint facet tones
        tone = g.madd(g.split(cell)[0], spec["facets"], 1.0 - spec["facets"] / 2)
        colour = g.vscale(fs, tone)
        quartz = blobs((5.3, 1.7, 9.1), s * 0.9, qz_upper - dk_upper, 2.0)
        colour = g.vlerp(colour, g.vscale(qz, tone), quartz)
        frac = dk_upper * (2.0 if spec["clusters"] else 1.0)
        dark = blobs((2.9, 8.3, 4.4), s * 1.3, frac, 3.0)
        if spec["clusters"]:                               # dark minerals gather in clusters
            dark = g.mul(dark, g.smooth(0.42, 0.58, g.noise(vec, s * 0.12, detail=2.0)))
        colour = g.vlerp(colour, dk, dark)
        mean = [f * (1 - qz_upper) + q * (qz_upper - dk_upper) + d * dk_upper for f, q, d in zip(fs, qz, dk)]
        if spec["soften"]:                                 # polished but seen through a little dust
            colour = g.vlerp(colour, tuple(mean), spec["soften"])
        rough = g.mul(g.sub(g.split(cell)[2], 0.5), 0.1)
        if spec["dull"]:                                   # broad dull patches on the polish
            dull = g.smooth(0.42, 0.72, g.noise(vec, 1.3, detail=3.0))
            rough = g.madd(dull, spec["dull"], rough)
            colour = g.vlerp(colour, (0.30, 0.28, 0.25), g.mul(dull, 0.06))
        return colour, rough, g.split(cell)[1], None
    if spec.get("minerals"):                              # crystalline stone: one mineral per cell
        cell = g.voronoi(vec, spec["grain"], output="Color")
        small = g.voronoi(vec, spec["grain"] * spec["grain_small"], output="Color")
        pick = g.lerp(g.split(cell)[0], g.split(small)[0], g.smooth(0.45, 0.55, g.noise(vec, spec["grain"] * 0.6)))
        colour, lower = (0.0, 0.0, 0.0), 0.0
        for r, gg, b, upper in spec["minerals"]:
            inside = g.mul(g.math('GREATER_THAN', pick, lower - 1e-4), g.math('LESS_THAN', pick, upper))
            colour = g.vadd(colour, g.vscale((r, gg, b), inside))
            lower = upper
        colour = g.vscale(colour, g.madd(g.split(cell)[1], 0.4, 0.8))
        rough = g.mul(g.sub(g.split(small)[2], 0.5), 0.12)
        return colour, rough, g.split(cell)[2], None
    fine = g.noise(vec, spec["grain"], detail=6.0, rough=0.6)
    broad = g.noise(vec, spec["grain"] * 0.08, detail=3.0)
    amp = spec["grain_amp"]
    ratio = g.madd(fine, amp, 1.0 - amp * 0.5)
    ratio = g.mul(ratio, g.madd(broad, amp * 0.8, 1.0 - amp * 0.4))
    rough = g.mul(g.sub(fine, 0.5), spec["rough_var"] * 2.0)
    return ratio, rough, fine, None


def grain_along_x(g, v):
    """Permute box-projection coordinates so V (the oak scan's grain) runs along X on faces
    looking along Y or Z, and along Y on faces looking along X (beams running along Y).
    Cycles' box projection reads X faces as (y, z), Y faces as (x, z) and Z faces as (y, x)."""
    vx, vy, vz = g.split(v)
    ax, ay, az = (g.math('ABSOLUTE', c) for c in g.split(g.texcoord().outputs["Normal"]))
    x_face = g.mul(g.math('GREATER_THAN', ax, ay), g.math('GREATER_THAN', ax, az))
    y_face = g.mul(g.sub(1.0, x_face), g.math('GREATER_THAN', ay, az))
    z_face = g.sub(g.sub(1.0, x_face), y_face)
    return g.vadd(g.vadd(g.vscale(g.join(vx, vz, vy), x_face), g.vscale(g.join(vz, vy, vx), y_face)),
                  g.vscale(v, z_face))


def layered(g, spec):
    vec = coords(g, spec)
    mask, jheight, rb = joints(g, spec) or (None, None, None)
    if rb is not None:                                     # every block shows another patch
        vec = g.vadd(vec, g.vscale(rb, 23.0))
    ratio, rough_off, height, nmap = sample(g, spec, vec)

    colour = g.vmul(ratio, spec["target"])
    factor = g.madd(g.random(), 2.0 * spec["objvar"], 1.0 - spec["objvar"])
    if spec["macro"]:
        big = g.noise(g.world(), 0.11, detail=2.0)
        factor = g.mul(factor, g.madd(big, 2.0 * spec["macro"], 1.0 - spec["macro"]))
    rough = g.add(spec["rough"], rough_off)
    if rb is not None:
        bx, by, bz = g.split(rb)
        bv, bh = spec["blockvar"], spec["blockhue"]
        factor = g.mul(factor, g.madd(bx, 2.0 * bv, 1.0 - bv))   # block to block tone
        colour = g.vmul(colour, g.vlerp((1.0 + bh, 1.0, 1.0 - 1.4 * bh), (1.0 - bh, 1.0, 1.0 + 1.4 * bh), by))
        rough = g.madd(bz, 2.0 * spec["blockrough"], g.sub(rough, spec["blockrough"]))
        if spec["odd"]:                                    # the odd replaced slab or block, greyer
            odd = g.smooth(1.0 - spec["odd"], 1.0 - spec["odd"] + 0.005, g.fract(g.mul(bz, 7.0)))
            colour = g.vlerp(colour, g.vmul(colour, (0.8, 0.84, 0.9)), odd)
    if spec["veins"]:                                      # fine grey veins, a few mm wide, wandering
        wave = g.wave(vec, 0.9, distortion=4.0, detail=2.0, direction='DIAGONAL')   # and broken
        vein = g.sub(1.0, g.smooth(0.0, 0.02, g.math('ABSOLUTE', g.sub(wave, 0.5))))
        vein = g.mul(vein, g.smooth(0.45, 0.65, g.noise(vec, 1.5, detail=2.0)))
        colour = g.vlerp(colour, g.vmul(colour, (0.84, 0.86, 0.9)), g.mul(vein, spec["veins"] / 0.12))
    if spec["broad"]:                                      # broad tone over 0.8-2 m, within a drum too
        broad = g.noise(vec, 0.75, detail=2.0)
        factor = g.mul(factor, g.madd(g.sub(broad, 0.5), 4.0 * spec["broad"], 1.0))
    if spec["vast"]:                                       # tone and sheen drifting over tens of metres
        far = g.noise(g.world(), 0.022, detail=2.0)
        factor = g.mul(factor, g.madd(far, 2.0 * spec["vast"], 1.0 - spec["vast"]))
        rough = g.madd(g.noise(g.world(), 0.05, detail=1.0), 0.1, g.sub(rough, 0.05))
    if spec["batches"]:                                    # slabs laid in batches from different beds
        y = g.split(g.world())[1]
        batch = g.white(g.join(g.floor(g.mul(y, 1.0 / (6 * PAVING.slab))), 11.0, 3.0))
        factor = g.mul(factor, g.madd(g.split(batch)[0], 2.0 * spec["batches"], 1.0 - spec["batches"]))
    if spec["aisle_dark"]:                                 # aisles: less wear, more dirt
        x = g.split(g.world())[0]
        factor = g.mul(factor, g.madd(g.smooth(8.0, 9.5, g.math('ABSOLUTE', x)), -spec["aisle_dark"], 1.0))
    if spec["bedding"]:                                    # faint horizontal bedding in the stone
        bed = g.wave(g.world(), 3.5, distortion=4.0, detail=4.0, direction='Z')
        factor = g.mul(factor, g.madd(bed, 2.0 * spec["bedding"], 1.0 - spec["bedding"]))
    if spec["stains"]:                                     # old spills and wear on a floor
        stain = g.smooth(0.55, 0.78, g.noise(g.world(), 0.45, detail=4.0))
        factor = g.mul(factor, g.madd(stain, -spec["stains"], 1.0))
    colour = g.vscale(colour, factor)
    if spec["pits"]:                                       # fine pores and pits of 1-3 mm, scattered
        cell = g.voronoi(vec, 160.0)                       # cells of about 6 mm, half of them pitted
        keep = g.smooth(0.5, 0.56, g.split(g.voronoi(vec, 160.0, output="Color"))[0])
        pit = g.mul(g.sub(1.0, g.smooth(0.1, 0.28, cell)), keep)
        colour = g.vscale(colour, g.madd(pit, -0.22 * spec["pits"], 1.0))
        rough = g.madd(pit, 0.08 * spec["pits"], rough)

    nz = g.split(g.normal())[2]
    if spec["grime"]:                                      # dirt and shade in recesses
        occl = g.sub(1.0, g.ao(spec["grime_dist"]))
        occl = g.smooth(0.12, 0.85, occl)
        if spec["grime_tint"]:                             # dust packed into flutes and corners
            colour = g.vlerp(colour, spec["grime_tint"], g.mul(occl, 0.35 * spec["grime"]))
        colour = g.vscale(colour, g.madd(occl, -0.45 * spec["grime"], 1.0))
        rough = g.madd(occl, 0.12 * spec["grime"], rough)
    if spec["edge_dirt"]:                                  # dirt worked into and along the joints of
        turn = g.sub(1.0, g.vmath('DOT_PRODUCT', g.bevel(0.025), g.normal()))   # modelled blocks: where
        band = g.smooth(0.003, 0.06, turn)                 # a rounded normal turns away near an arris
        colour = g.vscale(colour, g.madd(band, -spec["edge_dirt"], 1.0))
        rough = g.madd(band, 0.1, rough)
    if spec["floor_grime"]:                                # splash and scuff along the floor
        z = g.split(g.world())[2]
        band = g.mul(g.sub(1.0, g.smooth(0.05, spec["floor_reach"], g.madd(g.noise(g.world(), 1.3), 0.35, z))),
                     g.sub(1.0, g.smooth(0.5, 0.9, nz)))
        colour = g.vscale(colour, g.madd(band, -spec["floor_grime"], 1.0))
    if spec["polish"]:                                     # foot polish down the middle of the nave
        x = g.split(g.world())[0]
        path = g.sub(1.0, g.smooth(1.8, 5.0, g.math('ABSOLUTE', x)))
        path = g.mul(path, g.madd(g.noise(g.world(), 0.35, detail=2.0), 0.6, 0.7))
        rough = g.lerp(rough, spec["path_rough"], g.mul(g.clamp01(path), spec["polish"]))
        rough = g.madd(g.noise(g.world(), 6.0, detail=3.0), 0.08, g.sub(rough, 0.04))   # scuffs
        colour = g.vscale(colour, g.madd(path, -spec["path_dark"], 1.0))
    if spec["dust"]:                                       # dust settles on what faces up
        up = g.smooth(0.55, 0.95, nz)
        if spec["dust_where"] == "edges":                  # floors: only where nobody walks
            x = g.split(g.world())[0]
            up = g.mul(up, g.smooth(9.0, 12.0, g.math('ABSOLUTE', x)))
        patches = g.smooth(0.3, 0.75, g.noise(g.world(), 0.9, detail=1.5))
        dust = g.mul(g.mul(up, patches), spec["dust"])
        colour = g.vlerp(colour, (0.36, 0.33, 0.29), g.mul(dust, 0.55))
        rough = g.lerp(rough, 0.92, dust)
    if spec["handrub"] is not None:                        # rails and table tops rubbed by hands
        rough = g.lerp(rough, spec["handrub"], g.mul(g.smooth(0.6, 0.9, nz), 0.85))
    if mask is not None:                                   # joints: dark and dull
        colour = g.vlerp(colour, g.vscale(colour, spec["joint_dark"]), mask)
        rough = g.lerp(rough, 0.95, mask)
    colour = g.vmath('MINIMUM', g.vmath('MAXIMUM', colour, (0.0, 0.0, 0.0)), (0.8, 0.8, 0.8))
    rough = g.math('MAXIMUM', g.clamp01(rough), 0.04)

    normal = nmap
    if spec["bevel"]:
        normal = g.bevel(spec["bevel"], normal=normal)
    if jheight is not None:
        normal = g.bump(jheight, 1.0, normal)
    if spec["relief"]:                                     # height as bump: all of the relief
        relief = spec["relief"] * (0.35 if nmap is not None else 1.0)   # or the broad part of it
        normal = g.bump(height, relief, normal)
    if spec["tooling"]:                                    # a dressed face: fine chisel texture
        marks = g.noise(g.vmul(vec, (30.0, 30.0, 60.0)), 1.0, detail=3.0)
        normal = g.bump(marks, spec["tooling"], normal)

    bsdf = g.node("ShaderNodeBsdfPrincipled")
    g.set(bsdf, "Base Color", colour)
    g.set(bsdf, "Roughness", rough)
    g.set(bsdf, "Metallic", spec["metallic"])
    g.set(bsdf, ("Specular IOR Level", "Specular"), spec["specular"])
    if normal is not None:
        g.set(bsdf, "Normal", normal)
    if spec["sss"]:
        g.set(bsdf, ("Subsurface Weight", "Subsurface"), spec["sss"])
        g.set(bsdf, "Subsurface Radius", spec["sss_radius"])
        g.set(bsdf, "Subsurface Scale", spec["sss_scale"])
    if spec["sheen"]:
        g.set(bsdf, ("Sheen Weight", "Sheen"), spec["sheen"])
    g.output(bsdf.outputs[0])
    return bsdf


# -- special recipes ----------------------------------------------------------------------

def bronze(g, name, colour, roughness):
    """Cast bronze, darkened, with a patina that gathers in recesses and on top faces."""
    vec = coords(g, dict(DEFAULTS))
    heavy = name == "bronze_patina"
    metal = g.vscale((0.42, 0.27, 0.15), g.madd(g.noise(vec, 4.0, detail=4.0), 0.4, 0.8))
    # The oxide is a thin film: still metal, but a dark brown one (as reflectance).
    oxide = g.vlerp((0.055, 0.036, 0.022), (0.12, 0.08, 0.048), g.noise(vec, 7.0, detail=4.0))
    green = g.vlerp((0.05, 0.08, 0.06), (0.12, 0.22, 0.17), g.noise(vec, 9.0, detail=3.0))
    off = switched_off()
    occl = 0.0 if "nogrime" in off else g.smooth(0.05, 0.7, g.sub(1.0, g.ao(0.3)))
    up = g.smooth(0.5, 0.95, g.split(g.normal())[2])
    # Dark oxide over most of it; bright metal only on arrises and raised parts that hands,
    # cloths and keys rub. Convex edges: occlusion seen from inside the metal, within 1.2 cm.
    edge = g.smooth(0.08, 0.35, g.sub(1.0, g.ao(0.012, samples=8, only_local=True, inside=True)))
    rub = g.smooth(0.4, 0.7, g.noise(vec, 7.0, detail=5.0, rough=0.6))      # broken, not a clean line
    sheen = g.mul(g.smooth(0.55, 0.8, g.noise(vec, 1.1, detail=3.0)), 0.3)  # oiled, faintly lighter
    worn = g.math('MAXIMUM', g.mul(edge, rub), sheen)
    oxidised = g.sub(1.0, g.mul(worn, 0.0 if heavy else 1.0))
    verdigris = g.smooth(0.5, 0.75, g.add(g.mul(g.noise(vec, 3.0, detail=6.0), 0.6),
                                          g.add(g.mul(occl, 0.5), g.mul(up, 0.2 if heavy else 0.1))))
    verdigris = g.mul(verdigris, 1.0 if heavy else 0.6)
    base = g.vlerp(g.vlerp(metal, oxide, oxidised), green, verdigris)
    rough = g.lerp(g.lerp(0.3, 0.45, oxidised), 0.8, verdigris)
    patina = g.mul(verdigris, 0.9)                         # only verdigris is a mineral crust
    bsdf = g.node("ShaderNodeBsdfPrincipled")
    g.set(bsdf, "Base Color", base)
    g.set(bsdf, "Roughness", rough)
    g.set(bsdf, "Metallic", g.sub(1.0, patina))
    if "nobump" not in off:
        g.set(bsdf, "Normal", g.bump(g.noise(vec, 30.0, detail=4.0), 0.0003, g.bevel(0.002)))
    g.output(bsdf.outputs[0])
    return bsdf


def papyrus(g, name, colour, roughness):
    """Rolls: honey to light tan, cross-laid fibre strips, every roll its own shade and hue, a
    few much older ones darker and greyer, darker where shaded."""
    aged = name == "papyrus_aged"
    target = (0.28, 0.172, 0.074) if aged else (0.40, 0.255, 0.112)
    vec = coords(g, dict(DEFAULTS))
    along = g.wave(vec, 18.0, distortion=8.0, detail=4.0, direction='X')     # strips about 2 cm
    across = g.wave(vec, 14.0, distortion=8.0, detail=4.0, direction='Z')    # the cross-laid layer
    hair = g.noise(g.vmul(vec, (40.0, 600.0, 600.0)), 1.0, detail=2.0)       # fibres along the roll
    fibre = g.madd(g.add(g.add(along, across), hair), 0.07, 0.9)
    shade = g.madd(g.random(), 0.4, 0.8)                  # roll to roll: +/- 20 %
    hue = g.fract(g.mul(g.random(), 7.0))                  # honey .. tan
    old = g.smooth(0.885, 0.895, g.fract(g.mul(g.random(), 13.0)))  # about one in nine much older
    blotch = g.madd(g.noise(vec, 18.0, detail=4.0), 0.24, 0.88)
    base = g.vscale(target, g.mul(g.mul(fibre, shade), blotch))
    base = g.vmul(base, g.vlerp((1.06, 1.0, 0.85), (0.98, 1.0, 1.04), hue))
    base = g.vlerp(base, g.vmul(base, (0.6, 0.6, 0.75)), old)          # darker and greyer
    if "nogrime" not in switched_off():
        occl = g.smooth(0.05, 0.8, g.sub(1.0, g.ao(0.12)))
        base = g.vscale(base, g.madd(occl, -0.5, 1.0))
    bsdf = g.node("ShaderNodeBsdfPrincipled")
    g.set(bsdf, "Base Color", base)
    g.set(bsdf, "Roughness", 0.86 if aged else 0.8)
    g.set(bsdf, ("Sheen Weight", "Sheen"), 0.2)
    g.set(bsdf, "Normal", g.bump(g.add(along, across), 0.0002))
    g.output(bsdf.outputs[0])
    return bsdf


def sea_water(g, name, colour, roughness):
    """Deep clear water: a glossy, refracting surface over an absorbing, faintly scattering body."""
    # The harbour mesh carries the waves down to a few centimetres. The shader adds only the
    # capillary ripples it cannot: as roughness, rising with distance from the camera so the
    # far water smears reflections into streaks and the glitter path widens, and as a faint
    # few-centimetre bump that only shows near the camera.
    w = g.world()
    ripples = g.noise(g.vmul(w, (14.0, 19.0, 14.0)), 1.0, detail=3.0)   # capillary, 3-7 cm
    far = g.smooth(20.0, 300.0, g.node("ShaderNodeCameraData").outputs["View Distance"])
    bsdf = g.node("ShaderNodeBsdfPrincipled")
    g.set(bsdf, "Base Color", (1.0, 1.0, 1.0))
    g.set(bsdf, "Roughness", g.madd(far, 0.07, 0.05))      # 0.05 near .. 0.12 beyond 300 m
    g.set(bsdf, "IOR", 1.333)
    g.set(bsdf, ("Transmission Weight", "Transmission"), 1.0)
    g.set(bsdf, "Normal", g.bump(ripples, 0.006))
    absorb = g.node("ShaderNodeVolumeAbsorption")
    g.set(absorb, "Color", (0.18, 0.55, 0.55))
    g.set(absorb, "Density", 0.35)
    scatter = g.node("ShaderNodeVolumeScatter")
    g.set(scatter, "Color", (0.1, 0.45, 0.5))
    g.set(scatter, "Density", 0.02)
    mix = g.node("ShaderNodeAddShader")
    g.links.new(absorb.outputs[0], mix.inputs[0])
    g.links.new(scatter.outputs[0], mix.inputs[1])
    g.output(bsdf.outputs[0], volume=mix.outputs[0])
    return bsdf


def flame(g, name, colour, roughness):
    """Lamp and torch flame: blackbody emission about 1900 K, flickering in brightness."""
    body = g.node("ShaderNodeBlackbody")
    g.set(body, "Temperature", 1900.0)
    flicker = g.madd(g.noise(g.obj(), 6.0, detail=2.0), 0.8, 0.6)
    emit = g.node("ShaderNodeEmission")
    g.links.new(body.outputs[0], emit.inputs["Color"])
    g.set(emit, "Strength", g.mul(flicker, 40.0))
    g.output(emit.outputs[0])
    return emit
