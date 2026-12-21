"""Generate, pose, dress and bake the cast into one .blend library. Runs on the farm only.

    $BLENDER --background --factory-startup --python studio/alexandria/people/make/bake_cast.py -- \
        --out $OUT --version v1 [--only reader,walker] [--no-library]

The cast can be baked in parts, in parallel jobs on one pod, and joined (a part listed earlier
wins when two parts hold the same figure):
    ... bake_cast.py -- --out $OUT --part a --only reader,walker,talker_a,talker_b,looker
    ... bake_cast.py -- --out $OUT --part b --only priest,reacher,woman,seated,kneeler
    ... bake_cast.py -- --out $OUT --merge a,b --version v5
Parts live in studio/.cache/people/parts/ (the pod's shared cache). Publish the library as a
new file on the orphan branch studio-assets and pin its name and SHA-256 in people/cast.py.
To render a fresh bake before publishing it: build.py ... --set people_library=$OUT/cast-v5.blend

For every figure in figures.CAST:
  1. MPFB2 builds a MakeHuman body from macro settings (gender, age, build, ancestry) and
     adds its game-engine skeleton.
  2. The skeleton is posed: armature-space rotations for pelvis, spine and head, IK for
     arms and legs (targets in the figure frame: metres, figure facing -Y, +X its left).
  3. The posed body is frozen into a collider. Each garment starts as a loose shell lofted
     around the posed body (convex hull of the body section at each height plus ease and
     seed pleats) and is cloth-simulated: pinned at the shoulders and the belt, falling
     under gravity onto the body and the floor. Garments are simulated one after another;
     a finished garment becomes a collider for the next.
  4. Body, hair, garments and held things are joined into one static mesh per figure
     (`fig_<id>`, full detail) plus a decimated copy (`fig_<id>_lo`, detail 0).
A close render of every figure (three views, in the studio's own materials, climbers on a
studio ladder) is written to --out for judging. To try other cloth settings on a few figures,
bake them as a part with overrides and compare the close renders, e.g.
    ... bake_cast.py -- --out $OUT --part g --only talker_a --frames 90 --cloth self=0,air=1,bending=6
and merge only the figures you keep: --merge g:talker_a,v4 (v4: a published library copied
into the parts folder).
"""
import argparse
import math
import pathlib
import random
import sys
import time

import bmesh
import bpy
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree

HERE = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import figures  # noqa: E402
import mpfb_setup  # noqa: E402

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
parser = argparse.ArgumentParser()
parser.add_argument("--out", required=True)
parser.add_argument("--version", default="v1")
parser.add_argument("--only", default="")
parser.add_argument("--no-library", action="store_true")
parser.add_argument("--part", help="write the figures to studio/.cache/people/parts/PART.blend (shared on the pod)")
parser.add_argument("--merge", help="comma-separated parts to join into cast-VERSION.blend, then stop; "
                    "an earlier part wins, and part:fig1+fig2 takes only those figures from it")
parser.add_argument("--frames", type=int, default=70)
parser.add_argument("--cloth", default="", help="cloth overrides for every garment, e.g. "
                    "self=0,air=1,bending=6 (also pleats=K and ease=K scale the loft's folds and ease)")
args = parser.parse_args(argv)
CLOTH = {k: (v.lower() in ("1", "true") if k == "self" else float(v))
         for k, v in (item.split("=") for item in args.cloth.split(",") if item)}
OUT = pathlib.Path(args.out)
OUT.mkdir(parents=True, exist_ok=True)

ARMS = {"upperarm_l", "lowerarm_l", "hand_l", "upperarm_r", "lowerarm_r", "hand_r"}
TORSO = {"pelvis", "spine_01", "spine_02", "spine_03", "clavicle_l", "clavicle_r"}
LEGS = {"thigh_l", "thigh_r", "calf_l", "calf_r"}
FEET = {"foot_l", "foot_r", "ball_l", "ball_r"}
HEAD = {"head", "neck_01"}


def log(*words):
    print("[bake]", *words, flush=True)


def update():
    bpy.context.view_layer.update()


def material(name):
    """Flat stand-in material named FIG_<library name>; cast.py swaps in materials.get(name)."""
    key = "FIG_" + name
    mat = bpy.data.materials.get(key)
    if mat:
        return mat
    colour = figures.COLOURS[name]
    mat = bpy.data.materials.new(key)
    try:
        mat.use_nodes = True
    except Exception:
        pass
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*colour, 1.0)
    bsdf.inputs["Roughness"].default_value = 0.8 if name != "skin" else 0.5
    if name == "skin":
        try:
            bsdf.inputs["Subsurface Weight"].default_value = 0.15
            bsdf.inputs["Subsurface Radius"].default_value = (0.02, 0.008, 0.005)
        except Exception:
            pass
    return mat


# ---------------------------------------------------------------- body and pose

def make_body(spec):
    svc = mpfb_setup.services()
    HS = svc["humanservice"].HumanService
    TS = svc["targetservice"].TargetService
    macro = TS.get_default_macro_info_dict()
    for key, value in spec["macro"].items():
        macro[key] = value
    basemesh = HS.create_human(macro_detail_dict=macro)
    try:  # make sure the macros are set on the object and the targets reapplied
        import importlib
        hop = importlib.import_module(mpfb_setup.MODULE + ".entities.objectproperties").HumanObjectProperties
        for key, value in macro.items():
            if key == "race":
                for r, w in value.items():
                    hop.set_value(r, w, entity_reference=basemesh)
            else:
                hop.set_value(key, value, entity_reference=basemesh)
        TS.reapply_macro_details(basemesh)
    except Exception as error:
        log("macro via properties failed:", repr(error))
    keys = basemesh.data.shape_keys
    log("macro keys", [(k.name, round(k.value, 2)) for k in keys.key_blocks] if keys else None)
    armature = HS.add_builtin_rig(basemesh, "game_engine")
    return basemesh, armature


def rotate(arm, bone, axis, degrees):
    """Rotate a pose bone about an armature-space axis through its head (children follow)."""
    update()
    pb = arm.pose.bones[bone]
    M = pb.matrix.copy()
    head = M.to_translation()
    R = Matrix.Rotation(math.radians(degrees), 4, axis)
    pb.matrix = Matrix.Translation(head) @ R @ Matrix.Translation(-head) @ M
    update()


def empty(name, loc):
    obj = bpy.data.objects.new(name, None)
    obj.location = loc
    bpy.context.scene.collection.objects.link(obj)
    return obj


