"""The arrival film: build a segment's world exactly as studio/scripts/render builds its shot,
then render a range of its frames with the moving camera and exposure of
studio/film/arrival.json, one Cycles render per frame with persistent data.

On the farm, one chunk of frames per job. Frames are numbered from the film's first frame
(timeline.json gives each segment's range):

    studio/farm/run '( flock 7; python3 studio/scripts/fetch_assets.py --preset review ) \
      7>/workspace/jobs/fetch.lock; $BLENDER --background --factory-startup --threads 8 \
      --python-exit-code 1 --python studio/scripts/film.py -- --segment walk --frames 192-287 --out $OUT'

Each frame lands in OUT/arrival_NNNN.jpg, finished by look/finish like a still (glow,
fringe, vignette and grain, the grain drawn afresh every frame). OUT/film-SEGMENT-A-B.json
records the settings and the seconds every frame took.

Without Blender it checks the sequence and prints the moves (no rendering):

    python3 studio/scripts/film.py --check              # every segment: path, speed, tilt, lens, exposure
    python3 studio/scripts/film.py --plan steps         # one line per frame of a segment
"""
import argparse
import json
import math
import pathlib
import random
import sys
import time

STUDIO = pathlib.Path(__file__).resolve().parents[1]
FILM = STUDIO / "film"
SEQUENCE = FILM / "arrival.json"
TIMELINE = FILM / "timeline.json"


# -- small vector and matrix helpers (plain Python, so --check runs without Blender) ------
def vadd(a, b):
    return [x + y for x, y in zip(a, b)]


def vsub(a, b):
    return [x - y for x, y in zip(a, b)]


def vmul(a, s):
    return [x * s for x in a]


def dot(a, b):
    return sum(x * y for x, y in zip(a, b))


def cross(a, b):
    return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]


def unit(a):
    n = math.sqrt(dot(a, a))
    return [x / n for x in a] if n > 0 else list(a)


def matmul(a, b):
    return [[sum(a[i][k] * b[k][j] for k in range(3)) for j in range(3)] for i in range(3)]


def matvec(m, v):
    return [dot(row, v) for row in m]


def rotation(axis, angle):
    """3 x 3 rotation about a unit axis (right-handed), Rodrigues."""
    x, y, z = unit(axis)
    c, s = math.cos(angle), math.sin(angle)
    k = 1.0 - c
    return [[c + x * x * k, x * y * k - z * s, x * z * k + y * s],
            [y * x * k + z * s, c + y * y * k, y * z * k - x * s],
            [z * x * k - y * s, z * y * k + x * s, c + z * z * k]]


def columns(x, y, z):
    return [[x[0], y[0], z[0]], [x[1], y[1], z[1]], [x[2], y[2], z[2]]]


# -- keyed tracks -------------------------------------------------------------------------
class Track:
    """A number or a vector keyed at times and joined by cubic Hermite curves.

    Tangents are Catmull-Rom (each key moves towards its neighbours), so a path through
    several keys has no corners and no stops. At the two ends `ease` sets how much of the
    natural speed is kept: 0 enters or leaves at full speed (a move already under way
    when the cut comes), 1 starts or stops from rest. A key may give its own velocity
    ("vel" for the position, "look_vel" for the target), which is how two segments joined
    by a hidden cut are made to move at the same speed across it.
    """

    def __init__(self, times, values, ease=(0.0, 0.0), velocities=None):
        self.t = list(times)
        self.v = [list(v) if isinstance(v, (list, tuple)) else [float(v)] for v in values]
        self.scalar = not isinstance(values[0], (list, tuple))
        n = len(self.t)
        vel = list(velocities) if velocities else [None] * n
        self.m = []
        for i in range(n):
            if vel[i] is not None:
                given = vel[i]
                self.m.append(list(given) if isinstance(given, (list, tuple)) else [float(given)])
            elif n == 1:
                self.m.append([0.0] * len(self.v[0]))
            elif i == 0:
                self.m.append(vmul(vsub(self.v[1], self.v[0]), (1.0 - ease[0]) / (self.t[1] - self.t[0])))
            elif i == n - 1:
                self.m.append(vmul(vsub(self.v[-1], self.v[-2]), (1.0 - ease[1]) / (self.t[-1] - self.t[-2])))
            else:
                self.m.append(vmul(vsub(self.v[i + 1], self.v[i - 1]), 1.0 / (self.t[i + 1] - self.t[i - 1])))

    def __call__(self, t):
        ts = self.t
        if len(ts) == 1 or t <= ts[0]:
            out = self.v[0]
        elif t >= ts[-1]:
            out = self.v[-1]
        else:
            i = max(k for k in range(len(ts) - 1) if ts[k] <= t)
            h = ts[i + 1] - ts[i]
            s = (t - ts[i]) / h
            h00, h10 = 2 * s ** 3 - 3 * s ** 2 + 1, s ** 3 - 2 * s ** 2 + s
            h01, h11 = -2 * s ** 3 + 3 * s ** 2, s ** 3 - s ** 2
            out = [h00 * a + h10 * h * ma + h01 * b + h11 * h * mb
                   for a, b, ma, mb in zip(self.v[i], self.v[i + 1], self.m[i], self.m[i + 1])]
        return out[0] if self.scalar else list(out)


