"""A photographed sky for what the camera sees, over the physical sky that lights the scene.

Blender's physical sky is right in colour and brightness but has no cloud, and a bare
gradient reads as CG. A shot that names a sky in its `sky` block gets a CC0 HDRI of high
thin cloud (studio/assets/manifest.json, list `skies`) in place of the gradient, for
camera and glossy rays only. Diffuse light still comes from the physical sky and the sun
lamp, so the light the lead calibrated (sun_table.json) is unchanged.

  * Rotation: the HDRI turns about the zenith until its own sun stands at our sun's
    azimuth, so the brightest cloud is on the sun's side. Its elevation stays the HDRI's.
  * Brightness: one scale, so that its mean in the 10 to 60 degree band, away from the sun,
    equals the physical sky's (measured from a tiny panorama rendered on the CPU).
  * Its own sun is clamped out; where the shot shows the sky's disc (`sun_lamp: false`),
    that disc is added back, so the visible sun is the one that lights the scene.
  * Near the horizon it blends into the physical sky (`blend`, degrees), which hides the
    HDRI's own horizon and keeps the sunrise glow where the sun model puts it.

Shot settings: "sky": {"hdri": ID, "blend": [1, 8], "strength": 1.0, "clamp": 25}.
"""
import fcntl
import hashlib
import json
import math
import os
import pathlib
import tempfile
import time
import urllib.request

import bpy

STUDIO = pathlib.Path(__file__).resolve().parents[2]
MANIFEST = STUDIO / "assets" / "manifest.json"
CACHE = STUDIO / ".cache" / "assets"
AGENT = "immersive-3d-studio/1.0 (look/sky.py; github.com/irivelez/immersive-3d)"
STATS_RES = "2k"                                                # statistics are read from this one
# Cycles' environment lookup: u = U_SIGN * atan2(y, x) / 2pi + U_OFFSET (checked with probe()).
U_SIGN = -1.0
U_OFFSET = 0.5


def entry(sky_id):
    for item in json.loads(MANIFEST.read_text()).get("skies", []):
        if item["id"] == sky_id:
            return item
    raise KeyError(f"no sky {sky_id!r} in {MANIFEST}")


def fetch(item, res):
    """The HDRI at this resolution, downloaded once into the shared cache and checked."""
    if item.get("licence") != "CC0-1.0":
        raise ValueError(f"{item['id']}: licence {item.get('licence')!r} is not CC0")
    spec = item["files"][res]
    dest = CACHE / item["id"] / res / "sky.hdr"
    dest.parent.mkdir(parents=True, exist_ok=True)
    with open(dest.parent / ".lock", "w") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX)
        if dest.exists() and dest.stat().st_size == spec["bytes"]:
            return dest
        part = dest.with_name(f"sky.hdr.part-{os.getpid()}")
        for attempt in range(3):
            try:
                digest = hashlib.md5()
                request = urllib.request.Request(spec["url"], headers={"User-Agent": AGENT})
                with urllib.request.urlopen(request, timeout=120) as response, open(part, "wb") as f:
                    for block in iter(lambda: response.read(1 << 20), b""):
                        f.write(block)
                        digest.update(block)
                if part.stat().st_size != spec["bytes"] or digest.hexdigest() != spec["md5"]:
                    raise ValueError("size or md5 differs from the manifest")
                os.replace(part, dest)
                return dest
            except Exception as error:
                part.unlink(missing_ok=True)
                print(f"[sky] {item['id']} {res}: {error}")
                time.sleep(3 * (attempt + 1))
    raise RuntimeError(f"[sky] could not fetch {item['id']} {res}")


def _use_nodes(world):
    try:
        world.use_nodes = True
    except Exception:
        pass


def _pixels(image):
    import numpy
    w, h = image.size
    data = numpy.empty(w * h * image.channels, dtype=numpy.float32)
    image.pixels.foreach_get(data)
    return data.reshape(h, w, image.channels)[:, :, :3]


