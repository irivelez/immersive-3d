"""The sea of the Great Harbour: a spectral ocean on a mesh graded around the camera.

Owner: the harbour session.

The surface is a sum of three wave fields synthesised by inverse FFT from wave spectra:
a long low swell from the open sea (wavelengths of about 40 to 150 m), a short wind chop
(peak near 4 m) and wavelets (peak near 0.5 m). Each field tiles, and each is sampled on
its own rotated axes, so no repeat lines up with another or with the frame. The swell
dies inside the harbour mouth, which the breakwaters shelter; the chop and the wavelets
stay. The fields are evaluated in numpy at the vertices of one mesh: rings around the
camera, a few centimetres apart where the water is close and tens of metres apart at
the horizon, dense across the field of view and sparse behind. Fields the mesh can no
longer carry fade out with distance, and the material's roughness takes over. Beyond
3 km the surface follows the curvature of the earth, so the horizon dips as it does.

Physics, not evidence: the wave statistics follow the usual ocean spectra (Phillips,
with a narrow band for the swell); slopes near 8 to 12 degrees match a light morning
breeze (Cox and Munk). How much swell the harbour lets in is our invention.
"""
import math

import bpy
import numpy as np

from .. import lib, materials
from ..config import D

EARTH_RADIUS = 6371000.0

# (tile size m, grid, peak wavelength m, shortest m, longest m, directional power,
#  propagation azimuth in the hall frame (deg from +Y towards +X), choppiness, axis rotation deg)
SWELL = dict(size=2048.0, n=512, peak=85.0, short=28.0, long=200.0, power=24.0, heading=12.0,
             chop=0.35, rotate=7.0, seed=11)
# wind chop from the morning north-westerly: a fetch-limited JONSWAP spectrum whose
# directional spread widens away from the peak (Hasselmann), so the short waves cross the
# long ones instead of lining up in ridges
CHOP = dict(size=96.0, n=512, peak=4.2, short=0.9, long=24.0, power=6.0, heading=-28.0,
            chop=0.8, rotate=33.0, seed=23, spectrum="jonswap", spread_peak=8.0)
RIPPLE = dict(size=12.0, n=512, peak=0.55, short=0.07, long=2.4, power=3.0, heading=-40.0,
              chop=0.7, rotate=71.0, seed=37, spectrum="jonswap", spread_peak=4.0)

# RMS heights in metres, outside the harbour and inside it. A light dawn breeze: the chop
# is half what a working afternoon would raise, so the near water does not dwarf the ships.
RMS = {"swell": (0.24, 0.035), "chop": (0.034, 0.024), "ripple": (0.010, 0.009)}

# Mesh density per detail level: segments across the field of view, segments behind,
# radial growth per ring near the camera, smallest ring step (m).
DENSITY = {
    0: dict(front=420, back=60, growth=0.020, step=0.05),
    1: dict(front=900, back=110, growth=0.0100, step=0.025),
    2: dict(front=1300, back=150, growth=0.0068, step=0.015),
}