def steps(keys, t):
    """Piecewise smoothstep through [[t, value], ...]: each change eases in and out."""
    if not keys:
        return 0.0
    if t <= keys[0][0]:
        return float(keys[0][1])
    for (t0, a), (t1, b) in zip(keys, keys[1:]):
        if t <= t1:
            s = (t - t0) / (t1 - t0) if t1 > t0 else 1.0
            return a + (b - a) * s * s * (3.0 - 2.0 * s)
    return float(keys[-1][1])


def wobble(t, seed, freqs=(0.083, 0.157, 0.271, 0.413)):
    """A smooth, irregular signal in [-1, 1]: a few slow sines at unrelated rates."""
    rng = random.Random(seed)
    weights = (1.0, 0.55, 0.3, 0.15)
    total = sum(weights)
    return sum(w * math.sin(2.0 * math.pi * f * t + rng.uniform(0.0, 2.0 * math.pi))
               for w, f in zip(weights, freqs)) / total


# -- the sequence -------------------------------------------------------------------------
def load():
    sequence = json.loads(SEQUENCE.read_text())
    timeline = json.loads(TIMELINE.read_text())
    return sequence, timeline


def segment_of(sequence, timeline, name):
    times = {s["name"]: s for s in timeline["segments"]}
    if name not in times or name not in sequence["segments"]:
        raise SystemExit(f"unknown segment {name!r}; segments: {[s['name'] for s in timeline['segments']]}")
    return times[name], sequence["segments"][name]


