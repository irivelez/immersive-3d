"""Farm probe: install MPFB2, create one default human, rig it, report the API, render it.

    $BLENDER --background --factory-startup --python studio/alexandria/people/make/probe.py -- --out $OUT
"""
import inspect
import math
import pathlib
import sys
import time
import traceback

import bpy

HERE = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
OUT = pathlib.Path(argv[argv.index("--out") + 1]) if "--out" in argv else pathlib.Path("/tmp")
OUT.mkdir(parents=True, exist_ok=True)
REPORT = []


def say(*words):
    line = " ".join(str(w) for w in words)
    print("[probe]", line, flush=True)
    REPORT.append(line)


def step(name, fn):
    t0 = time.time()
    try:
        value = fn()
        say(f"OK {name} ({time.time() - t0:.1f} s)")
        return value
    except Exception:
        say(f"FAIL {name}\n" + traceback.format_exc())
        return None


import mpfb_setup  # noqa: E402

bpy.ops.wm.read_factory_settings(use_empty=True)
say("blender", bpy.app.version_string)
step("enable", mpfb_setup.enable)
svc = step("services", mpfb_setup.services) or {}
for mod_name, mod in svc.items():
    for cls_name, cls in inspect.getmembers(mod, inspect.isclass):
        if cls.__module__ != mod.__name__:
            continue
        for fn_name, fn in inspect.getmembers(cls):
            if fn_name.startswith("_") or not callable(fn):
                continue
            try:
                sig = str(inspect.signature(fn))
            except Exception:
                sig = "(?)"
            say(f"API {cls_name}.{fn_name}{sig}")

HS = svc["humanservice"].HumanService if "humanservice" in svc else None
TS = svc["targetservice"].TargetService if "targetservice" in svc else None
basemesh = None
if HS:
    basemesh = step("create_human", lambda: HS.create_human())
if basemesh is None and HS:
    basemesh = step("create_human(scale)", lambda: HS.create_human(scale=0.1))
if TS:
    step("macro dict", lambda: say("MACRO", TS.get_default_macro_info_dict()))
if basemesh is not None:
    say("basemesh", basemesh.name, "verts", len(basemesh.data.vertices), "dims", tuple(round(d, 3) for d in basemesh.dimensions))
    say("vgroups", [g.name for g in basemesh.vertex_groups][:200])
    keys = basemesh.data.shape_keys
    say("shapekeys", [k.name for k in keys.key_blocks][:60] if keys else None)
    say("modifiers", [(m.name, m.type) for m in basemesh.modifiers])
    say("custom props", {k: basemesh[k] for k in basemesh.keys() if not k.startswith("_")})
    data_dir = pathlib.Path(sys.modules[mpfb_setup.MODULE].__file__).parent / "data"
    for sub in ("rigs", "rigs/standard", "poses", "targets", "3dobjs"):
        p = data_dir / sub
        say("data", sub, sorted(x.name for x in p.iterdir())[:80] if p.exists() else "missing")

    def rig(name):
        return HS.add_builtin_rig(basemesh, name)
    armature = step("rig game_engine", lambda: rig("game_engine"))
    if armature is None:
        armature = step("rig default", lambda: rig("default"))
    if armature is not None:
        say("armature", armature.name, [b.name for b in armature.data.bones])
        for b in armature.data.bones[:80]:
            say("bone", b.name, tuple(round(c, 3) for c in b.head_local), tuple(round(c, 3) for c in b.tail_local))
        say("children", [(c.name, c.type) for c in armature.children])
        # bend one elbow to see that skinning works
        pb = armature.pose.bones
        for nm in ("lowerarm_l", "lowerarm01.L", "forearm_l"):
            if nm in pb:
                pb[nm].rotation_mode = 'XYZ'
                pb[nm].rotation_euler = (math.radians(-60), 0, 0)
                say("bent", nm)
                break

# render
scene = bpy.context.scene
scene.render.engine = "CYCLES"
try:
    prefs = bpy.context.preferences.addons["cycles"].preferences
    prefs.compute_device_type = "OPTIX"
    prefs.refresh_devices()
    for d in prefs.devices:
        d.use = d.type == "OPTIX"
    scene.cycles.device = "GPU"
except Exception as error:
    say("gpu", repr(error))
scene.cycles.samples = 64
scene.render.resolution_x, scene.render.resolution_y = 640, 800
world = bpy.data.worlds.new("w")
world.color = (0.4, 0.4, 0.45)
scene.world = world
sun = bpy.data.objects.new("sun", bpy.data.lights.new("sun", "SUN"))
sun.data.energy = 3.0
sun.rotation_euler = (math.radians(50), 0, math.radians(30))
scene.collection.objects.link(sun)
floor = bpy.data.meshes.new("floor")
floor.from_pydata([(-5, -5, 0), (5, -5, 0), (5, 5, 0), (-5, 5, 0)], [], [(0, 1, 2, 3)])
scene.collection.objects.link(bpy.data.objects.new("floor", floor))
cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
cam.data.lens = 50
cam.location = (1.6, -4.2, 1.1)
from mathutils import Vector  # noqa: E402
cam.rotation_euler = (Vector((0, 0, 0.88)) - cam.location).to_track_quat('-Z', 'Y').to_euler()
scene.collection.objects.link(cam)
scene.camera = cam
scene.render.filepath = str(OUT / "probe.jpg")
scene.render.image_settings.file_format = "JPEG"
step("render", lambda: bpy.ops.render.render(write_still=True))
(OUT / "probe.txt").write_text("\n".join(REPORT))