def _field(spec, t=0.0):
    """Height and horizontal displacement tiles, normalised to unit RMS height.

    `t` in seconds advances every component by deep-water dispersion (w^2 = g k), so a
    sequence of builds animates the sea; t = 0 gives the still exactly.
    """
    n, size = spec["n"], spec["size"]
    rng = np.random.default_rng(spec["seed"])
    k1 = 2.0 * np.pi * np.fft.fftfreq(n, d=size / n)
    kx, ky = np.meshgrid(k1, k1, indexing="xy")      # tile[row=y, col=x]
    k = np.hypot(kx, ky)
    k[0, 0] = 1.0
    kp = 2.0 * np.pi / spec["peak"]
    heading = math.radians(spec["heading"])
    # hall frame: heading measured from +Y towards +X
    hx, hy = math.sin(heading), math.cos(heading)
    cos_t = np.clip((kx * hx + ky * hy) / k, -1.0, 1.0)
    if spec.get("spectrum") == "jonswap":
        # JONSWAP in frequency (gamma 3.3), carried to wavenumber by deep-water dispersion
        # w^2 = g k; F(k) = S(w) dw/dk / k for the two-dimensional grid
        g = 9.81
        w = np.sqrt(g * k)
        wp = math.sqrt(g * kp)
        sigma = np.where(w <= wp, 0.07, 0.09)
        peak = np.exp(-((w - wp) ** 2) / (2.0 * sigma ** 2 * wp ** 2))
        S = w ** -5.0 * np.exp(-1.25 * (wp / w) ** 4) * 3.3 ** peak
        power = S * (g / (2.0 * w)) / k
        # cos^2s(theta/2) spreading with s falling away from the peak on both sides
        s_ = spec["spread_peak"] * np.where(w <= wp, (w / wp) ** 5.0, (w / wp) ** -2.5)
        s_ = np.maximum(s_, 0.6)
        half_angle = np.sqrt(np.clip((1.0 + cos_t) / 2.0, 0.0, 1.0))      # cos(theta / 2)
        spread = half_angle ** (2.0 * s_)
    else:
        # Phillips-like shape with its peak at kp
        L = 1.0 / (kp * math.sqrt(2.0))
        power = np.exp(-1.0 / (k * L) ** 2) / k ** 4
        spread = np.abs(cos_t) ** spec["power"]
        spread[cos_t < 0] *= 0.15
    # cut below the shortest and above the longest wave
    power *= np.exp(-(k * spec["short"] / (2.0 * np.pi)) ** 2 * 4.0)
    power[k < 2.0 * np.pi / spec["long"]] = 0.0
    power *= spread
    power[0, 0] = 0.0
    amp = np.sqrt(power / 2.0)
    h0 = (rng.standard_normal((n, n)) + 1j * rng.standard_normal((n, n))) * amp
    if t:
        h0 = h0 * np.exp(-1j * np.sqrt(9.81 * k) * t)
    height = np.real(np.fft.ifft2(h0))
    dx = np.real(np.fft.ifft2(-1j * kx / k * h0))
    dy = np.real(np.fft.ifft2(-1j * ky / k * h0))
    scale = 1.0 / max(float(np.sqrt(np.mean(height ** 2))), 1e-12)
    chop = spec["chop"]
    return (height * scale).astype(np.float32), (dx * scale * chop).astype(np.float32), \
        (dy * scale * chop).astype(np.float32)


def _sample(tiles, spec, x, y):
    """Bilinear lookup of periodic tiles at world (x, y), on the field's own rotated axes."""
    n, size = spec["n"], spec["size"]
    a = math.radians(spec["rotate"])
    ca, sa = math.cos(a), math.sin(a)
    u = (ca * x + sa * y) / size
    v = (-sa * x + ca * y) / size
    fu = (u - np.floor(u)) * n
    fv = (v - np.floor(v)) * n
    i0 = np.floor(fu).astype(np.int64)
    j0 = np.floor(fv).astype(np.int64)
    tu = (fu - i0).astype(np.float32)
    tv = (fv - j0).astype(np.float32)
    i0 %= n
    j0 %= n
    i1 = (i0 + 1) % n
    j1 = (j0 + 1) % n
    out = []
    for tile in tiles:
        top = tile[j0, i0] * (1 - tu) + tile[j0, i1] * tu
        bottom = tile[j1, i0] * (1 - tu) + tile[j1, i1] * tu
        out.append(top * (1 - tv) + bottom * tv)
    h, du, dv = out
    # displacement was computed in the field's axes; turn it back to world axes
    return h, ca * du - sa * dv, sa * du + ca * dv