class Move:
    """Where the camera is, where it looks and how it is exposed, at a time in a segment."""

    def __init__(self, spec, duration, fps):
        self.spec = spec
        self.duration = duration
        self.fps = fps
        keys = spec["keys"]
        times = [float(k["t"]) for k in keys]
        if abs(times[0]) > 1e-6 or abs(times[-1] - duration) > 1e-6:
            raise SystemExit(f"keys must run from 0 to {duration} s, not {times[0]} to {times[-1]}")
        ease = spec.get("ease", [0.0, 0.0])
        look_ease = spec.get("look_ease", ease)
        lens = spec.get("lens", {})
        self.pos = Track(times, [k["pos"] for k in keys], ease, [k.get("vel") for k in keys])
        self.look = Track(times, [k["look_at"] for k in keys], look_ease, [k.get("look_vel") for k in keys])
        focal = []
        for k in keys:
            focal.append(float(k.get("focal", focal[-1] if focal else lens.get("focal", 24.0))))
        self.focal = Track(times, focal, look_ease)
        self.exposure = spec.get("exposure", {}).get("keys", [])
        self.drift = spec.get("drift", {})
        self.sway = spec.get("sway", {})
        self.ship = spec.get("ship", {})
        self.seed = int(spec.get("seed", 1))

    def swell(self, t):
        """The ship's roll and pitch (radians) and heave (m)."""
        ship = self.ship
        if not ship:
            return 0.0, 0.0, 0.0
        period = float(ship.get("period", 7.0))
        w = 2.0 * math.pi / period
        roll = math.radians(ship.get("roll", 0.0)) * (0.8 * math.sin(w * t + 0.7) + 0.2 * math.sin(2.3 * w * t + 2.1))
        pitch = math.radians(ship.get("pitch", 0.0)) * (0.8 * math.sin(1.37 * w * t + 2.6) + 0.2 * math.sin(3.1 * w * t))
        heave = float(ship.get("heave", 0.0)) * math.sin(0.93 * w * t + 1.3)
        return roll, pitch, heave

    def heading(self, t):
        f = vsub(self.look(t), self.pos(t))
        return math.atan2(f[0], f[1])

    def swell_world(self, t, heading):
        """The swell as a rotation in world axes, about the ship's own axes for this heading."""
        roll, pitch, _ = self.swell(t)
        if roll == 0.0 and pitch == 0.0:
            return [[1.0, 0.0, 0.0], [0.0, 1.0, 0.0], [0.0, 0.0, 1.0]]
        forward = [math.sin(heading), math.cos(heading), 0.0]
        starboard = [math.cos(heading), -math.sin(heading), 0.0]
        return matmul(rotation(forward, roll), rotation(starboard, pitch))

    def at(self, t):
        """The camera at time t (seconds into the segment): position, 3 x 3 rotation whose
        columns are the camera's right, up and back axes, focal length and exposure offset."""
        pos = self.pos(t)
        look = self.look(t)
        forward = unit(vsub(look, pos))
        right = unit(cross(forward, [0.0, 0.0, 1.0]))
        up = cross(right, forward)
        rot = columns(right, up, vmul(forward, -1.0))
        # walking: a little side to side at half the step rate, a little up and down at it
        sway = self.sway
        if sway:
            cadence = float(sway.get("cadence", 1.8))
            pos = vadd(pos, vmul(right, float(sway.get("side", 0.0)) * math.sin(math.pi * cadence * t + 0.4)))
            pos = vadd(pos, [0.0, 0.0, float(sway.get("bob", 0.0)) * math.sin(2.0 * math.pi * cadence * t + 1.1)])
        # on a ship: the deck rolls, pitches and heaves under the camera
        if self.ship:
            _, _, heave = self.swell(t)
            pos = vadd(pos, [0.0, 0.0, heave])
            rot = matmul(self.swell_world(t, self.heading(t)), rot)
        # hand-held: pan, tilt and roll drift by a fraction of a degree
        drift = self.drift
        if drift:
            pan = math.radians(float(drift.get("pan", 0.0))) * wobble(t, self.seed * 3 + 1)
            tilt = math.radians(float(drift.get("tilt", 0.0))) * wobble(t, self.seed * 3 + 2)
            roll = math.radians(float(drift.get("roll", 0.0))) * wobble(t, self.seed * 3 + 3)
            local = matmul(matmul(rotation([0, 1, 0], pan), rotation([1, 0, 0], tilt)), rotation([0, 0, 1], roll))
            rot = matmul(rot, local)
        return pos, rot, self.focal(t), steps(self.exposure, t)

    def ship_frame(self, t, heading, still=False):
        """The ship as a rigid frame (rotation, origin at the eye) that carries the deck with
        the camera. `still` leaves out the swell: the deck is built on a level sea."""
        yaw = rotation([0.0, 0.0, 1.0], -heading)
        if still:
            return yaw, self.pos(t)
        _, _, heave = self.swell(t)
        return matmul(self.swell_world(t, heading), yaw), vadd(self.pos(t), [0.0, 0.0, heave])