def pose(arm, spec, rest):
    """Apply a pose spec. Positions are in the figure frame relative to the rest skeleton."""
    pbs = arm.pose.bones
    for pb in pbs:
        pb.rotation_mode = 'QUATERNION'
    p = spec.get("pelvis")
    if p:
        update()
        M = pbs["pelvis"].matrix.copy()
        M.translation += Vector(p)
        pbs["pelvis"].matrix = M
        update()
    for bone, axis, deg in spec.get("rot", []):
        rotate(arm, bone, axis, deg)
    helpers = []
    for bone, target in spec.get("ik", {}).items():
        loc = Vector(target[:3])
        if target[3:] and target[3] == "rel":  # relative to the rest position of the bone's tail
            loc = rest[bone] + loc
        tgt = empty(f"ik_{bone}", loc)
        helpers.append(tgt)
        con = pbs[bone].constraints.new('IK')
        con.target = tgt
        con.chain_count = 2
        con.use_tail = True
        pole = spec.get("poles", {}).get(bone)
        if pole:
            pt = empty(f"pole_{bone}", Vector(pole[:3]))
            helpers.append(pt)
            con.pole_target = pt
            con.pole_angle = math.radians(pole[3])
    update()
    for bone, axis, deg in spec.get("rot_after", []):
        rotate(arm, bone, axis, deg)
    # feet flat on the floor, turned out a little
    for side, toe_out in (("l", spec.get("toe_out", 8.0)), ("r", -spec.get("toe_out", 8.0))):
        foot = f"foot_{side}"
        if foot in spec.get("free_feet", ()):
            continue
        update()
        rest_m = arm.data.bones[foot].matrix_local.to_3x3().to_4x4()
        yaw = Matrix.Rotation(math.radians(toe_out + spec.get("feet_yaw", {}).get(side, 0.0)), 4, 'Z')
        head = pbs[foot].head.copy()
        pbs[foot].matrix = Matrix.Translation(head) @ yaw @ rest_m
        update()
    for side, deg in spec.get("foot_pitch", {}).items():  # + lowers the toes (heel up), - lifts them
        rotate(arm, f"foot_{side}", 'X', deg)
    for bone, axis, deg in spec.get("fingers", []):
        rotate(arm, bone, axis, deg)
    return helpers


def frozen_body(basemesh, armature):
    """Posed world coordinates of every base-mesh vertex and its dominant bone."""
    mask = basemesh.modifiers.get("Hide helpers")
    body_group = mask.vertex_group if mask else "body"
    if mask:
        mask.show_viewport = mask.show_render = False
    update()
    dg = bpy.context.evaluated_depsgraph_get()
    ev = basemesh.evaluated_get(dg)
    me = ev.to_mesh()
    mw = ev.matrix_world.copy()
    coords = [mw @ v.co for v in me.vertices]
    ev.to_mesh_clear()
    names = {g.index: g.name for g in basemesh.vertex_groups}
    body_idx = basemesh.vertex_groups[body_group].index
    bones = set(armature.data.bones.keys())
    region, is_body, groups = [], [], []
    for v in basemesh.data.vertices:
        best, w_best, inbody, gs = None, 0.0, False, set()
        for g in v.groups:
            n = names.get(g.group)
            if g.group == body_idx and g.weight > 0.5:
                inbody = True
            if n in bones and g.weight > w_best:
                best, w_best = n, g.weight
            if n and n.startswith("helper") and g.weight > 0.5:
                gs.add(n)
        region.append(best)
        is_body.append(inbody)
        groups.append(gs)
    return coords, region, is_body, groups


def submesh(name, basemesh, coords, keep_vert, mat):
    """A static mesh from the base-mesh faces whose vertices all pass keep_vert."""
    bm = bmesh.new()
    remap = {}
    src = basemesh.data
    for poly in src.polygons:
        vs = poly.vertices
        if not all(keep_vert(i) for i in vs):
            continue
        for i in vs:
            if i not in remap:
                remap[i] = bm.verts.new(coords[i])
        try:
            bm.faces.new([remap[i] for i in vs])
        except ValueError:
            pass
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    mesh.polygons.foreach_set("use_smooth", [True] * len(mesh.polygons))
    mesh.materials.append(mat)
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    return obj


def offset_shell(name, basemesh, coords, keep, amount, mat, solid=0.004):
    """Faces of the body whose vertices pass keep, pushed out along their normals: hair, beards."""
    obj = submesh(name, basemesh, coords, keep, mat)
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    bm.normal_update()
    for v in bm.verts:
        v.co += v.normal * (amount(v.co) if callable(amount) else amount)
    bm.to_mesh(obj.data)
    bm.free()
    if solid:
        sol = obj.modifiers.new("solid", 'SOLIDIFY')
        sol.thickness = solid
        sol.offset = -1.0
    return obj


def make_hair(fid, style, basemesh, coords, rest, region, is_body, arm, groups):
    """Hair as a sculpted shell over the scalp (enough at these distances), a beard shell, a bun.

    The scalp is chosen on the rest pose, relative to the head bone: u runs from the base of
    the skull (0) to the crown (1), w is front (-) to back (+)."""
    hb = arm.data.bones["head"]
    h0 = hb.head_local  # rest coordinates were taken with the armature at the origin
    length = (hb.tail_local - hb.head_local).length

    def uw(i):
        p = rest[i]
        return (p.z - h0.z) / length, p.y - h0.y, abs(p.x - h0.x)
    head_regions = {"head", "neck_01"}

    def scalp(i):
        if not is_body[i] or region[i] not in head_regions:
            return False
        u, w, x = uw(i)
        if u > 0.80:
            return True
        if u > 0.45 and w > -0.01:
            return True
        return u > 0.05 and w > 0.028
    eyes = {"helper-l-eye", "helper-r-eye"}
    made = [submesh(f"{fid}_eyes", basemesh, coords, lambda i: bool(groups[i] & eyes), material("hair"))]
    if style == "none":
        return made
    def tufts(co):  # 5 to 17 mm proud in uneven locks, so the outline breaks against the light
        a = math.sin(co.x * 157.0 + 1.3) * math.sin(co.y * 171.0 + co.z * 93.0)
        b = math.sin(co.z * 241.0 + co.x * 61.0)
        return 0.011 + 0.0045 * a + 0.0015 * b
    made.append(offset_shell(f"{fid}_hair", basemesh, coords, scalp, tufts, material("hair")))
    if style in ("cap_beard",):
        def noise(i):
            p = rest[i]
            v = math.sin(p.x * 1271.1 + p.y * 3117.7 + p.z * 747.7) * 43758.5453
            return v - math.floor(v)

        def beard(i):
            """A short beard that follows the jaw: chin, jaw line up to the sideburns, a thin
            moustache; lips and cheeks stay bare. The edge is jittered so it is not a mask."""
            if not is_body[i] or region[i] not in head_regions:
                return False
            u, w, x = uw(i)  # chin bottom u -0.3, mouth u 0.07, nose tip u 0.24, eyes u 0.47
            j = 0.035 * (noise(i) - 0.5)
            if w > 0.02 or u < -0.42:
                return False
            if x < 0.03:      # front: chin below the lower lip, and the moustache band
                return u < -0.03 + j or (0.115 + j < u < 0.16 and w < -0.07)
            if x < 0.048 and w < -0.05:   # the mouth corners: moustache runs down into the beard
                return u < 0.16 + j
            rise = min(1.0, max(0.0, (w + 0.07) / 0.08))   # toward the ear the beard climbs to a sideburn
            return u < 0.04 + 0.17 * rise + j
        made.append(offset_shell(f"{fid}_beard", basemesh, coords, beard,
                                 lambda co: 0.0025 + 0.003 * (math.sin(co.x * 900) * math.sin(co.z * 700) * 0.5 + 0.5),
                                 material("hair"), solid=0.002))
    if style == "bun":
        back = max((i for i in range(len(rest)) if scalp(i) and 0.4 < uw(i)[0] < 0.6), key=lambda i: uw(i)[1])
        bm = bmesh.new()
        bmesh.ops.create_uvsphere(bm, u_segments=12, v_segments=8, radius=0.045)
        centre = coords[back] + (coords[back] - (arm.matrix_world @ arm.pose.bones["head"].head)).normalized() * 0.025
        for v in bm.verts:
            v.co = centre + Vector((v.co.x, v.co.y * 0.8, v.co.z * 0.85))
        made.append(prop_object(f"{fid}_bun", bm, material("hair")))
    return made


