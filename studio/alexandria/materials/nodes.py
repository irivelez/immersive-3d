"""A small builder for shader node trees: math on sockets, so recipes read like formulas.

Every helper takes a socket or a plain number (or tuple) wherever a value goes in, and
returns the output socket. Nodes are laid out in creation order, which keeps the trees
readable when someone opens them in Blender.
"""
import bpy

LUMA = (0.2126, 0.7152, 0.0722)


def _is_socket(value):
    return isinstance(value, bpy.types.NodeSocket)


def socket(node, *names):
    """The first input or output of `node` called one of `names` (Blender renames sockets)."""
    for name in names:
        for group in (node.inputs, node.outputs):
            s = group.get(name)
            if s is not None:
                return s
    raise KeyError(f"{node.bl_idname} has none of {names}")


class G:
    def __init__(self, material):
        try:
            material.use_nodes = True
        except Exception:
            pass
        self.tree = material.node_tree
        self.nodes = self.tree.nodes
        self.links = self.tree.links
        self.nodes.clear()
        self.count = 0
        self._cache = {}

    # -- plumbing -------------------------------------------------------------------------
    def node(self, kind, **props):
        n = self.nodes.new(kind)
        for key, value in props.items():
            setattr(n, key, value)
        n.location = (220 * (self.count // 14), -170 * (self.count % 14))
        self.count += 1
        return n

    def put(self, sock, value):
        if value is None:
            return
        if _is_socket(value):
            self.links.new(value, sock)
            return
        if sock.type == 'RGBA' and isinstance(value, (tuple, list)) and len(value) == 3:
            value = (*value, 1.0)
        elif sock.type in ('VECTOR', 'RGBA') and isinstance(value, (int, float)):
            value = (value,) * (4 if sock.type == 'RGBA' else 3)
        sock.default_value = value

    def set(self, node, names, value):
        """Set or link an input that has had different names across Blender versions."""
        names = (names,) if isinstance(names, str) else names
        for name in names:
            s = node.inputs.get(name)
            if s is not None:
                self.put(s, value)
                return True
        return False

    def once(self, key, make):
        if key not in self._cache:
            self._cache[key] = make()
        return self._cache[key]

    # -- inputs ---------------------------------------------------------------------------
    def texcoord(self):
        return self.once("texcoord", lambda: self.node("ShaderNodeTexCoord"))

    def geometry(self):
        return self.once("geometry", lambda: self.node("ShaderNodeNewGeometry"))

    def objinfo(self):
        return self.once("objinfo", lambda: self.node("ShaderNodeObjectInfo"))

    def obj(self):
        return self.texcoord().outputs["Object"]

    def world(self):
        return self.geometry().outputs["Position"]

    def normal(self):
        return self.geometry().outputs["Normal"]

    def face_random(self):
        """The `ax_random` face attribute (0..1 per modelled block or slab), 0 where absent."""
        return self.once("face_random", lambda: self.node(
            "ShaderNodeAttribute", attribute_name="ax_random").outputs["Fac"])

    def random(self):
        """Per object, and per block where a module merges many blocks into one object and
        tags each face with `ax_random`: fract(Object Info > Random + ax_random)."""
        return self.once("random", lambda: self.fract(self.add(self.objinfo().outputs["Random"],
                                                               self.face_random())))

    # -- scalar math ----------------------------------------------------------------------
    def math(self, op, a, b=0.0, c=0.0, clamp=False):
        n = self.node("ShaderNodeMath", operation=op, use_clamp=clamp)
        self.put(n.inputs[0], a)
        self.put(n.inputs[1], b)
        if len(n.inputs) > 2:
            self.put(n.inputs[2], c)
        return n.outputs[0]

    def add(self, a, b):
        return self.math('ADD', a, b)

    def sub(self, a, b):
        return self.math('SUBTRACT', a, b)

    def mul(self, a, b):
        return self.math('MULTIPLY', a, b)

    def madd(self, a, b, c, clamp=False):
        """a * b + c"""
        return self.math('MULTIPLY_ADD', a, b, c, clamp=clamp)

    def lerp(self, a, b, t, clamp=False):
        return self.madd(self.sub(b, a), t, a, clamp=clamp)

    def clamp01(self, a):
        return self.math('ADD', a, 0.0, clamp=True)

    def smooth(self, e0, e1, x):
        """Hermite smoothstep from e0 to e1 (e0 may exceed e1 for a falling edge)."""
        t = self.madd(x, 1.0 / (e1 - e0), -e0 / (e1 - e0), clamp=True)
        return self.mul(self.mul(t, t), self.madd(t, -2.0, 3.0))

    def fract(self, a):
        return self.math('FRACT', a)

    def floor(self, a):
        return self.math('FLOOR', a)

    def edge(self, a, period):
        """Distance, in the units of a, to the nearest multiple of `period`."""
        f = self.fract(self.mul(a, 1.0 / period))
        return self.mul(self.math('MINIMUM', f, self.sub(1.0, f)), period)

    # -- vector math ----------------------------------------------------------------------
    def vmath(self, op, a, b=None, scale=None):
        n = self.node("ShaderNodeVectorMath", operation=op)
        self.put(n.inputs[0], a)
        if b is not None:
            self.put(n.inputs[1], b)
        if scale is not None:
            self.put(n.inputs["Scale"], scale)
        if op in ('DOT_PRODUCT', 'LENGTH', 'DISTANCE'):
            return n.outputs["Value"]
        return n.outputs["Vector"]

    def vadd(self, a, b):
        return self.vmath('ADD', a, b)

    def vmul(self, a, b):
        return self.vmath('MULTIPLY', a, b)

    def vscale(self, a, s):
        return self.vmath('SCALE', a, scale=s)

    def vlerp(self, a, b, t):
        return self.vadd(a, self.vscale(self.vmath('SUBTRACT', b, a), t))

    def luma(self, colour):
        return self.vmath('DOT_PRODUCT', colour, LUMA)

    def split(self, v):
        n = self.node("ShaderNodeSeparateXYZ")
        self.put(n.inputs[0], v)
        return n.outputs["X"], n.outputs["Y"], n.outputs["Z"]

    def join(self, x, y, z):
        n = self.node("ShaderNodeCombineXYZ")
        self.put(n.inputs["X"], x)
        self.put(n.inputs["Y"], y)
        self.put(n.inputs["Z"], z)
        return n.outputs["Vector"]

    # -- textures -------------------------------------------------------------------------
    def noise(self, vector, scale, detail=2.0, rough=0.5, distortion=0.0, colour=False):
        n = self.node("ShaderNodeTexNoise")
        self.put(n.inputs["Vector"], vector)
        self.put(n.inputs["Scale"], scale)
        self.put(n.inputs["Detail"], detail)
        self.put(n.inputs["Roughness"], rough)
        self.put(n.inputs["Distortion"], distortion)
        return n.outputs["Color"] if colour else n.outputs["Fac"]

    def white(self, vector=None, w=None, colour=True):
        """Hash: a 3D vector (or a 1D w) to random values in 0..1."""
        n = self.node("ShaderNodeTexWhiteNoise", noise_dimensions='1D' if vector is None else '3D')
        if vector is None:
            self.put(n.inputs["W"], w)
        else:
            self.put(n.inputs["Vector"], vector)
        return n.outputs["Color"] if colour else n.outputs["Value"]

    def voronoi(self, vector, scale, output="Distance", randomness=1.0, feature='F1', smoothness=None):
        n = self.node("ShaderNodeTexVoronoi", feature=feature)
        self.put(n.inputs["Vector"], vector)
        self.put(n.inputs["Scale"], scale)
        self.set(n, "Randomness", randomness)
        if smoothness is not None:
            self.set(n, "Smoothness", smoothness)
        return n.outputs[output]

    def wave(self, vector, scale, distortion=0.0, detail=2.0, direction='X', kind='BANDS', profile='SIN'):
        n = self.node("ShaderNodeTexWave", wave_type=kind)
        try:
            n.bands_direction = direction
            n.wave_profile = profile
        except Exception:
            pass
        self.put(n.inputs["Vector"], vector)
        self.put(n.inputs["Scale"], scale)
        self.put(n.inputs["Distortion"], distortion)
        self.put(n.inputs["Detail"], detail)
        return n.outputs["Fac"]

    def image(self, img, vector, box=0.25):
        n = self.node("ShaderNodeTexImage", image=img, interpolation='Linear', extension='REPEAT')
        if box is not None:
            n.projection = 'BOX'
            n.projection_blend = box
        self.put(n.inputs["Vector"], vector)
        return n.outputs["Color"]

    # -- shading helpers ------------------------------------------------------------------
    def ao(self, distance, samples=8, only_local=False, inside=False):
        n = self.node("ShaderNodeAmbientOcclusion", samples=samples, only_local=only_local, inside=inside)
        self.put(n.inputs["Distance"], distance)
        return n.outputs["AO"]

    def bevel(self, radius, samples=4, normal=None):
        n = self.node("ShaderNodeBevel", samples=samples)
        self.put(n.inputs["Radius"], radius)
        if normal is not None:                     # Cycles adds the bevel on top of this normal
            self.put(n.inputs["Normal"], normal)
        return n.outputs["Normal"]

    def triplanar_normal(self, img, v, strength):
        """A tangent-space (OpenGL) normal map projected along the three object axes, each
        sample turned into object space and blended by the object normal, then to world.

        For the face whose normal is +-X the map's u, v run along object Y, Z, so the
        perturbed normal is (sign(nx) * tz, tx, ty); likewise for Y and Z."""
        vx, vy, vz = self.split(v)
        nx, ny, nz = self.split(self.texcoord().outputs["Normal"])
        parts = []
        for axis, (a, b), n in (("x", (vy, vz), nx), ("y", (vx, vz), ny), ("z", (vx, vy), nz)):
            c = self.image(img, self.join(a, b, 0.0), box=None)
            tx, ty, tz = self.split(self.vadd(self.vscale(c, 2.0), (-1.0, -1.0, -1.0)))
            tx, ty = self.mul(tx, strength), self.mul(ty, strength)
            main = self.mul(self.math('SIGN', n), tz)
            vec = {"x": (main, tx, ty), "y": (tx, main, ty), "z": (tx, ty, main)}[axis]
            weight = self.math('POWER', self.math('ABSOLUTE', n), 4.0)
            parts.append(self.vscale(self.join(*vec), weight))
        blended = self.vmath('NORMALIZE', self.vadd(self.vadd(parts[0], parts[1]), parts[2]))
        t = self.node("ShaderNodeVectorTransform", vector_type='NORMAL', convert_from='OBJECT', convert_to='WORLD')
        self.put(t.inputs[0], blended)
        return t.outputs[0]

    def bump(self, height, distance, normal=None, strength=1.0):
        n = self.node("ShaderNodeBump")
        self.put(n.inputs["Height"], height)
        self.put(n.inputs["Distance"], distance)
        self.put(n.inputs["Strength"], strength)
        if normal is not None:
            self.put(n.inputs["Normal"], normal)
        return n.outputs["Normal"]

    def output(self, surface=None, volume=None, displacement=None):
        out = self.node("ShaderNodeOutputMaterial")
        if surface is not None:
            self.links.new(surface, out.inputs["Surface"])
        if volume is not None:
            self.links.new(volume, out.inputs["Volume"])
        return out