def describe(rot):
    """Heading (deg from +Y towards +X), tilt (deg up) and roll (deg) of a camera rotation."""
    back = [rot[0][2], rot[1][2], rot[2][2]]
    forward = vmul(back, -1.0)
    up = [rot[0][1], rot[1][1], rot[2][1]]
    heading = math.degrees(math.atan2(forward[0], forward[1]))
    tilt = math.degrees(math.asin(max(-1.0, min(1.0, forward[2]))))
    level_right = unit(cross(forward, [0.0, 0.0, 1.0]))
    level_up = cross(level_right, forward)
    roll = math.degrees(math.atan2(dot(up, level_right), dot(up, level_up)))
    return heading, tilt, roll


def check(sequence, timeline, only=None, plan=False):
    fps = timeline["fps"]
    names = [s["name"] for s in timeline["segments"]]
    shots = json.loads((STUDIO / "shots" / "shots.json").read_text())
    total = 0.0
    for seg in timeline["segments"]:
        name = seg["name"]
        if only and name != only:
            continue
        spec = sequence["segments"].get(name)
        if spec is None:
            raise SystemExit(f"timeline segment {name!r} has no entry in arrival.json")
        if spec["shot"] not in shots:
            raise SystemExit(f"segment {name!r}: shot {spec['shot']!r} is not in shots.json")
        if seg["frames"] != [round(seg["start"] * fps), round(seg["end"] * fps)]:
            raise SystemExit(f"segment {name!r}: frames {seg['frames']} do not match its times")
        duration = seg["end"] - seg["start"]
        total += duration
        lead = float(spec.get("from", 0.0))          # seconds of the move cut away before the segment
        move = Move(spec, lead + duration, fps)
        frames = range(seg["frames"][0], seg["frames"][1])
        speeds, tilts, length, last = [], [], 0.0, None
        rows = []
        for f in frames:
            t = lead + f / fps - seg["start"]
            pos, rot, focal, ev = move.at(t)
            heading, tilt, roll = describe(rot)
            if last is not None:
                step = math.dist(pos, last)
                length += step
                speeds.append(step * fps)
            last = pos
            tilts.append(tilt)
            rows.append(f"{f:4d} {t:6.3f}s  pos {pos[0]:9.2f} {pos[1]:9.2f} {pos[2]:7.2f}  heading {heading:7.2f}"
                        f"  tilt {tilt:6.2f}  roll {roll:5.2f}  focal {focal:5.1f}  ev {ev:+5.2f}")
        print(f"{name:6s} {seg['start']:5.1f}-{seg['end']:5.1f} s  {spec['shot']:15s} path {length:6.1f} m  "
              f"speed {min(speeds):4.2f}..{max(speeds):4.2f} m/s (mean {length / duration:4.2f})  "
              f"tilt {min(tilts):+6.1f}..{max(tilts):+6.1f}  modules {spec.get('modules') or shots[spec['shot']]['modules']}")
        if plan:
            print("\n".join(rows))
    if not only and abs(total - timeline["duration"]) > 1e-6:
        raise SystemExit(f"segments add up to {total} s, the timeline says {timeline['duration']}")
    if not only and names != list(sequence["segments"]):
        raise SystemExit(f"arrival.json segments {list(sequence['segments'])} differ from the timeline's {names}")