def hair_fall(fid, coords, is_body, worn, bones_now, length=0.34):
    """Loose hair: a sheet from the back of the head down the back, hanging straight from the
    skull and then lying on the shoulders and the clothes, 1.2 cm off them."""
    head_h, head_t = bones_now["head"]
    cx = head_h.x
    z_top = head_h.z + 0.62 * (head_t.z - head_h.z)
    z_end = bones_now["neck_01"][0].z - length
    pts = [c for c, b in zip(coords, is_body) if b] + list(worn)
    rows, cols = 18, 8
    grid, prev = [], {}
    for k in range(rows + 1):
        u = k / rows
        z = z_top + (z_end - z_top) * u
        half = 0.07 + 0.035 * math.sin(math.pi * min(1.0, u * 1.3)) - 0.025 * max(0.0, u - 0.75) / 0.25
        slab = [p for p in pts if abs(p.z - z) < 0.02 and abs(p.x - cx) < half + 0.04]
        row = []
        for j in range(cols + 1):
            x = cx - half + 2 * half * j / cols
            near = [p.y for p in slab if abs(p.x - x) < 0.025]
            y = (max(near) if near else prev.get(j, head_h.y + 0.09)) + 0.012
            if j in prev:  # hair hangs: it cannot follow the neck in, only the shoulders out
                y = max(y, prev[j] - 0.004)
            y += 0.004 * math.sin(j * 1.9 + k * 0.7)
            prev[j] = y
            row.append(Vector((x, y, z)))
        grid.append(row)
    bm = bmesh.new()
    vs = [[bm.verts.new(p) for p in row] for row in grid]
    for k in range(rows):
        for j in range(cols):
            bm.faces.new((vs[k][j], vs[k][j + 1], vs[k + 1][j + 1], vs[k + 1][j]))
    obj = prop_object(f"{fid}_hair_fall", bm, material("hair"))
    sol = obj.modifiers.new("solid", 'SOLIDIFY')
    sol.thickness = 0.008
    return obj


def collider(obj, thickness=0.006):
    obj.modifiers.new("collision", 'COLLISION')
    obj.collision.thickness_outer = thickness
    obj.collision.cloth_friction = 8.0
    return obj


# ---------------------------------------------------------------- garments

def hull2d(points):
    pts = sorted(set(points))
    if len(pts) < 3:
        return pts

    def cross(o, a, b):
        return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
    lower, upper = [], []
    for p in pts:
        while len(lower) >= 2 and cross(lower[-2], lower[-1], p) <= 0:
            lower.pop()
        lower.append(p)
    for p in reversed(pts):
        while len(upper) >= 2 and cross(upper[-2], upper[-1], p) <= 0:
            upper.pop()
        upper.append(p)
    return lower[:-1] + upper[:-1]


def ray_hull(c, d, hull):
    best = 0.0
    n = len(hull)
    for i in range(n):
        a, b = hull[i], hull[(i + 1) % n]
        ex, ey = b[0] - a[0], b[1] - a[1]
        den = d[0] * ey - d[1] * ex
        if abs(den) < 1e-12:
            continue
        acx, acy = a[0] - c[0], a[1] - c[1]
        t = (acx * ey - acy * ex) / den
        u = (acx * d[1] - acy * d[0]) / den
        if t >= 0 and -1e-6 <= u <= 1 + 1e-6:
            best = max(best, t)
    return best


def sections(coords, region, is_body, zs, regions_at, slab=0.022, extra=()):
    """Per height: (centre, hull) of the body section of the regions given by regions_at(z),
    plus any extra points (the garments already simulated) at that height."""
    by_z = []
    pts_all = [(c, r) for c, r, b in zip(coords, region, is_body) if b]
    for z in zs:
        allowed = regions_at(z)
        pts = [(c.x, c.y) for c, r in pts_all if r in allowed and abs(c.z - z) < slab]
        pts += [(c.x, c.y) for c in extra if abs(c.z - z) < slab]
        hull = hull2d(pts)
        if len(hull) < 3:
            by_z.append(None)
            continue
        cx = sum(p[0] for p in hull) / len(hull)
        cy = sum(p[1] for p in hull) / len(hull)
        by_z.append(((cx, cy), hull))
    # fill gaps and smooth the centres
    last = None
    for i, s in enumerate(by_z):
        if s is None and last is not None:
            by_z[i] = last
        last = by_z[i] or last
    for i in range(len(by_z) - 1, -1, -1):
        if by_z[i] is None:
            by_z[i] = by_z[i + 1]
    centres = [s[0] for s in by_z]
    smooth = []
    for i in range(len(centres)):
        w = centres[max(0, i - 2): i + 3]
        smooth.append((sum(p[0] for p in w) / len(w), sum(p[1] for p in w) / len(w)))
    return [(smooth[i], by_z[i][1]) for i in range(len(by_z))]