def _smoothstep(e0, e1, x):
    t = np.clip((x - e0) / (e1 - e0), 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


def shelter(x, y, at):
    """1 inside the Great Harbour (sheltered from the swell), 0 on the open sea."""
    mouth = _smoothstep(at.quay - 1500.0, at.quay - 1150.0, y)
    east = _smoothstep(-1250.0, -900.0, x)
    west = 1.0 - _smoothstep(1500.0, 1800.0, x)
    return mouth * east * west


def _angles(yaw, half, front, back):
    """Ring angles: `front` segments over yaw +/- half, `back` over the rest of the circle."""
    a0, a1 = yaw - half, yaw + half
    f = np.linspace(a0, a1, front, endpoint=False)
    b = np.linspace(a1, a0 + 2.0 * math.pi, back, endpoint=False)
    return np.concatenate([f, b])


def _radii(r0, r_max, growth, step):
    """Ring radii: step grows with distance; past 600 m it grows faster still."""
    radii = [r0]
    r = r0
    far = 600.0
    while r < r_max:
        g = growth if r < far else min(growth * r / far, 0.08)
        r = r + max(step, g * r)
        radii.append(min(r, r_max))
    return np.array(radii, dtype=np.float64)


def grid_mesh(name, co, rows, cols, material=None):
    """A mesh from a (rows * cols, 3) vertex array laid out ring by ring; rings close."""
    i = np.arange(rows - 1, dtype=np.int64)[:, None]
    j = np.arange(cols, dtype=np.int64)[None, :]
    j1 = (j + 1) % cols
    quads = np.stack([i * cols + j, i * cols + j1, (i + 1) * cols + j1, (i + 1) * cols + j], axis=-1)
    quads = quads.reshape(-1, 4)
    mesh = bpy.data.meshes.new(name)
    mesh.vertices.add(len(co))
    mesh.vertices.foreach_set("co", np.ascontiguousarray(co, dtype=np.float32).ravel())
    count = len(quads)
    mesh.loops.add(count * 4)
    mesh.loops.foreach_set("vertex_index", quads.ravel().astype(np.int32))
    mesh.polygons.add(count)
    mesh.polygons.foreach_set("loop_start", np.arange(0, count * 4, 4, dtype=np.int32))
    try:
        mesh.polygons.foreach_set("loop_total", np.full(count, 4, dtype=np.int32))
    except (AttributeError, TypeError, RuntimeError):
        pass
    mesh.update(calc_edges=True)
    try:
        mesh.shade_smooth()
    except AttributeError:
        mesh.polygons.foreach_set("use_smooth", np.ones(count, dtype=bool))
    if material is not None:
        mesh.materials.append(material)
    return mesh


def sea_material():
    """The harbour's water: the library's sea_water body with a finer, glossier surface.

    IOR 1.333 over an absorbing, faintly scattering body (as the materials team's
    sea_water). The surface is glossier (roughness 0.02 near the camera to 0.06 past
    400 m) and carries two scales of capillary ripple the mesh cannot, 3 to 6 cm and 12 to
    30 cm, crossing each other, faded out with distance where the roughness takes over.
    Built here until the materials team folds it into sea_water.
    """
    material = bpy.data.materials.get("hb_sea_water")
    if material is not None:
        return material
    from ..materials.nodes import G
    material = bpy.data.materials.new("hb_sea_water")
    g = G(material)
    w = g.world()
    dist = g.node("ShaderNodeCameraData").outputs["View Distance"]
    near = g.sub(1.0, g.smooth(25.0, 160.0, dist))
    far = g.smooth(20.0, 400.0, dist)
    capillary = g.mul(g.noise(g.vmul(w, (17.0, 23.0, 17.0)), 1.0, detail=3.0, rough=0.55), near)
    wavelets = g.mul(g.noise(g.vmul(w, (3.6, 5.1, 3.6)), 1.0, detail=2.0, rough=0.5), near)
    normal = g.bump(wavelets, 0.015)
    normal = g.bump(capillary, 0.005, normal=normal)
    bsdf = g.node("ShaderNodeBsdfPrincipled")
    g.set(bsdf, "Base Color", (1.0, 1.0, 1.0))
    g.set(bsdf, "Roughness", g.madd(far, 0.04, 0.02))
    g.set(bsdf, "IOR", 1.333)
    g.set(bsdf, ("Transmission Weight", "Transmission"), 1.0)
    g.set(bsdf, "Normal", normal)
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
    return material


def build(ctx, coll, at):
    """Build the sea around the shot's camera. Returns the object."""
    site = D.site
    cam = ctx.shot.camera
    cx, cy, cz = (float(v) for v in cam.pos)
    lx, ly, _ = (float(v) for v in cam.look_at)
    yaw = math.atan2(lx - cx, ly - cy)
    density = DENSITY[max(0, min(2, int(ctx.detail)))]
    if cam.get("projection") == "equirect" or cam.get("focal") is None:
        # a panorama sees all round: a still's segments, front and back, spread evenly round it
        theta = np.linspace(yaw - math.pi, yaw + math.pi, density["front"] + density["back"],
                            endpoint=False)
    else:
        hfov = 2.0 * math.atan(18.0 / float(cam.focal))
        half = min(hfov / 2.0 + math.radians(28.0), math.radians(150.0))
        theta = _angles(yaw, half, density["front"], density["back"])
    radii = _radii(2.0, 26000.0, density["growth"], density["step"])
    rr, tt = np.meshgrid(radii, theta, indexing="ij")
    x = cx + rr * np.sin(tt)
    y = cy + rr * np.cos(tt)
    x = x.ravel()
    y = y.ravel()
    r = rr.ravel()

    t = float(ctx.get("time", 0.0) or 0.0)            # seconds, for film frames
    inside = shelter(x, y, at)
    z = np.zeros_like(x)
    dx = np.zeros_like(x)
    dy = np.zeros_like(x)
    layers = (
        ("swell", SWELL, 1.0 - _smoothstep(2500.0, 9000.0, r)),
        ("chop", CHOP, 1.0 - _smoothstep(450.0, 1400.0, r)),
        ("ripple", RIPPLE, 1.0 - _smoothstep(22.0, 75.0, r)),
    )
    for key, spec, fade in layers:
        if ctx.detail == 0 and key == "ripple":
            continue
        tiles = _field(spec, t)
        h, ddx, ddy = _sample(tiles, spec, x, y)
        outside_rms, inside_rms = RMS[key]
        amp = (outside_rms + (inside_rms - outside_rms) * inside) * fade
        z += h * amp
        dx += ddx * amp
        dy += ddy * amp

    # the earth's curvature, only far out so the harbour itself stays level
    far = np.maximum(r - 3000.0, 0.0)
    z -= far * far / (2.0 * EARTH_RADIUS)

    co = np.stack([x + dx, y + dy, site.sea_level + z], axis=-1)
    mesh = grid_mesh("harbour_sea", co, len(radii), len(theta), sea_material())
    obj = lib.add("harbour_sea", mesh, coll)
    print(f"[harbour] sea: {len(radii)} rings x {len(theta)} segments, "
          f"{2 * (len(radii) - 1) * len(theta) / 1e6:.2f} M triangles")
    return obj


def mist(ctx, coll, at):
    """A thin sea mist lying on the water at dawn, in banks a few hundred metres across.

    A scattering volume from the sea surface up to 20 m whose density, `shot.mist` per
    metre at the water, halves every `mist_height` x 0.69 m of height (default 3 m scale
    height), so hulls and the waterline soften with distance while the city and the
    tower above stand clear. Only built in presets that render volumes.
    """
    shot = ctx.shot
    sea = D.site.sea_level
    cam = shot.camera
    cx, cy, _ = (float(v) for v in cam.pos)
    reach = 4500.0
    mesh = lib.Boxes().add(cx - reach, cx + reach, cy - reach, cy + reach, sea - 1.0, sea + 20.0).mesh("hb_mist")
    material = bpy.data.materials.new("hb_mist")
    try:
        material.use_nodes = True
    except Exception:
        pass
    nodes, links = material.node_tree.nodes, material.node_tree.links
    nodes.clear()
    out = nodes.new("ShaderNodeOutputMaterial")
    scatter = nodes.new("ShaderNodeVolumeScatter")
    scatter.inputs["Color"].default_value = (0.90, 0.92, 0.95, 1.0)
    scatter.inputs["Anisotropy"].default_value = 0.45
    coords = nodes.new("ShaderNodeTexCoord")
    split = nodes.new("ShaderNodeSeparateXYZ")
    links.new(coords.outputs["Object"], split.inputs[0])
    # height above the water, scaled: exp(-(z - sea) / H)
    height = nodes.new("ShaderNodeMath")
    height.operation = 'SUBTRACT'
    links.new(split.outputs["Z"], height.inputs[0])
    height.inputs[1].default_value = sea
    scaled = nodes.new("ShaderNodeMath")
    scaled.operation = 'MULTIPLY'
    links.new(height.outputs[0], scaled.inputs[0])
    scaled.inputs[1].default_value = -1.0 / float(shot.get("mist_height", 3.0))
    fall = nodes.new("ShaderNodeMath")
    fall.operation = 'EXPONENT'
    links.new(scaled.outputs[0], fall.inputs[0])
    # banks: flat noise in plan, a few hundred metres across
    flat = nodes.new("ShaderNodeMapping")
    flat.inputs["Scale"].default_value = (1.0, 1.6, 0.0)
    links.new(coords.outputs["Object"], flat.inputs["Vector"])
    noise = nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 0.0035
    noise.inputs["Detail"].default_value = 4.0
    noise.inputs["Roughness"].default_value = 0.55
    links.new(flat.outputs["Vector"], noise.inputs["Vector"])
    banks = nodes.new("ShaderNodeMapRange")
    banks.inputs["From Min"].default_value = 0.32
    banks.inputs["From Max"].default_value = 0.68
    banks.inputs["To Min"].default_value = 0.25
    banks.inputs["To Max"].default_value = 1.75
    links.new(noise.outputs["Fac"], banks.inputs["Value"])
    a = nodes.new("ShaderNodeMath")
    a.operation = 'MULTIPLY'
    links.new(fall.outputs[0], a.inputs[0])
    links.new(banks.outputs["Result"], a.inputs[1])
    b = nodes.new("ShaderNodeMath")
    b.operation = 'MULTIPLY'
    links.new(a.outputs[0], b.inputs[0])
    b.inputs[1].default_value = float(shot.mist)
    links.new(b.outputs[0], scatter.inputs["Density"])
    links.new(scatter.outputs[0], out.inputs["Volume"])
    mesh.materials.append(material)
    obj = lib.add("hb_mist", mesh, coll)
    obj.display_type = 'WIRE'
    return obj