# -- rendering (inside Blender) -----------------------------------------------------------
def render_range(args, sequence, timeline):
    import bpy
    from mathutils import Matrix

    sys.path.insert(0, str(STUDIO))
    from alexandria import config, lib, scene
    from alexandria.look import finish, render

    seg, spec = segment_of(sequence, timeline, args.segment)
    fps = timeline["fps"]
    lead = float(spec.get("from", 0.0))
    duration = lead + seg["end"] - seg["start"]      # the move's own length, keys and meter_at in it
    move = Move(spec, duration, fps)
    settings = dict(sequence.get("render", {}))
    settings.update(spec.get("render", {}))
    first, last = seg["frames"][0], seg["frames"][1] - 1
    if args.frames:
        a, _, b = args.frames.partition("-")
        first, last = int(a), int(b or a)
    if first < seg["frames"][0] or last >= seg["frames"][1] or last < first:
        raise SystemExit(f"frames {first}-{last} are outside {args.segment} ({seg['frames'][0]}-{seg['frames'][1] - 1})")
    frames = list(range(first, last + 1, max(1, args.every)))

    # Build the world exactly as studio/scripts/render does, with the shot's camera moved
    # to where this segment meters its exposure (and where the harbour grades its sea).
    meter_t = float(spec.get("exposure", {}).get("meter_at", duration / 2.0))
    meter_pos, meter_look, meter_focal = move.pos(meter_t), move.look(meter_t), move.focal(meter_t)
    lens = spec.get("lens", {})
    sets = [f"camera.pos={json.dumps([round(v, 4) for v in meter_pos])}",
            f"camera.look_at={json.dumps([round(v, 4) for v in meter_look])}",
            f"camera.focal={meter_focal}"]
    for key in ("shift_x", "shift_y"):
        sets.append(f"camera.{key}={float(lens.get(key, 0.0))}")
    sets += list(spec.get("set", [])) + list(args.set)
    build_args = argparse.Namespace(
        shot=spec["shot"], preset=args.preset or settings.get("preset", "review"),
        out=str(pathlib.Path(args.out) / f"meter-{args.segment}.jpg"), save=None, no_render=True,
        only=",".join(spec["modules"]) if spec.get("modules") else None, clay=args.clay,
        detail=args.detail if args.detail is not None else settings.get("detail"),
        samples=int(args.samples or settings.get("samples", 64)), scale=None, set=sets)
    pathlib.Path(args.out).mkdir(parents=True, exist_ok=True)
    t0 = time.time()
    scene.run(build_args)
    build_seconds = time.time() - t0
    shot = config.SHOTS[spec["shot"]]
    preset = config.ns(dict(config.PRESETS[build_args.preset]))
    for key in ("detail", "samples"):
        if getattr(build_args, key) is not None:
            preset[key] = getattr(build_args, key)
    groups = build_args.only.split(",") if build_args.only else list(shot.modules)
    fctx = config.NS(name=spec["shot"], shot=shot, preset=preset, detail=preset.detail, groups=groups,
                     clay=bool(args.clay), seed=shot.get("seed", 7))

    # The film's own render settings on top of the shot's.
    sc = bpy.context.scene
    cycles = sc.cycles
    width, height = timeline["resolution"]
    scale = args.scale if args.scale else 1.0
    sc.render.resolution_x = int(round(width * scale / 2) * 2)
    sc.render.resolution_y = int(round(height * scale / 2) * 2)
    sc.render.resolution_percentage = 100
    sc.render.fps = fps
    sc.render.use_motion_blur = False
    sc.render.use_persistent_data = True
    # Samples go through the build (preset), so look/render sets them and every setting that
    # depends on them (the adaptive threshold among them) exactly as it does for a still.
    cycles.seed = int(settings.get("seed", 7))
    cycles.use_animated_seed = False
    for prop, key in (("max_bounces", "bounces"), ("diffuse_bounces", "diffuse_bounces"),
                      ("glossy_bounces", "glossy_bounces"), ("volume_bounces", "volume_bounces")):
        if key in settings:
            setattr(cycles, prop, int(settings[key]))
    if "volume_step_rate" in settings:
        cycles.volume_step_rate = float(settings["volume_step_rate"])
    device = bpy.context.preferences.addons["cycles"].preferences.compute_device_type
    denoiser = settings.get("denoiser", "OPTIX") if cycles.device == "GPU" and device == "OPTIX" else "OPENIMAGEDENOISE"
    cycles.use_denoising = True
    cycles.denoiser = denoiser
    cycles.denoising_input_passes = 'RGB_ALBEDO_NORMAL'
    if denoiser == "OPENIMAGEDENOISE":
        cycles.denoising_prefilter = 'ACCURATE'
    view = sc.view_settings
    base_ev = view.exposure                              # metered (or the shot's) plus its bias
    base_ev += float(spec.get("exposure", {}).get("bias", 0.0))
    use_finish = not args.clay and finish.settings(shot) is not None
    quality = int(settings.get("jpeg_quality", 95))

    camera = sc.camera
    data = camera.data
    data.sensor_fit = 'HORIZONTAL'
    data.sensor_width = 36.0
    data.shift_x = float(lens.get("shift_x", 0.0))
    data.shift_y = float(lens.get("shift_y", 0.0))
    data.dof.use_dof = bool(lens.get("fstop"))
    if data.dof.use_dof:
        data.dof.aperture_fstop = float(lens["fstop"])

    # The ship carries its deck with the camera; the sea is rebuilt every frame as it moves.
    carried = []
    if move.ship and bpy.data.collections.get("harbour_deck"):
        heading = move.heading(meter_t)
        rot0, origin0 = move.ship_frame(meter_t, heading, still=True)
        frame0 = Matrix.Translation(origin0) @ Matrix(rot0).to_4x4()
        inverse = frame0.inverted()
        carried = [(obj, inverse @ obj.matrix_world.copy())
                   for obj in bpy.data.collections["harbour_deck"].all_objects]
        print(f"[film] the deck carries {len(carried)} objects")
    sea = None
    if spec.get("sea") == "animate":
        try:
            from alexandria.kit import harbour_sea
            sea = harbour_sea
        except ImportError:
            print("[film] no animated sea on this commit: the water stays still")

    log = {"segment": args.segment, "shot": spec["shot"], "frames": [frames[0], frames[-1]], "every": args.every,
           "resolution": [sc.render.resolution_x, sc.render.resolution_y], "samples": cycles.samples,
           "adaptive_threshold": cycles.adaptive_threshold, "denoiser": denoiser, "device": device,
           "exposure_base": round(base_ev, 3), "build_seconds": round(build_seconds, 1), "seconds": {}}
    def threshold(exposure):
        """look/render.apply's adaptive threshold for an exposure: Cycles judges convergence on
        scene-linear values, so tighten it by the brightening and never loosen it. The film moves
        the exposure every frame, so it sets the threshold again every frame by the same rule."""
        return preset.noise * min(1.0, 2.0 ** -exposure)

    out = pathlib.Path(args.out)
    lin = out / "linear.exr"
    r1 = [0.0]

    def shoot(jpg):
        """Render the current frame to jpg, finished like a still when the shot asks for it."""
        if use_finish:
            render.output(str(lin))
            bpy.ops.render.render(write_still=True)
            r1[0] = time.time()
            render.output(str(jpg))
            sc.render.image_settings.quality = quality
            fctx.seed = int(settings.get("seed", 7)) * 100003 + sc.frame_current     # fresh grain every frame
            finish.process(fctx, str(lin), str(jpg))
        else:
            render.output(str(jpg))
            sc.render.image_settings.quality = quality
            bpy.ops.render.render(write_still=True)
            r1[0] = time.time()

    def bench(jpg):
        """Render the same frame again with cheaper settings and report what each one costs."""
        saved = {k: getattr(cycles, k) for k in ("samples", "volume_step_rate", "max_bounces", "diffuse_bounces",
                                                   "glossy_bounces", "transmission_bounces", "volume_bounces")}
        variants = [("again", {}), ("samples48", {"samples": 48}), ("step3", {"volume_step_rate": 3.0}),
                    ("bounces6", {"max_bounces": 6, "diffuse_bounces": 4, "glossy_bounces": 3}),
                    ("cheap", {"samples": 48, "volume_step_rate": 3.0, "max_bounces": 6, "diffuse_bounces": 4,
                               "glossy_bounces": 3}),
                    ("samples1", {"samples": 1})]
        for name, change in variants:
            for k, v in saved.items():
                setattr(cycles, k, v)
            for k, v in change.items():
                setattr(cycles, k, v)
            b0 = time.time()
            shoot(jpg.with_name(f"bench_{name}_{jpg.name}"))
            log["bench_" + name] = round(r1[0] - b0, 2)
            print(f"[bench] {name}: render {r1[0] - b0:5.1f} s, all {time.time() - b0:5.1f} s", flush=True)

    started = time.time()
    for frame in frames:
        t = lead + frame / fps - seg["start"]
        f0 = time.time()
        pos, rot, focal, ev = move.at(t)
        world = Matrix(rot).to_4x4()
        world.translation = pos
        camera.matrix_world = world
        data.lens = focal
        if data.dof.use_dof:
            data.dof.focus_distance = math.dist(pos, move.look(t))
        view.exposure = base_ev + ev
        cycles.adaptive_threshold = threshold(view.exposure)
        sc.frame_current = frame
        if carried:
            heading = move.heading(meter_t)
            rot_t, origin_t = move.ship_frame(t, heading)
            frame_t = Matrix.Translation(origin_t) @ Matrix(rot_t).to_4x4()
            for obj, local in carried:
                obj.matrix_world = frame_t @ local
        if sea is not None:
            old = bpy.data.objects.get("harbour_sea")
            if old is not None:
                mesh = old.data
                bpy.data.objects.remove(old, do_unlink=True)
                bpy.data.meshes.remove(mesh)
            fctx.time = frame / fps
            fctx.shot.camera.pos = list(pos)
            fctx.shot.camera.look_at = list(move.look(t))
            fctx.shot.camera.focal = focal
            sea.build(fctx, lib.collection("harbour"), config.stations())
        jpg = out / f"arrival_{frame:04d}.jpg"
        r0 = time.time()
        shoot(jpg)
        seconds = time.time() - f0
        log["seconds"][frame] = round(seconds, 2)
        print(f"[film] {args.segment} frame {frame} ({t:5.2f} s) in {seconds:5.1f} s "
              f"(render {r1[0] - r0:4.1f} s), exposure {view.exposure:+.2f}, threshold {cycles.adaptive_threshold:.4f}, "
              f"focal {focal:.1f}", flush=True)
        if args.bench:
            bench(jpg)
            break
        (out / f"film-{args.segment}-{frames[0]}-{frames[-1]}.json").write_text(json.dumps(log, indent=1))
    total = time.time() - started
    log["render_seconds"] = round(total, 1)
    log["seconds_per_frame"] = round(total / len(frames), 2)
    (out / f"film-{args.segment}-{frames[0]}-{frames[-1]}.json").write_text(json.dumps(log, indent=1))
    print(f"[film] {len(frames)} frames in {total:.0f} s, {total / len(frames):.1f} s a frame "
          f"(build {build_seconds:.0f} s) at {sc.render.resolution_x} x {sc.render.resolution_y}, "
          f"{cycles.samples} samples, {denoiser}", flush=True)