def loft_garment(name, coords, region, is_body, g, avoid, rng, bvh=None):
    """Build the start shell of a garment. g: the garment spec from figures.py.

    Returns (object, pin weights by vertex index).
    """
    z_hem, z_belt, z_top = g["hem"], g["belt"], g["top"]
    z_arm = g["armpit"]
    rows = max(8, int(round((z_top - z_hem) / g.get("dz", 0.025))))
    zs = [z_hem + (z_top - z_hem) * i / rows for i in range(rows + 1)]
    belt_row = min(range(len(zs)), key=lambda i: abs(zs[i] - z_belt)) if z_belt is not None else None
    lower = set(g.get("lower_regions", TORSO | LEGS))
    upper = set(g.get("upper_regions", TORSO))

    def regions_at(z):
        return upper if (z_belt is not None and z > z_belt + 0.02) else lower
    secs = sections(coords, region, is_body, zs, regions_at, extra=g.get("extra_points", ()))
    n = g.get("around", 80)
    phase = rng.uniform(0, 2 * math.pi)
    verts, rowmap = [], []
    avoid_kd = None
    if avoid:
        avoid_kd = KDTree(len(avoid))
        for i, c in enumerate(avoid):
            avoid_kd.insert(c, i)
        avoid_kd.balance()
    for r, z in enumerate(zs):
        (cx, cy), hull = secs[r]
        ease, pleat, waves = g["ease"](z)
        ring = []
        for k in range(n):
            th = 2 * math.pi * k / n
            d = (math.cos(th), math.sin(th))
            rad = ray_hull((cx, cy), d, hull)
            e = ease + pleat * math.sin(waves * th + phase + 0.6 * math.sin(3 * th + z * 7))
            e = max(e, 0.006)
            p = Vector((cx + d[0] * (rad + e), cy + d[1] * (rad + e), z))
            if avoid_kd is not None:  # keep clear of arms and hands: pull in toward the body
                for _ in range(8):
                    _, _, dist = avoid_kd.find(p)
                    if dist > 0.018 or e <= 0.006:
                        break
                    e = max(0.006, e - 0.006)
                    p = Vector((cx + d[0] * (rad + e), cy + d[1] * (rad + e), z))
            ring.append(len(verts))
            verts.append(p)
        rowmap.append(ring)
    # faces; open the armholes above the armpit
    cut_kd = None
    cut_pts = [c for c, r, b in zip(coords, region, is_body) if b and r in g.get("cut_regions", ())]
    cut_pts += list(g.get("cut_points", ()))
    if cut_pts:
        cut_kd = KDTree(len(cut_pts))
        for i, c in enumerate(cut_pts):
            cut_kd.insert(c, i)
        cut_kd.balance()
    cut_r = g.get("cut_radius", 0.05)
    faces = []
    has = [[False] * n for _ in range(len(zs) - 1)]
    for r in range(len(zs) - 1):
        for k in range(n):
            k2 = (k + 1) % n
            th = 2 * math.pi * (k + 0.5) / n
            quad = (rowmap[r][k], rowmap[r][k2], rowmap[r + 1][k2], rowmap[r + 1][k])
            if g.get("arm_x") and zs[r] >= z_arm - 1e-6:  # armholes: no cloth beyond the shoulder joints
                fx = sum(verts[i].x for i in quad) / 4
                if abs(fx - secs[r][0][0]) > g["arm_x"]:
                    continue
            if not g["covers"](zs[r], th):
                continue
            if cut_kd is not None:
                centre = sum((verts[i] for i in quad), Vector()) / 4
                if cut_kd.find(centre)[2] < cut_r:
                    continue
            has[r][k] = True
            faces.append(quad)
    if g.get("edge"):  # put the upper edge on its exact curve, not on the grid's staircase
        for k in range(n):
            rows_here = [r for r in range(len(zs) - 1) if has[r][k] or has[r][k - 1]]
            if not rows_here:
                continue
            r = max(rows_here)
            v = verts[rowmap[r + 1][k]]
            v.z = max(zs[r] + 0.006, min(g["edge"](2 * math.pi * k / n), zs[r + 1] + 0.012))
    pins = {}
    if belt_row is not None and g.get("belt_pin", True):
        for i in rowmap[belt_row]:
            pins[i] = 1.0
    if g.get("pin_upper_edge"):  # the rolled upper edge of a mantle holds its place
        for r in range(len(zs)):
            for k in range(n):
                below = r > 0 and (has[r - 1][k] or has[r - 1][k - 1])
                above = r < len(zs) - 1 and (has[r][k] or has[r][k - 1])
                if below and not above:
                    th = 2 * math.pi * k / n
                    pins[rowmap[r][k]] = g["pin_upper_edge"](zs[r], th)
    # shoulder pins and the strip over each shoulder
    top = rowmap[-1]
    sh_lo, sh_hi = g.get("shoulder") or (0.0, 0.0)
    for side in (g.get("pin_sides", (-1, 1)) if g.get("shoulder") else ()):
        front = [i for i in top if verts[i].y < secs[-1][0][1] and sh_lo <= side * verts[i].x <= sh_hi]
        back = [i for i in top if verts[i].y >= secs[-1][0][1] and sh_lo <= side * verts[i].x <= sh_hi]
        for i in front + back:
            pins[i] = 1.0
        front.sort(key=lambda i: side * verts[i].x)
        back.sort(key=lambda i: side * verts[i].x)
        m = min(len(front), len(back))
        if m >= 2:  # bridge: a band from the front panel over the shoulder to the back panel
            steps = 3
            prev = None
            for a in range(m):
                fa, ba = verts[front[a]], verts[back[a]]
                col = [front[a]]
                for s in range(1, steps):
                    t = s / steps
                    q = fa.lerp(ba, t)
                    q.z += 0.02 * math.sin(math.pi * t)
                    if bvh is not None:  # keep the strap just above the shoulder's surface
                        hit = bvh.ray_cast(Vector((q.x, q.y, q.z + 0.06)), Vector((0, 0, -1)), 0.2)
                        if hit[0] is not None:
                            q.z = min(max(q.z, hit[0].z + 0.012), max(fa.z, ba.z) + 0.07)
                    col.append(len(verts))
                    pins[len(verts)] = 1.0
                    verts.append(q)
                col.append(back[a])
                if prev:
                    for s in range(steps):
                        faces.append((prev[s], col[s], col[s + 1], prev[s + 1]))
                prev = col
    for idx, w in g.get("extra_pins", lambda v: {})(verts).items():
        pins[idx] = w
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata([tuple(v) for v in verts], [], faces)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    # drop vertices that no face uses
    bm = bmesh.new()
    bm.from_mesh(mesh)
    pin_layer = bm.verts.layers.float.new("pinw")  # add layers before taking references
    for v in bm.verts:
        v[pin_layer] = pins.get(v.index, 0.0)
    loose = [v for v in bm.verts if not v.link_faces]
    if loose:
        bmesh.ops.delete(bm, geom=loose, context='VERTS')
    bm.to_mesh(mesh)
    bm.free()
    attr = mesh.attributes.get("pinw")
    weights = [a.value for a in attr.data] if attr else []
    if attr:
        mesh.attributes.remove(attr)
    group = obj.vertex_groups.new(name="pin")
    for i, w in enumerate(weights):
        if w > 0:
            group.add([i], w, 'REPLACE')
    return obj


def simulate(obj, cloth, frames):
    scene = bpy.context.scene
    scene.frame_start, scene.frame_end = 1, frames
    mod = obj.modifiers.new("cloth", 'CLOTH')
    s = mod.settings
    s.quality = cloth.get("quality", 6)
    s.mass = cloth["mass"]
    s.air_damping = cloth.get("air", 1.0)
    s.tension_stiffness = cloth["tension"]
    s.compression_stiffness = cloth["tension"]
    s.shear_stiffness = cloth.get("shear", cloth["tension"] * 0.5)
    s.bending_stiffness = cloth["bending"]
    s.tension_damping = 5.0
    s.compression_damping = 5.0
    s.shear_damping = 5.0
    s.bending_damping = cloth.get("bending_damping", 0.5)
    s.vertex_group_mass = "pin"
    s.pin_stiffness = 1.0
    if cloth.get("shrink"):
        s.shrink_min = cloth["shrink"]
    c = mod.collision_settings
    c.collision_quality = 4
    c.distance_min = 0.005
    c.use_self_collision = cloth.get("self", False)
    if c.use_self_collision:
        c.self_distance_min = 0.004
        c.self_friction = cloth.get("self_friction", 2.0)
    mod.point_cache.frame_start = 1
    mod.point_cache.frame_end = frames
    t0 = time.time()
    for f in range(1, frames + 1):
        scene.frame_set(f)
    dg = bpy.context.evaluated_depsgraph_get()
    mesh = bpy.data.meshes.new_from_object(obj.evaluated_get(dg), depsgraph=dg)
    log(f"  cloth {obj.name}: {len(mesh.vertices)} verts, {frames} frames, {time.time() - t0:.1f} s")
    obj.modifiers.remove(mod)
    old = obj.data
    obj.data = mesh
    bpy.data.meshes.remove(old)
    scene.frame_set(1)
    return obj