def _band_mean(rgb, sun_at=None):
    """Mean luminance of an equirectangular image (bottom row first, as Blender stores it)
    between 10 and 60 degrees up, more than 30 degrees from the sun. Returns (mean, sun (row, col))."""
    import numpy
    h, w, _ = rgb.shape
    lum = rgb @ numpy.array([0.2126, 0.7152, 0.0722], dtype=numpy.float32)
    if sun_at is None:
        upper = lum[h // 2:]
        r, c = numpy.unravel_index(int(numpy.argmax(upper)), upper.shape)
        sun_at = (r + h // 2, c)
    elev = ((numpy.arange(h) + 0.5) / h - 0.5) * math.pi
    azim = (numpy.arange(w) + 0.5) / w * 2 * math.pi
    e, a = numpy.meshgrid(elev, azim, indexing="ij")
    se, sa = elev[sun_at[0]], azim[sun_at[1]]
    cos_d = numpy.sin(e) * math.sin(se) + numpy.cos(e) * math.cos(se) * numpy.cos(a - sa)
    mask = (e > math.radians(10)) & (e < math.radians(60)) & (cos_d < math.cos(math.radians(30)))
    weight = numpy.cos(e)[mask]
    return float(numpy.average(lum[mask], weights=weight)), sun_at


def hdri_stats(item):
    """(band mean, sun u, sun v) of the HDRI, from its 2k file; cached next to it."""
    path = fetch(item, STATS_RES)
    cached = path.with_name("stats.json")
    if cached.exists():
        s = json.loads(cached.read_text())
        return s["mean"], s["u"], s["v"]
    image = bpy.data.images.load(str(path))
    rgb = _pixels(image)
    mean, (row, col) = _band_mean(rgb)
    h, w, _ = rgb.shape
    u, v = (col + 0.5) / w, (row + 0.5) / h
    bpy.data.images.remove(image)
    cached.write_text(json.dumps({"mean": mean, "u": u, "v": v}))
    return mean, u, v


def physical_band_mean(sky_settings):
    """Render the physical sky alone into a small panorama on the CPU and measure it."""
    scene = bpy.data.scenes.new("AX_sky_probe")
    world = bpy.data.worlds.new("AX_sky_probe")
    scene.world = world
    _use_nodes(world)
    nodes = world.node_tree.nodes
    nodes.clear()
    out = nodes.new("ShaderNodeOutputWorld")
    bg = nodes.new("ShaderNodeBackground")
    sky = nodes.new("ShaderNodeTexSky")
    for key, value in sky_settings.items():
        setattr(sky, key, value)
    sky.sun_disc = False
    world.node_tree.links.new(sky.outputs[0], bg.inputs["Color"])
    world.node_tree.links.new(bg.outputs[0], out.inputs["Surface"])
    cam_data = bpy.data.cameras.new("AX_sky_probe")
    cam_data.type = 'PANO'
    for owner in (cam_data, getattr(cam_data, "cycles", None)):
        if owner is not None and hasattr(owner, "panorama_type"):
            owner.panorama_type = 'EQUIRECTANGULAR'
    cam = bpy.data.objects.new("AX_sky_probe", cam_data)
    cam.rotation_euler = (math.pi / 2, 0.0, 0.0)          # level, so rows are elevation
    scene.collection.objects.link(cam)
    scene.camera = cam
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 16
    scene.render.resolution_x, scene.render.resolution_y = 256, 128
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = 'OPEN_EXR'
    scene.render.image_settings.color_depth = '32'
    path = os.path.join(tempfile.mkdtemp(prefix="ax_sky_"), "sky.exr")
    scene.render.filepath = path
    window_scene = bpy.context.scene
    try:
        bpy.ops.render.render(write_still=True, scene=scene.name)
    finally:
        if bpy.context.window is not None:
            bpy.context.window.scene = window_scene
    image = bpy.data.images.load(path)
    mean, _ = _band_mean(_pixels(image))
    bpy.data.images.remove(image)
    bpy.data.scenes.remove(scene)
    bpy.data.objects.remove(cam)
    bpy.data.cameras.remove(cam_data)
    bpy.data.worlds.remove(world)
    return mean


def rotation(u_sun, to_sun):
    """Angle about +Z that brings the HDRI's sun (column u_sun) to the azimuth of to_sun."""
    phi_hdri = (u_sun - U_OFFSET) * 2 * math.pi / U_SIGN
    return phi_hdri - math.atan2(to_sun.y, to_sun.x)


def apply(ctx, tree, sky, background, output, to_sun):
    """Rebuild the world output so camera and glossy rays see the photographed sky."""
    spec = ctx.shot.sky
    item = entry(spec["hdri"])
    # about one HDRI pixel per frame pixel at 24 mm: 16k for 3840 wide, 8k for 1920
    res = spec.get("res") or ("16k" if ctx.preset.scale >= 1.0 else "8k" if ctx.preset.scale >= 0.5 else "2k")
    stats_mean, u_sun, v_sun = hdri_stats(item)
    settings = {key: getattr(sky, key) for key in ("sky_type", "sun_elevation", "sun_rotation", "sun_size",
                                                     "sun_intensity", "altitude", "air_density",
                                                     "aerosol_density", "dust_density", "ozone_density")
                if hasattr(sky, key)}
    phys_mean = physical_band_mean(settings)
    scale = phys_mean / max(stats_mean, 1e-9) * float(spec.get("strength", 1.0))
    rot = rotation(u_sun, to_sun)
    path = fetch(item, res)
    image = bpy.data.images.load(str(path), check_existing=True)
    if hasattr(image, "use_half_precision"):
        image.use_half_precision = True
    print(f"[sky] {item['id']} {res}: scale {scale:.4f} (physical {phys_mean:.4f} / photo {stats_mean:.4f}), "
          f"turned {math.degrees(rot):.1f} deg, its sun {math.degrees((v_sun - 0.5) * math.pi):.1f} deg up")

    nodes, links = tree.nodes, tree.links
    coords = nodes.new("ShaderNodeTexCoord")
    mapping = nodes.new("ShaderNodeMapping")
    mapping.vector_type = 'POINT'
    mapping.inputs["Rotation"].default_value = (0.0, 0.0, rot)
    links.new(coords.outputs["Generated"], mapping.inputs["Vector"])
    env = nodes.new("ShaderNodeTexEnvironment")
    env.image = image
    env.interpolation = 'Cubic'
    links.new(mapping.outputs["Vector"], env.inputs["Vector"])

    # clamp its own sun: scale each pixel down to at most `clamp` times the band mean
    lum = nodes.new("ShaderNodeRGBToBW")
    links.new(env.outputs["Color"], lum.inputs["Color"])
    ceiling = float(spec.get("clamp", 25.0)) * stats_mean
    ratio = nodes.new("ShaderNodeMath")
    ratio.operation = 'DIVIDE'
    ratio.inputs[0].default_value = ceiling
    links.new(lum.outputs["Val"], ratio.inputs[1])
    capped = nodes.new("ShaderNodeMath")
    capped.operation = 'MINIMUM'
    capped.inputs[1].default_value = 1.0
    links.new(ratio.outputs[0], capped.inputs[0])
    gain = nodes.new("ShaderNodeMath")
    gain.operation = 'MULTIPLY'
    gain.inputs[1].default_value = scale
    links.new(capped.outputs[0], gain.inputs[0])
    photo = nodes.new("ShaderNodeVectorMath")
    photo.operation = 'SCALE'
    links.new(env.outputs["Color"], photo.inputs[0])
    links.new(gain.outputs[0], photo.inputs["Scale"])

    # the physical sky without its disc, and a smooth blend into it near the horizon
    plain = nodes.new("ShaderNodeTexSky")
    for key, value in settings.items():
        setattr(plain, key, value)
    plain.sun_disc = False
    split = nodes.new("ShaderNodeSeparateXYZ")
    links.new(coords.outputs["Generated"], split.inputs[0])
    lo, hi = spec.get("blend", (1.0, 8.0))
    fade = nodes.new("ShaderNodeMapRange")
    fade.interpolation_type = 'SMOOTHSTEP'
    fade.inputs["From Min"].default_value = math.sin(math.radians(lo))
    fade.inputs["From Max"].default_value = math.sin(math.radians(hi))
    links.new(split.outputs["Z"], fade.inputs["Value"])
    mix = nodes.new("ShaderNodeMix")
    mix.data_type = 'RGBA'
    colour_in = [socket for socket in mix.inputs if socket.type == 'RGBA']
    links.new(fade.outputs["Result"], mix.inputs["Factor"])
    links.new(plain.outputs["Color"], colour_in[0])
    links.new(photo.outputs["Vector"], colour_in[1])
    seen = [socket for socket in mix.outputs if socket.type == 'RGBA'][0]
    if sky.sun_disc:                       # the disc that lights the scene, seen where it is
        disc = nodes.new("ShaderNodeVectorMath")
        disc.operation = 'SUBTRACT'
        links.new(sky.outputs["Color"], disc.inputs[0])
        links.new(plain.outputs["Color"], disc.inputs[1])
        total = nodes.new("ShaderNodeVectorMath")
        total.operation = 'ADD'
        links.new(seen, total.inputs[0])
        links.new(disc.outputs["Vector"], total.inputs[1])
        seen = total.outputs["Vector"]

    camera_bg = nodes.new("ShaderNodeBackground")
    camera_bg.inputs["Strength"].default_value = background.inputs["Strength"].default_value
    links.new(seen, camera_bg.inputs["Color"])
    path_node = nodes.new("ShaderNodeLightPath")
    either = nodes.new("ShaderNodeMath")
    either.operation = 'MAXIMUM'
    links.new(path_node.outputs["Is Camera Ray"], either.inputs[0])
    links.new(path_node.outputs["Is Glossy Ray"], either.inputs[1])
    shader = nodes.new("ShaderNodeMixShader")
    links.new(either.outputs[0], shader.inputs["Fac"])
    links.new(background.outputs["Background"], shader.inputs[1])
    links.new(camera_bg.outputs["Background"], shader.inputs[2])
    links.new(shader.outputs["Shader"], output.inputs["Surface"])


def probe(out_dir, sky_id="rocky_ridge_puresky", elevation=14.0, azimuth=70.8):
    """Check the rotation on the farm: render two small panoramas, one of the physical sky with
    its disc and one of the turned HDRI, and print where the brightest pixel of each falls.
    studio/farm/run '$BLENDER --background --factory-startup --python-expr "import sys; sys.path.insert(0, \\"studio\\"); from alexandria.look import sky; sky.probe(\\"$OUT\\")"'
    """
    import numpy
    from .. import lib
    from ..config import D
    from . import light
    for obj in list(bpy.data.objects):          # the factory scene's cube would hide the sky
        bpy.data.objects.remove(obj)
    item = entry(sky_id)
    _, u_sun, _ = hdri_stats(item)
    to_sun = lib.sun_vector(elevation, azimuth, D.site.hall_axis_azimuth)
    results = {}
    for name in ("physical", "photo"):
        scene = bpy.context.scene
        world = bpy.data.worlds.new(f"AX_{name}")
        scene.world = world
        _use_nodes(world)
        nodes, links = world.node_tree.nodes, world.node_tree.links
        nodes.clear()
        out = nodes.new("ShaderNodeOutputWorld")
        bg = nodes.new("ShaderNodeBackground")
        if name == "physical":
            src = nodes.new("ShaderNodeTexSky")
            for kind in ("MULTIPLE_SCATTERING", "SINGLE_SCATTERING", "NISHITA"):
                try:
                    src.sky_type = kind
                    break
                except TypeError:
                    continue
            src.sun_disc = True
            src.sun_elevation = math.radians(elevation)
            src.sun_rotation = (light.SKY_ROTATION_SIGN * math.atan2(to_sun.x, to_sun.y)
                                + light.SKY_ROTATION_OFFSET) % (2 * math.pi)
            links.new(src.outputs[0], bg.inputs["Color"])
        else:
            coords = nodes.new("ShaderNodeTexCoord")
            mapping = nodes.new("ShaderNodeMapping")
            mapping.inputs["Rotation"].default_value = (0.0, 0.0, rotation(u_sun, to_sun))
            links.new(coords.outputs["Generated"], mapping.inputs["Vector"])
            src = nodes.new("ShaderNodeTexEnvironment")
            src.image = bpy.data.images.load(str(fetch(item, STATS_RES)))
            links.new(mapping.outputs["Vector"], src.inputs["Vector"])
            links.new(src.outputs["Color"], bg.inputs["Color"])
        links.new(bg.outputs[0], out.inputs["Surface"])
        cam_data = bpy.data.cameras.new("AX_probe")
        cam_data.type = 'PANO'
        for owner in (cam_data, getattr(cam_data, "cycles", None)):
            if owner is not None and hasattr(owner, "panorama_type"):
                owner.panorama_type = 'EQUIRECTANGULAR'
        cam = bpy.data.objects.new("AX_probe", cam_data)
        cam.rotation_euler = (math.pi / 2, 0.0, 0.0)
        scene.collection.objects.link(cam)
        scene.camera = cam
        scene.render.engine = "CYCLES"
        scene.cycles.device = "CPU"
        scene.cycles.samples = 8
        scene.render.resolution_x, scene.render.resolution_y = 720, 360
        scene.render.image_settings.file_format = 'OPEN_EXR'
        path = os.path.join(out_dir, f"probe_{name}.exr")
        scene.render.filepath = path
        bpy.ops.render.render(write_still=True)
        image = bpy.data.images.load(path)
        rgb = _pixels(image)
        lum = rgb @ numpy.array([0.2126, 0.7152, 0.0722], dtype=numpy.float32)
        r, c = numpy.unravel_index(int(numpy.argmax(lum)), lum.shape)
        results[name] = (c / lum.shape[1] * 360.0, (r + 0.5) / lum.shape[0] * 180.0 - 90.0)
        print(f"[probe] {name}: brightest at column {c} ({results[name][0]:.1f} deg), "
              f"elevation {results[name][1]:.1f} deg")
        scene.collection.objects.unlink(cam)
    gap = (results["photo"][0] - results["physical"][0] + 180.0) % 360.0 - 180.0
    print(f"[probe] the photographed sun is {gap:+.1f} deg of azimuth from the lamp's (want 0)")