def main():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else sys.argv[1:]
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--check", action="store_true", help="check the sequence and print each move (no Blender)")
    parser.add_argument("--plan", metavar="SEGMENT", help="print every frame's camera of a segment (no Blender)")
    parser.add_argument("--segment", help="a segment of timeline.json")
    parser.add_argument("--frames", help="film frames A-B (inclusive); default the whole segment")
    parser.add_argument("--every", type=int, default=1, help="render every Nth frame of the range")
    parser.add_argument("--out", default=str(STUDIO / "out" / "film"), help="folder for the frames")
    parser.add_argument("--scale", type=float, help="fraction of the film's resolution (0.5 for tests)")
    parser.add_argument("--samples", type=int, help="samples per pixel, overriding arrival.json")
    parser.add_argument("--preset", help="quality preset for the build, overriding arrival.json")
    parser.add_argument("--detail", type=int, choices=(0, 1, 2), help="geometry detail, overriding arrival.json")
    parser.add_argument("--clay", action="store_true", help="neutral clay, no finish")
    parser.add_argument("--bench", action="store_true", help="render the first frame with cheaper variants and time them")
    parser.add_argument("--set", action="append", default=[], metavar="PATH=VALUE", help="override a shot value")
    args = parser.parse_args(argv)
    sequence, timeline = load()
    if args.check or args.plan:
        check(sequence, timeline, only=args.plan, plan=bool(args.plan))
        return
    if not args.segment:
        parser.error("--segment is required to render")
    render_range(args, sequence, timeline)


main()