def inside_fraction(cloth_obj, body_obj):
    """Share of cloth vertices that ended up inside the body (clipping)."""
    bvh = BVHTree.FromObject(body_obj, bpy.context.evaluated_depsgraph_get())
    inside = 0
    verts = cloth_obj.data.vertices
    for v in verts:
        p = cloth_obj.matrix_world @ v.co
        hit = bvh.find_nearest(p)
        if hit[0] is not None and (p - hit[0]).dot(hit[1]) < -0.004:
            inside += 1
    return inside / max(1, len(verts))


# ---------------------------------------------------------------- props

def cylinder(bm, base, axis, radius, length, segs=12):
    axis = axis.normalized()
    ref = Vector((1, 0, 0)) if abs(axis.x) < 0.9 else Vector((0, 1, 0))
    u = axis.cross(ref).normalized()
    v = axis.cross(u)
    rings = []
    for end in (0.0, length):
        ring = []
        for k in range(segs):
            a = 2 * math.pi * k / segs
            ring.append(bm.verts.new(base + axis * end + (u * math.cos(a) + v * math.sin(a)) * radius))
        rings.append(ring)
    for k in range(segs):
        k2 = (k + 1) % segs
        bm.faces.new((rings[0][k], rings[0][k2], rings[1][k2], rings[1][k]))
    bm.faces.new(list(reversed(rings[0])))
    bm.faces.new(rings[1])


def prop_object(name, bm, mat):
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    mesh.materials.append(mat)
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    return obj


def bone_world(arm, bone, end="head"):
    pb = arm.pose.bones[bone]
    return arm.matrix_world @ (pb.head if end == "head" else pb.tail)


def make_props(fid, arm, spec):
    made = []
    for kind in spec.get("props", []):
        bm = bmesh.new()
        if kind == "roll_open":  # an open roll: two rolled ends in the hands, the sheet between
            gl = bone_world(arm, "middle_01_l")
            gr = bone_world(arm, "middle_01_r")
            length, radius, sheet = 0.27, 0.024, 0.245   # D.kit.roll: 0.27 long
            for g, rr in ((gl, radius), (gr, radius * 0.85)):
                cylinder(bm, g + Vector((0, 0, -length / 2)), Vector((0, 0, 1)), rr, length, 14)
            cols, rows_n = 18, 6
            grid = []
            for c in range(cols + 1):
                t = c / cols
                base = gl.lerp(gr, t)
                bow = 0.04 * math.sin(math.pi * t)          # the sheet bows toward the reader
                sag = -0.012 * math.sin(math.pi * t)        # and droops a little in the middle
                col = []
                for r in range(rows_n + 1):
                    v = r / rows_n
                    curl = 0.007 * math.sin(math.pi * v) * math.sin(math.pi * t)
                    col.append(bm.verts.new(base + Vector((0, radius * 0.95 + bow + curl, -sheet / 2 + sheet * v + sag))))
                grid.append(col)
            for a, b in zip(grid, grid[1:]):
                for r in range(rows_n):
                    bm.faces.new((a[r], b[r], b[r + 1], a[r + 1]))
            made.append(prop_object(f"{fid}_roll", bm, material("papyrus")))
        elif kind == "rolls_under_arm":  # a bundle of rolls under the left arm
            base = bone_world(arm, "lowerarm_l", "head").lerp(bone_world(arm, "upperarm_l", "head"), 0.35)
            axis = (bone_world(arm, "lowerarm_l", "tail") - bone_world(arm, "lowerarm_l", "head")).normalized()
            side = Vector((0, 0, 1)).cross(axis).normalized()
            for j in range(5):
                off = side * (0.04 * (j % 3 - 1)) + Vector((0, 0, -0.045 - 0.04 * (j // 3)))
                cylinder(bm, base + off - axis * 0.05, axis, 0.027, 0.27)
            made.append(prop_object(f"{fid}_rolls", bm, material("papyrus")))
        elif kind in ("stool", "stool_collider"):  # a plain four-legged stool (diphros) under the sitter
            pelvis = bone_world(arm, "pelvis")
            cx, cy, top = pelvis.x, pelvis.y + 0.03, (0.45 if kind == "stool_collider" else 0.44)
            box = lambda x0, x1, y0, y1, z0, z1: bmesh.ops.create_cube(bm, size=1.0, matrix=Matrix.LocRotScale(
                Vector(((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)), None, Vector((x1 - x0, y1 - y0, z1 - z0))))
            box(cx - 0.22, cx + 0.22, cy - 0.19, cy + 0.19, top - 0.035, top)
            for sx in (-1, 1):
                for sy in (-1, 1):
                    x, y = cx + sx * 0.18, cy + sy * 0.15
                    box(x - 0.018, x + 0.018, y - 0.018, y + 0.018, 0.0, top - 0.035)
                box(cx + sx * 0.18 - 0.012, cx + sx * 0.18 + 0.012, cy - 0.15, cy + 0.15, 0.12, 0.145)
            made.append(prop_object(f"{fid}_stool", bm, material("wood_oak")))
            if kind == "stool_collider":   # the scene has the props team's stool: cloth only
                made[-1]["collider_only"] = True
                made[-1]["seat"] = (cx, cy)
        elif kind == "chest":  # a low chest for rolls in front of the kneeler, lid open
            cx, cy = 0.0, -0.62
            bmesh.ops.create_cube(bm, size=1.0, matrix=Matrix.LocRotScale(
                Vector((cx, cy, 0.21)), None, Vector((0.74, 0.44, 0.42))))
            lid = Matrix.LocRotScale(Vector((cx, cy - 0.22 - 0.0, 0.42 + 0.20)), None, Vector((0.74, 0.03, 0.40)))
            bmesh.ops.create_cube(bm, size=1.0, matrix=Matrix.Translation((0, -0.02, 0)) @ lid)
            made.append(prop_object(f"{fid}_chest", bm, material("wood_oak")))
        elif kind == "staff_r":  # a walking staff held upright in the right hand
            g = bone_world(arm, "middle_01_r")
            cylinder(bm, Vector((g.x, g.y, 0.0)), Vector((0, 0, 1)), 0.016, 1.86, 10)
            made.append(prop_object(f"{fid}_staff", bm, material("wood_dark")))
        elif kind == "table_collider":  # the near end of a reading table, 0.22 m from the seat
            pelvis = bone_world(arm, "pelvis")
            edge = pelvis.y + 0.03 - 0.22
            bmesh.ops.create_cube(bm, size=1.0, matrix=Matrix.LocRotScale(
                Vector((pelvis.x, edge - 0.45, 0.72)), None, Vector((1.6, 0.9, 0.04))))
            made.append(prop_object(f"{fid}_table", bm, material("wood_oak")))
            made[-1]["collider_only"] = True
        elif kind == "roll_on_table":  # an open roll held flat on a table 0.74 m high
            top, yc = 0.74, spec.get("roll_y", -0.56)
            for x in (-0.17, 0.17):
                cylinder(bm, Vector((x, yc - 0.135, top + 0.024)), Vector((0, 1, 0)), 0.024, 0.27, 12)
            sheet = [bm.verts.new((x, y, top + 0.002)) for y in (yc - 0.12, yc + 0.12) for x in (-0.17, 0.17)]
            bm.faces.new((sheet[0], sheet[1], sheet[3], sheet[2]))
            made.append(prop_object(f"{fid}_roll", bm, material("papyrus")))
        elif kind == "roll_closed_l":  # a rolled-up roll across the left palm
            g = bone_world(arm, "middle_01_l")
            along = (bone_world(arm, "hand_l", "tail") - bone_world(arm, "lowerarm_l", "head")).normalized()
            axis = along.cross(Vector((0, 0, 1))).normalized()
            cylinder(bm, g - axis * 0.135, axis, 0.028, 0.27, 12)
            made.append(prop_object(f"{fid}_roll", bm, material("papyrus")))
        else:
            bm.free()
    return made


def dense_points(obj, step=0.02):
    """Points along every edge and at every face centre: for cutting cloth round a prop."""
    me, mw = obj.data, obj.matrix_world
    pts = []
    for e in me.edges:
        a, b = mw @ me.vertices[e.vertices[0]].co, mw @ me.vertices[e.vertices[1]].co
        n = max(1, int((b - a).length / step))
        pts += [a.lerp(b, i / n) for i in range(n + 1)]
    pts += [mw @ poly.center for poly in me.polygons]
    return pts


# ---------------------------------------------------------------- one figure

def build_figure(fid, spec, rng):
    t0 = time.time()
    basemesh, arm = make_body(spec)
    update()
    rest = {b.name: arm.matrix_world @ b.tail_local for b in arm.data.bones}
    rc, _, rb, _ = frozen_body(basemesh, arm)
    rc = [c.copy() for c in rc]
    body_z = [c.z for c, b in zip(rc, rb) if b]
    rest_height = max(body_z) - min(body_z)
    height = spec.get("height") or rest_height   # None: keep the generated height (no scaling)
    pose_spec = spec["pose"]
    if spec.get("climb"):  # rungs and rails are fixed in metres: aim where the scaled figure lands
        k = height / rest_height
        pose_spec = dict(pose_spec, ik={b: tuple(c / k for c in t[:3]) for b, t in pose_spec["ik"].items()})
    helpers = pose(arm, pose_spec, rest)
    update()
    coords, region, is_body, groups = frozen_body(basemesh, arm)
    # stand on the floor: lowest body vertex to z = 0
    zmin = min(c.z for c, b in zip(coords, is_body) if b)
    shift = Vector((0, 0, -zmin))
    coords = [c + shift for c in coords]
    for h in helpers:
        h.location += shift
    arm.location += shift
    update()
    skin = material("skin")
    body = submesh(f"{fid}_body", basemesh, coords, lambda i: is_body[i], skin)
    collider(body)
    parts = [body]
    parts += make_hair(fid, spec.get("hair", "cap"), basemesh, coords, rc, region, is_body, arm, groups)
    floor = bpy.data.meshes.new("floor")
    floor.from_pydata([(-3, -3, 0), (3, -3, 0), (3, 3, 0), (-3, 3, 0)], [], [(0, 1, 2, 3)])
    floor_obj = bpy.data.objects.new("floor", floor)
    bpy.context.scene.collection.objects.link(floor_obj)
    collider(floor_obj, 0.004)
    fingers = {n for n in set(region) if n and n.startswith(("thumb", "index", "middle", "ring", "pinky"))}
    avoid_regions = ARMS | fingers
    avoid = [c for c, r, b in zip(coords, region, is_body) if b and r in avoid_regions]
    props = make_props(fid, arm, spec)
    for prop in props:  # held things collide with the cloth and cut holes where they pass through
        collider(prop, 0.003)
    prop_points = [p for prop in props if not prop.get("collider_only") for p in dense_points(prop)]
    bones_now = {b.name: (arm.matrix_world @ arm.pose.bones[b.name].head, arm.matrix_world @ arm.pose.bones[b.name].tail)
                 for b in arm.data.bones}
    report = {}
    worn = []
    cull = None
    for gi, (kind, gspec) in enumerate(spec["dress"]):
        g = figures.garment(kind, gspec, bones_now, coords, region, is_body)
        if CLOTH:
            over = dict(CLOTH)
            pleats, ease_k = over.pop("pleats", 1.0), over.pop("ease", 1.0)
            g["cloth"] = dict(g["cloth"], **over)
            if pleats != 1.0 or ease_k != 1.0:
                base_ease = g["ease"]
                g["ease"] = lambda z, e=base_ease: (lambda r: (r[0] * ease_k, r[1] * pleats, r[2]))(e(z))
        if gi == 0 and kind in ("chiton", "kilt") and spec.get("cull", True):
            cull = (g["hem"] + 0.12, g["belt"] - 0.06)   # legs and hips this garment hides
        g["extra_points"] = worn
        g.setdefault("cut_points", [])
        g["cut_points"] = list(g["cut_points"]) + (prop_points if g.get("cut_props") else [])
        bvh = BVHTree.FromObject(body, bpy.context.evaluated_depsgraph_get())
        obj = loft_garment(f"{fid}_{kind}", coords, region, is_body, g, avoid, rng, bvh)
        obj.data.materials.append(material(g["material"]))
        simulate(obj, g["cloth"], args.frames)
        report[kind] = round(inside_fraction(obj, body), 4)
        obj.data.polygons.foreach_set("use_smooth", [True] * len(obj.data.polygons))
        if g.get("solidify"):
            sol = obj.modifiers.new("solid", 'SOLIDIFY')
            sol.thickness = g["solidify"]
            sol.offset = 1.0
        collider(obj, 0.004)
        parts.append(obj)
        worn += [obj.matrix_world @ v.co for v in obj.data.vertices]
    if spec.get("hair") == "loose":
        parts.append(hair_fall(fid, coords, is_body, worn, bones_now))
    seat = next((tuple(p["seat"]) for p in props if "seat" in p), None)
    parts += [p for p in props if not p.get("collider_only")]
    hide = spec.get("hidden_below_belt") or cull
    if hide:  # drop body faces that the garment hides (legs and hips between hem and belt)
        lo_z, hi_z = hide
        covered = {"thigh_l", "thigh_r", "calf_l", "calf_r", "pelvis"}
        vis = submesh(f"{fid}_skin", basemesh, coords,
                      lambda i: is_body[i] and not (region[i] in covered and lo_z < coords[i].z < hi_z), skin)
        parts[0] = vis
        bpy.data.objects.remove(body, do_unlink=True)
        body = vis
    # join into one static mesh
    dg = bpy.context.evaluated_depsgraph_get()
    bm = bmesh.new()
    mats = []
    for part in parts:
        me = bpy.data.meshes.new_from_object(part.evaluated_get(dg), depsgraph=dg)
        me.transform(part.matrix_world)
        offset = len(mats)
        for m in me.materials:
            mats.append(m)
        for poly in me.polygons:
            poly.material_index += offset
        bm.from_mesh(me)
        bpy.data.meshes.remove(me)
    mesh = bpy.data.meshes.new(f"fig_{fid}")
    bm.to_mesh(mesh)
    bm.free()
    # merge duplicate material slots
    unique = []
    for m in mats:
        if m not in unique:
            unique.append(m)
    index_map = [unique.index(m) for m in mats]
    for m in unique:
        mesh.materials.append(m)
    idx = [0] * len(mesh.polygons)
    mesh.polygons.foreach_get("material_index", idx)
    mesh.polygons.foreach_set("material_index", [index_map[i] for i in idx])
    scale = height / rest_height
    mesh.transform(Matrix.Scale(scale, 4))
    mesh.update()
    fig = bpy.data.objects.new(f"fig_{fid}", mesh)
    fig["skin_tone"] = list(spec["skin"])
    fig["hair_tone"] = list(spec.get("hair_tone", (1.0, 1.0, 1.0)))
    fig["height"] = round(height, 3)
    fig["note"] = spec.get("note", "")
    for key in ("climb", "table"):
        if spec.get(key):
            fig[key] = True
    if seat:   # where the stool's centre is, scaled with the figure: cast.py puts it on a stool
        fig["seat"] = [seat[0] * scale, seat[1] * scale]
    # clean up the working objects
    for obj in parts + helpers + [floor_obj] + [p for p in props if p.get("collider_only")]:
        bpy.data.objects.remove(obj, do_unlink=True)
    for child in list(arm.children):
        bpy.data.objects.remove(child, do_unlink=True)
    bpy.data.objects.remove(arm, do_unlink=True)
    for obj in list(bpy.data.objects):
        if obj.users_collection and obj.name.startswith(("Human", "ik_", "pole_")):
            bpy.data.objects.remove(obj, do_unlink=True)
    tris = sum(len(p.vertices) - 2 for p in mesh.polygons)
    log(f"{fid}: {tris} triangles, clipping {report}, {time.time() - t0:.1f} s")
    return fig, tris, report


def decimated(fig, target):
    tris = sum(len(p.vertices) - 2 for p in fig.data.polygons)
    tmp = bpy.data.objects.new("tmp", fig.data)
    bpy.context.scene.collection.objects.link(tmp)
    mod = tmp.modifiers.new("dec", 'DECIMATE')
    mod.ratio = min(1.0, target / max(1, tris))
    dg = bpy.context.evaluated_depsgraph_get()
    mesh = bpy.data.meshes.new_from_object(tmp.evaluated_get(dg), depsgraph=dg)
    mesh.name = fig.data.name + "_lo"
    bpy.data.objects.remove(tmp, do_unlink=True)
    lo = bpy.data.objects.new(fig.name + "_lo", mesh)
    for k in fig.keys():
        lo[k] = fig[k]
    return lo


# ---------------------------------------------------------------- close renders

def studio_ladder(lift):
    """The props team's ladder as a climber meets it (D.kit.ladder): rails 0.5 m apart leaning
    75.5 degrees away from him, rungs every 0.3 m along them; his rung at the origin."""
    bm = bmesh.new()
    run = Vector((0.0, -math.cos(math.radians(75.5)), math.sin(math.radians(75.5))))
    step = 0.3
    start = -(lift + 0.016) / run.z
    for x in (-0.25, 0.25):
        cylinder(bm, Vector((x, 0.0, -0.016)) + run * start, run, 0.028, 2.6 - start, 8)
    for k in range(-int(lift / (step * run.z)) - 1, 8):
        c = Vector((0.0, 0.0, -0.016)) + run * (k * step)
        if c.z > -lift:
            cylinder(bm, c + Vector((-0.25, 0, 0)), Vector((1, 0, 0)), 0.016, 0.5, 8)
    mesh = bpy.data.meshes.new("studio_ladder")
    bm.to_mesh(mesh)
    bm.free()
    mesh.materials.append(material("wood_dark"))
    return mesh


def studio_table():
    """The end of a reading table (D.kit.table: 0.74 m high, 0.9 m wide), 0.30 m before the feet."""
    bm = bmesh.new()

    def box(x0, x1, y0, y1, z0, z1):
        bmesh.ops.create_cube(bm, size=1.0, matrix=Matrix.LocRotScale(
            Vector(((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)), None, Vector((x1 - x0, y1 - y0, z1 - z0))))
    box(-0.45, 0.45, -1.5, -0.30, 0.70, 0.74)
    for x in (-0.40, 0.36):
        for y in (-0.39, -1.45):
            box(x, x + 0.045, y, y + 0.045, 0.0, 0.70)
    mesh = bpy.data.meshes.new("studio_table")
    bm.to_mesh(mesh)
    bm.free()
    mesh.materials.append(material("wood_oak"))
    return mesh


def studio_seat(seat):
    """A stool (0.45 m) under a seated figure's seat and a reading table across in front of it."""
    sx, sy = seat
    bm = bmesh.new()

    def box(x0, x1, y0, y1, z0, z1):
        bmesh.ops.create_cube(bm, size=1.0, matrix=Matrix.LocRotScale(
            Vector(((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)), None, Vector((x1 - x0, y1 - y0, z1 - z0))))
    box(sx - 0.23, sx + 0.23, sy - 0.19, sy + 0.19, 0.415, 0.45)
    for dx in (-0.2, 0.17):
        for dy in (-0.16, 0.13):
            box(sx + dx, sx + dx + 0.03, sy + dy, sy + dy + 0.03, 0.0, 0.415)
    edge = sy - 0.22
    box(sx - 1.2, sx + 1.2, edge - 0.9, edge, 0.70, 0.74)
    for dx in (-1.15, 1.10):
        for dy in (-0.85, -0.05):
            box(sx + dx, sx + dx + 0.045, edge + dy, edge + dy + 0.045, 0.0, 0.70)
    mesh = bpy.data.meshes.new("studio_seat")
    bm.to_mesh(mesh)
    bm.free()
    mesh.materials.append(material("wood_oak"))
    return mesh


def studio_render(fig, path):
    """Three views of one figure: three-quarter front, three-quarter back, profile."""
    scene = bpy.context.scene
    coll = bpy.data.collections.new("studio")
    scene.collection.children.link(coll)
    made = []
    for name, key in (("skin", "skin_tone"), ("hair", "hair_tone")):
        bsdf = material(name).node_tree.nodes.get("Principled BSDF")
        tone = fig.get(key, (1.0, 1.0, 1.0))
        bsdf.inputs["Base Color"].default_value = (*[c * k for c, k in zip(figures.COLOURS[name], tone)], 1.0)
    studio_mats = {}
    try:  # what the scene will show: the materials library, toned as cast.py tones it
        if str(HERE.parents[2]) not in sys.path:
            sys.path.insert(0, str(HERE.parents[2]))
        from alexandria import materials as library
        from alexandria.people import cast
        tones = {"skin": fig.get("skin_tone", (1.0, 1.0, 1.0)), "hair": fig.get("hair_tone", (1.0, 1.0, 1.0))}
        for m in fig.data.materials:
            name = m.name[4:].split(".")[0]
            studio_mats[m.name] = cast.toned(name, tones[name]) if name in tones else library.get(name)
    except Exception as error:
        log("close render with flat materials:", repr(error))
        studio_mats = {}
    lift = 0.58 if fig.get("climb") else 0.0   # climbers stand two rungs up a studio ladder
    ladder = (studio_ladder(lift) if lift else studio_table() if fig.get("table")
              else studio_seat(tuple(fig["seat"])) if fig.get("seat") else None)
    for j, heading in enumerate((-30.0, 150.0, 90.0)):
        inst = bpy.data.objects.new(f"view{j}", fig.data)
        inst.location = ((j - 1) * 1.6, 0, lift)
        inst.rotation_euler = (0, 0, math.radians(heading))
        coll.objects.link(inst)
        made.append(inst)
        if studio_mats:
            for i, m in enumerate(fig.data.materials):
                inst.material_slots[i].link = 'OBJECT'
                inst.material_slots[i].material = studio_mats.get(m.name, m)
        if ladder:
            lad = bpy.data.objects.new(f"ladder{j}", ladder)
            lad.location, lad.rotation_euler = inst.location, inst.rotation_euler
            coll.objects.link(lad)
            made.append(lad)
    floor = bpy.data.meshes.new("studio_floor")
    floor.from_pydata([(-20, -20, 0), (20, -20, 0), (20, 20, 0), (-20, 20, 0)], [], [(0, 1, 2, 3)])
    floor.materials.append(material("paving"))
    fo = bpy.data.objects.new("studio_floor", floor)
    coll.objects.link(fo)
    made.append(fo)
    sun = bpy.data.objects.new("studio_sun", bpy.data.lights.new("studio_sun", 'SUN'))
    sun.data.energy = 4.0
    sun.data.angle = math.radians(2)
    sun.rotation_euler = (math.radians(40), 0, math.radians(-35))
    coll.objects.link(sun)
    made.append(sun)
    world = bpy.data.worlds.get("studio") or bpy.data.worlds.new("studio")
    world.color = (0.35, 0.33, 0.30)
    try:
        world.use_nodes = True
    except Exception:
        pass
    if world.node_tree:
        bg = world.node_tree.nodes.get("Background")
        if bg:
            bg.inputs[0].default_value = (0.35, 0.33, 0.30, 1.0)
            bg.inputs[1].default_value = 1.0
    scene.world = world
    cam = bpy.data.objects.new("studio_cam", bpy.data.cameras.new("studio_cam"))
    cam.data.lens = 50
    cam.location = (0, -7.4, 1.25)
    cam.rotation_euler = (Vector((0, 0, 0.92 + 0.8 * lift)) - cam.location).to_track_quat('-Z', 'Y').to_euler()
    coll.objects.link(cam)
    made.append(cam)
    scene.camera = cam
    scene.render.engine = "CYCLES"
    try:
        prefs = bpy.context.preferences.addons["cycles"].preferences
        prefs.compute_device_type = "OPTIX"
        prefs.refresh_devices()
        for d in prefs.devices:
            d.use = d.type == "OPTIX"
        scene.cycles.device = "GPU"
    except Exception as error:
        log("gpu:", repr(error))
    scene.cycles.samples = 48
    scene.cycles.use_denoising = True
    scene.render.resolution_x, scene.render.resolution_y = 1500, 900
    scene.render.image_settings.file_format = "JPEG"
    scene.render.image_settings.quality = 88
    scene.view_settings.view_transform = "AgX"
    scene.render.filepath = str(path)
    bpy.ops.render.render(write_still=True)
    for obj in made:
        bpy.data.objects.remove(obj, do_unlink=True)
    bpy.data.collections.remove(coll)


# ---------------------------------------------------------------- main

PARTS = mpfb_setup.CACHE / "parts"


def merge(parts):
    """Join part libraries (written by --part jobs on this pod) into one cast library."""
    bpy.ops.wm.read_factory_settings(use_empty=True)
    lib_coll = bpy.data.collections.new("cast")
    bpy.context.scene.collection.children.link(lib_coll)
    have = set()
    for part in parts:   # "g" takes every figure of part g; "h:climber+looker" only those two
        part, _, only = part.partition(":")
        keep = set(only.split("+")) if only else None
        path = PARTS / f"{part}.blend"
        if not path.exists():
            log("missing part", path.name)
            continue
        with bpy.data.libraries.load(str(path), link=False) as (src, dst):
            dst.objects = [n for n in src.objects if n.startswith("fig_") and n not in have
                           and (keep is None or n[4:].removesuffix("_lo") in keep)]
        have |= {o.name for o in dst.objects if o is not None}
        for obj in dst.objects:
            if obj is not None and obj.name not in lib_coll.objects:
                lib_coll.objects.link(obj)
        log("merged", path.name, len(dst.objects), "objects")
    for mat in list(bpy.data.materials):  # one FIG_ material per name
        base = mat.name.split(".")[0]
        if base != mat.name and bpy.data.materials.get(base):
            mat.user_remap(bpy.data.materials[base])
            bpy.data.materials.remove(mat)
    path = OUT / f"cast-{args.version}.blend"
    bpy.ops.wm.save_as_mainfile(filepath=str(path), compress=True, copy=True)
    log("saved", path, f"{path.stat().st_size / 1e6:.1f} MB", sorted(o.name for o in lib_coll.objects))


def main():
    if args.merge:
        return merge([p for p in args.merge.split(",") if p])
    bpy.ops.wm.read_factory_settings(use_empty=True)
    mpfb_setup.enable()
    import hashlib
    for z in mpfb_setup.CACHE.glob("mpfb-*.zip"):
        log("source", z.name, hashlib.sha256(z.read_bytes()).hexdigest())
    wanted = [f for f in args.only.split(",") if f] or list(figures.CAST)
    lib_coll = bpy.data.collections.new("cast")
    bpy.context.scene.collection.children.link(lib_coll)
    summary = []
    for n, fid in enumerate(wanted):
        spec = figures.CAST[fid]
        rng = random.Random(1000 + n)
        try:
            fig, tris, report = build_figure(fid, spec, rng)
        except Exception:
            import traceback
            log(f"{fid}: FAILED\n" + traceback.format_exc())
            for obj in list(bpy.data.objects):
                if obj.name not in lib_coll.objects:
                    bpy.data.objects.remove(obj, do_unlink=True)
            continue
        lib_coll.objects.link(fig)
        lo = decimated(fig, 7500)
        lib_coll.objects.link(lo)
        lo_tris = sum(len(p.vertices) - 2 for p in lo.data.polygons)
        summary.append(f"{fid}: {tris} tris (lo {lo_tris}), clipping {report}")
        # hide the library objects from the close render (only its three views) and later ones
        fig.hide_render = lo.hide_render = True
        studio_render(fig, OUT / f"close_{fid}.jpg")
    for fig in lib_coll.objects:
        fig.hide_render = False
    (OUT / "summary.txt").write_text("\n".join(summary) + "\n")
    log("\n".join(summary))
    if args.no_library:
        return
    # keep only the cast, then save a compressed library
    for obj in list(bpy.data.objects):
        if obj.name not in lib_coll.objects:
            bpy.data.objects.remove(obj, do_unlink=True)
    for coll in list(bpy.data.collections):
        if coll != lib_coll:
            bpy.data.collections.remove(coll)
    for block in (bpy.data.meshes, bpy.data.materials, bpy.data.armatures, bpy.data.images,
                  bpy.data.node_groups, bpy.data.textures, bpy.data.lights, bpy.data.cameras, bpy.data.worlds):
        for item in list(block):
            if item.users == 0:
                block.remove(item)
    if args.part:
        PARTS.mkdir(parents=True, exist_ok=True)
        path = PARTS / f"{args.part}.blend"
    else:
        path = OUT / f"cast-{args.version}.blend"
    bpy.ops.wm.save_as_mainfile(filepath=str(path), compress=True, copy=True)
    log("saved", path, f"{path.stat().st_size / 1e6:.1f} MB")


main()
