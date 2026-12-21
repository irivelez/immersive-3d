"""The cast: who they are, how they stand, what they wear. Read by bake_cast.py on the farm.

Frame of a figure while it is built: metres, feet on the floor at z = 0, facing -Y, +X is the
figure's own left. Pose rotations are about armature-space axes through the bone's head:
  +X tips an upward bone forward (a nod), -X tips it back; for a foot, + lowers the toes;
  +Y tips an upward bone toward the figure's left (and raises the right clavicle);
  +Z turns the front toward the figure's left.
IK targets are the wrist (lowerarm_*) and ankle (calf_*) positions in that frame.

Dress, by what we know (evidence), what we borrow (analogy) and what we chose (invention):
  chiton    evidence: a rectangle of linen sewn into a tube, pinned on the shoulders,
            belted; ankle-length for older men, priests and women, knee-length for working
            and travelling men (vase painting, Tanagra figurines, Hellenistic statuary).
  himation  evidence: a large wool rectangle over the left shoulder, wrapped round the body
            under the right arm, the right arm free (the Sophocles and Aeschines types).
            Colours are invention within attested dyes (indigo blue, madder red, ochre);
            plain undyed wool is shown as linen-coloured.
  kilt      evidence for Egyptian dress: the linen shendyt and the long priest's kilt, bare
            torso, shaved heads (temple reliefs, Ptolemaic period). That Egyptian priests and
            scribes worked in the Mouseion is analogy (the Ptolemies employed both traditions).
  dress     the woman's ankle-length one-shoulder dress clasped on the right shoulder is the
            reader of the original build (docs/production/DIRECTION.md): a peplos-like wool
            dress is evidence for Greek women; one shoulder bare and the lapis colour are
            invention kept for continuity.
  hair      invention at these distances: short caps, short beards that follow the jaw on the
            older men, loose dark hair on the woman, none on the priest.
  climber   a library servant up one of the props team's ladders, in a knee-length chiton
            (working dress is evidence; the tall ladders against the cupboards are invention).
            His soles stand on the rung at the origin, the next rung up is 0.29 m higher and
            0.075 m nearer the wall (D.kit.ladder: rungs 0.3 m apart, leaning 75.5 degrees),
            so cast.py can stand him on a climb_* marker.
"""
import math

# Flat colours for the close renders only; cast.py swaps in materials.get(name).
COLOURS = {  # the albedo targets of the studio materials library, so close renders match
    "skin": (0.45, 0.28, 0.19),
    "hair": (0.03, 0.02, 0.015),
    "linen": (0.55, 0.50, 0.42),
    "wool_blue": (0.07, 0.12, 0.26),
    "wool_red": (0.33, 0.065, 0.045),
    "wool_ochre": (0.50, 0.33, 0.10),
    "papyrus": (0.45, 0.35, 0.22),
    "wood_oak": (0.29, 0.17, 0.09),
    "wood_dark": (0.11, 0.06, 0.035),
    "paving": (0.30, 0.27, 0.23),
}

# Tones are multipliers on the studio's own `skin` and `hair` albedo (materials library);
# cast.py derives one toned copy of each per tone. Stored on each figure as skin_tone, hair_tone.
SKIN = {
    "greek": (1.12, 1.08, 1.04),
    "greek_pale": (1.30, 1.25, 1.20),
    "egyptian": (0.80, 0.74, 0.68),
    "nubian": (0.42, 0.36, 0.32),
}
HAIR = {
    "brown": (2.6, 2.4, 2.2),      # dark brown, not black
    "black": (1.2, 1.2, 1.2),
    "grey": (7.0, 8.5, 10.5),
    "grey_brown": (3.3, 4.0, 4.4),  # the old men: dark grey-brown, not white
    "greying": (4.0, 4.4, 5.0),
}

FINGERS_L = [f"{f}_{i:02d}_l" for f in ("thumb", "index", "middle", "ring", "pinky") for i in (1, 2, 3)]
FINGERS_R = [n[:-1] + "r" for n in FINGERS_L]
ARMS_FREE = {"lowerarm_l", "hand_l", "lowerarm_r", "hand_r", "upperarm_r"} | set(FINGERS_L) | set(FINGERS_R)


def race(caucasian, african, asian):
    total = caucasian + african + asian
    return {"caucasian": caucasian / total, "african": african / total, "asian": asian / total}


def age(years):
    """MakeHuman age macro: 0.5 is 25 years, 1.0 is 90."""
    return 0.5 + (years - 25) / 130 if years >= 25 else 0.1875 + (years - 11) / 14 * 0.3125


def man(years, muscle=0.5, weight=0.5, height=0.5, mix=(0.75, 0.05, 0.2)):
    return {"gender": 1.0, "age": age(years), "muscle": muscle, "weight": weight, "height": height,
            "proportions": 0.6, "race": race(*mix)}


STAND_R = {"calf_r": (-0.10, 0.0, 0.069), "calf_l": (0.13, -0.08, 0.069)}    # weight on the right leg
STAND_L = {"calf_l": (0.10, 0.0, 0.069), "calf_r": (-0.13, -0.07, 0.069)}    # weight on the left leg
CONTRA_R = [("pelvis", 'Y', 3.0), ("spine_01", 'Y', -2.0), ("spine_02", 'Y', -1.5), ("spine_03", 'Y', -1.0)]
CONTRA_L = [(b, a, -d) for b, a, d in CONTRA_R]

CAST = {
    # A Greek scholar in his fifties, standing, reading an open roll held in both hands.
    "reader": {
        "macro": man(52, 0.45, 0.55),
        "height": 1.69, "skin": SKIN["greek"], "hair": "cap", "hair_tone": HAIR["greying"],
        "pose": {
            "pelvis": (-0.025, 0.0, -0.014),
            "rot": CONTRA_R + [("spine_02", 'X', 4.0), ("spine_03", 'X', 3.0),
                               ("neck_01", 'X', 7.0), ("head", 'X', 11.0), ("head", 'Z', -4.0)],
            "ik": dict(STAND_R, lowerarm_l=(0.205, -0.25, 1.11), lowerarm_r=(-0.215, -0.26, 1.12)),
        },
        "dress": [("chiton", {"long": True}), ("himation", {"material": "wool_blue", "drape": "hips",
                                                             "below_knee": 0.28})],
        "props": ["roll_open"],
        "note": "Greek scholar reading an open roll; long chiton, blue himation.",
    },
    # Walking with a bundle of rolls under the left arm.
    "walker": {
        "macro": man(34, 0.55, 0.45, 0.55),
        "height": 1.71, "skin": SKIN["greek"], "hair": "cap", "hair_tone": HAIR["brown"],
        "pose": {
            "pelvis": (0.0, -0.02, -0.035),
            "rot": [("pelvis", 'Z', -5.0), ("spine_02", 'Z', 3.0), ("spine_03", 'Z', 3.0),
                    ("spine_01", 'X', 3.0), ("neck_01", 'X', 2.0), ("head", 'X', 4.0)],
            "ik": {"calf_l": (0.10, -0.32, 0.085), "calf_r": (-0.10, 0.25, 0.13),
                   "lowerarm_l": (0.17, -0.22, 1.06), "lowerarm_r": (-0.23, -0.19, 0.88)},
            "foot_pitch": {"l": -10.0, "r": 24.0},
        },
        "dress": [("chiton", {"long": False}), ("himation", {"material": "wool_ochre", "below_knee": 0.08,
                                                              "drape": "hips", "lift": -0.04})],
        "props": ["rolls_under_arm"],
        "note": "Young scholar walking with rolls under his arm; knee-length chiton, ochre himation.",
    },
    # Two in quiet conversation: talker_a speaks with an open hand, talker_b listens.
    "talker_a": {
        "macro": man(60, 0.4, 0.6, 0.45, (0.8, 0.05, 0.15)),
        "height": 1.67, "skin": SKIN["greek_pale"], "hair": "cap_beard", "hair_tone": HAIR["grey_brown"],
        "pose": {
            "pelvis": (0.022, 0.0, -0.012),
            "rot": CONTRA_L + [("spine_02", 'X', 2.0), ("neck_01", 'X', 4.0), ("head", 'Z', 6.0), ("head", 'X', 3.0)],
            "ik": dict(STAND_L, lowerarm_r=(-0.25, -0.30, 1.13), lowerarm_l=(0.21, -0.03, 0.86)),
        },
        "dress": [("chiton", {"long": True}), ("himation", {"material": "wool_red", "wrap": ("l",),
                                                             "below_knee": 0.27})],
        "props": [],
        "note": "Older scholar speaking, right hand open; long chiton, red himation.",
    },
    "talker_b": {
        "macro": man(42, 0.5, 0.5, 0.6, (0.6, 0.2, 0.2)),
        "height": 1.73, "skin": SKIN["greek"], "hair": "cap", "hair_tone": HAIR["brown"],
        "pose": {
            "pelvis": (-0.02, 0.0, -0.012),
            "rot": CONTRA_R + [("spine_02", 'X', 3.0), ("neck_01", 'X', 6.0), ("head", 'Y', 5.0), ("head", 'X', 4.0)],
            "ik": dict(STAND_R, lowerarm_l=(0.21, -0.02, 0.88), lowerarm_r=(-0.28, -0.05, 0.90)),
        },
        "dress": [("chiton", {"long": True}), ("himation", {"material": "linen", "wrap": ("l",),
                                                             "below_knee": 0.27})],
        "props": [],
        "note": "Scholar listening, his left arm in the mantle; long chiton, undyed himation.",
    },
    # Standing still, head tilted back, looking up at the ceiling.
    "looker": {
        "macro": man(36, 0.5, 0.45, 0.55, (0.5, 0.3, 0.2)),
        "height": 1.72, "skin": SKIN["egyptian"], "hair": "cap", "hair_tone": HAIR["black"],
        "pose": {
            "pelvis": (-0.02, 0.0, -0.012),
            "rot": CONTRA_R + [("spine_03", 'Z', 6.0), ("neck_01", 'Z', 14.0), ("head", 'Z', 24.0),
                               ("neck_01", 'X', -5.0), ("head", 'X', -9.0)],
            "ik": dict(STAND_R, lowerarm_l=(0.21, 0.0, 0.87), lowerarm_r=(-0.04, -0.17, 1.12)),
        },
        # right forearm across the chest in a fold of the mantle (the Aeschines type)
        "dress": [("chiton", {"long": True}), ("himation", {"material": "linen", "wrap": ("l", "r"),
                                                             "below_knee": 0.30})],
        "props": [],
        "note": "A man standing at the edge of a pool of sun, head turned to his left and up toward "
                "the light; long chiton, undyed himation to the ankles, right arm in its fold.",
    },
    # An Egyptian priest with a staff.
    "priest": {
        "macro": man(46, 0.5, 0.5, 0.5, (0.45, 0.45, 0.1)),
        "height": 1.70, "skin": SKIN["egyptian"], "hair": "none", "hair_tone": HAIR["black"],
        "pose": {
            "pelvis": (0.0, 0.0, -0.006),
            "rot": [("neck_01", 'X', 4.0), ("head", 'X', 3.0)],
            "ik": {"calf_l": (0.11, -0.02, 0.069), "calf_r": (-0.11, 0.0, 0.069),
                   "lowerarm_r": (-0.29, -0.19, 1.02), "lowerarm_l": (0.22, -0.02, 0.86)},
        },
        "dress": [("kilt", {"long": True})],
        "props": ["staff_r"],
        "note": "Egyptian priest, shaved head, long linen kilt, staff.",
    },
    # Reaching up to a pigeonhole (the S7 figure, seen from behind).
    "reacher": {
        "macro": man(30, 0.55, 0.45, 0.6, (0.7, 0.1, 0.2)),
        "height": 1.72, "skin": SKIN["greek"], "hair": "cap", "hair_tone": HAIR["brown"],
        "pose": {
            "pelvis": (0.015, -0.01, -0.006),
            "rot": [("pelvis", 'Y', -2.0), ("spine_02", 'Y', 2.0), ("spine_02", 'X', 5.0), ("spine_03", 'X', 3.0),
                    ("clavicle_r", 'Y', 10.0), ("neck_01", 'X', -6.0), ("head", 'X', -12.0), ("head", 'Z', 6.0)],
            "ik": {"calf_l": (0.10, -0.02, 0.069), "calf_r": (-0.11, -0.09, 0.069),
                   "lowerarm_r": (-0.10, -0.47, 1.80), "lowerarm_l": (0.21, -0.04, 0.88)},
            "foot_pitch": {"r": 8.0},
        },
        "dress": [("chiton", {"long": False}), ("himation", {"material": "wool_red", "below_knee": 0.12,
                                                              "wrap": ("l",)})],
        "props": [],
        "note": "Scholar reaching into a pigeonhole above his head; short chiton, red himation.",
    },
    # Seated on a stool, reading an open roll on his knees.
    "seated": {
        "cull": False,
        "macro": man(66, 0.4, 0.55, 0.45, (0.8, 0.05, 0.15)),
        "height": 1.66, "skin": SKIN["greek_pale"], "hair": "cap_beard", "hair_tone": HAIR["grey_brown"],
        "pose": {
            "pelvis": (0.0, 0.06, -0.335),
            "rot": [("spine_01", 'X', 6.0), ("spine_02", 'X', 7.0), ("spine_03", 'X', 4.0),
                    ("neck_01", 'X', 12.0), ("head", 'X', 12.0)],
            "ik": {"calf_l": (0.12, -0.36, 0.069), "calf_r": (-0.13, -0.32, 0.069),
                   "lowerarm_l": (0.17, -0.36, 0.80), "lowerarm_r": (-0.18, -0.37, 0.81)},
        },
        "dress": [("chiton", {"long": True}), ("himation", {"material": "wool_ochre", "below_knee": -0.05,
                                                             "drape": "hips"})],
        "props": ["stool", "roll_open"],
        "note": "Old scholar seated on a stool, reading; long chiton, ochre himation over the knees.",
    },
    # Seated on one of the props team's stools (0.45 m) at a reading table, hands on the open
    # roll the props team lays in front of most seats. The stool and the table are colliders
    # for the cloth only: cast.py sits him on a real stool (the seat is stored on the figure),
    # facing its table.
    "sitter": {
        "cull": False,
        "macro": man(48, 0.45, 0.55, 0.5, (0.65, 0.2, 0.15)),
        # height None: not scaled, so the stool, the table and the roll stay at the props
        # team's heights (0.45 and 0.74 m) and the crowd can seat him on any of their stools
        "height": None, "skin": SKIN["greek"], "hair": "cap", "hair_tone": HAIR["greying"],
        "pose": {
            # thighs bent forward before the IK, so it keeps the knees up (left to itself it
            # found the other bend: knees down by the stool, like kneeling)
            "pelvis": (0.0, 0.06, -0.36),
            "rot": [("spine_01", 'X', 7.0), ("spine_02", 'X', 7.0), ("spine_03", 'X', 4.0),
                    ("neck_01", 'X', 10.0), ("head", 'X', 13.0),
                    ("thigh_l", 'X', -75.0), ("calf_l", 'X', 75.0), ("thigh_r", 'X', -75.0), ("calf_r", 'X', 75.0)],
            "ik": {"calf_l": (0.12, -0.34, 0.069), "calf_r": (-0.13, -0.31, 0.069),
                   "lowerarm_l": (0.17, -0.40, 0.81), "lowerarm_r": (-0.18, -0.39, 0.81)},
        },
        "dress": [("chiton", {"long": True}), ("himation", {"material": "wool_blue", "below_knee": -0.05,
                                                             "drape": "hips"})],
        "props": ["stool_collider", "table_collider"],
        "note": "Scholar seated at a reading table over an open roll; long chiton, blue himation "
                "over the knees.",
    },
    # Kneeling at a low chest, taking out a roll.
    "kneeler": {
        "cull": False,
        "macro": man(24, 0.55, 0.45, 0.5, (0.4, 0.45, 0.15)),
        "height": 1.70, "skin": SKIN["nubian"], "hair": "cap", "hair_tone": HAIR["black"],
        "pose": {
            "pelvis": (0.0, 0.10, -0.36),
            "rot": [("spine_01", 'X', 10.0), ("spine_02", 'X', 9.0), ("spine_03", 'X', 6.0),
                    ("neck_01", 'X', 10.0), ("head", 'X', 10.0)],
            "ik": {"calf_r": (-0.11, 0.42, 0.10), "calf_l": (0.12, -0.26, 0.069),
                   "lowerarm_l": (0.15, -0.42, 0.55), "lowerarm_r": (-0.16, -0.44, 0.53)},
            "foot_pitch": {"r": 55.0},
            "free_feet": (),
        },
        "dress": [("chiton", {"long": False})],
        "props": ["chest"],
        "note": "Young library servant kneeling at a low chest; knee-length chiton.",
    },
    # Half-way up a ladder, seen from behind in S7: right foot on the marker's rung, left foot
    # on the next, right hand reaching up the rail. The rails are 0.5 m apart; at height z
    # their front face is at y = 0.039 - 0.259 z (the ladder leans away from him, toward -Y).
    "climber": {
        "cull": False, "climb": True,
        "macro": man(22, 0.6, 0.42, 0.5, (0.7, 0.15, 0.15)),
        "height": 1.70, "skin": SKIN["greek"], "hair": "cap", "hair_tone": HAIR["brown"],
        "pose": {
            "pelvis": (0.0, 0.05, -0.03),
            "rot": [("spine_01", 'X', 3.0), ("spine_02", 'X', 4.0), ("spine_03", 'X', 3.0),
                    ("clavicle_r", 'Y', 8.0), ("neck_01", 'X', -6.0), ("head", 'X', -10.0), ("head", 'Z', -5.0)],
            "ik": {"calf_r": (-0.10, 0.12, 0.069), "calf_l": (0.10, 0.045, 0.359),
                   "lowerarm_r": (-0.23, -0.37, 1.78), "lowerarm_l": (0.23, -0.29, 1.48)},
            "toe_out": 3.0,
        },
        "dress": [("chiton", {"long": False})],
        "props": [],
        "note": "Library servant half-way up a ladder, reaching for the upper cupboards; "
                "knee-length chiton.",
    },
    # Bent over the end of a reading table, both hands holding an open roll flat on it. The
    # table (D.kit.table: 0.74 m high, 0.9 m wide) starts 0.30 m in front of his feet; cast.py
    # stands him at the end of one of the props team's tables.
    "bender": {
        "table": True,
        "macro": man(57, 0.42, 0.55, 0.5, (0.8, 0.05, 0.15)),
        "height": 1.70, "skin": SKIN["greek"], "hair": "cap_beard", "hair_tone": HAIR["grey_brown"],
        "pose": {
            "pelvis": (0.0, 0.08, -0.03),
            "rot": [("pelvis", 'X', 12.0), ("spine_01", 'X', 9.0), ("spine_02", 'X', 9.0), ("spine_03", 'X', 6.0),
                    ("neck_01", 'X', 6.0), ("head", 'X', 16.0)],
            "ik": {"calf_l": (0.11, 0.03, 0.069), "calf_r": (-0.11, 0.06, 0.069),
                   "lowerarm_l": (0.19, -0.50, 0.85), "lowerarm_r": (-0.19, -0.49, 0.85)},
        },
        "dress": [("chiton", {"long": True}), ("himation", {"material": "wool_ochre", "drape": "hips",
                                                             "below_knee": 0.26})],
        "props": ["roll_on_table"],
        "note": "Scholar bent over the end of a reading table, holding an open roll flat; long "
                "chiton, ochre himation round the hips.",
    },
    # A Greek woman walking slowly.
    "woman": {
        "macro": {"gender": 0.0, "age": age(30), "muscle": 0.45, "weight": 0.5, "height": 0.45,
                  "proportions": 0.6, "cupsize": 0.5, "firmness": 0.5, "race": race(0.75, 0.1, 0.15)},
        "height": 1.60, "skin": SKIN["greek"], "hair": "loose", "hair_tone": HAIR["brown"],
        "pose": {
            "pelvis": (0.0, -0.01, -0.022),
            "rot": [("pelvis", 'Z', -3.0), ("spine_02", 'Z', 2.0), ("spine_03", 'Z', 1.5), ("head", 'X', 4.0)],
            "ik": {"calf_l": (0.08, -0.22, 0.08), "calf_r": (-0.08, 0.15, 0.11),
                   "lowerarm_l": (0.11, -0.16, 1.00), "lowerarm_r": (-0.19, -0.09, 0.85)},
            "foot_pitch": {"l": -6.0, "r": 15.0},
        },
        "dress": [("himation", {"material": "wool_blue", "side": "r", "dress": True, "below_knee": 0.33,
                                "belt_lift": 0.08, "edge_power": 0.8})],
        "props": ["roll_closed_l"],
        "note": "The reader of the original build, walking: ankle-length one-shoulder lapis dress "
                "clasped on the right shoulder, loose dark hair, a roll in her left hand.",
    },
}


def garment(kind, s, bones, coords, region, is_body):
    """Turn a garment spec into the numbers the loft needs, from the posed skeleton."""
    def head(b):
        return bones[b][0]

    def tail(b):
        return bones[b][1]
    shoulder_z = max(tail("clavicle_l").z, tail("clavicle_r").z)
    top = shoulder_z + s.get("top_lift", 0.045)
    armpit = min(head("upperarm_l").z, head("upperarm_r").z) - 0.085
    waist = head("spine_02").z
    knee = (head("calf_l").z + head("calf_r").z) / 2
    ankle = (tail("calf_l").z + tail("calf_r").z) / 2
    arm_x = (abs(tail("clavicle_l").x) + abs(tail("clavicle_r").x)) / 2
    # Blender's cloth mass is per vertex: about 0.4 kg of linen and 1.2 kg of wool spread over
    # 3 to 4 thousand vertices. Heavier settings stretch the cloth onto the floor.
    linen = dict(mass=0.02, tension=40.0, bending=1.5, air=10.0, quality=8, self=True)
    wool = dict(mass=0.035, tension=45.0, bending=2.0, air=10.0, quality=8, self=True)
    hands = set(FINGERS_L) | set(FINGERS_R) | {"hand_l", "hand_r"}
    if kind == "chiton":
        hem = ankle + 0.14 if s.get("long", True) else knee + 0.05
        belt = waist + s.get("belt_lift", 0.0)
        flare = s.get("flare", 0.035 if s.get("long", True) else 0.03)

        def ease(z):
            if z <= belt:
                t = (belt - z) / max(0.01, belt - hem)
                return 0.018 + flare * t, 0.004 + 0.008 * t, 11
            u = (z - belt) / max(0.01, top - belt)
            return 0.010 + 0.034 * math.sin(math.pi * min(1.0, u * 1.15)), 0.006, 11
        return dict(hem=hem, belt=belt, top=top, armpit=armpit, arm_x=arm_x + 0.005, ease=ease,
                    covers=lambda z, th: True, shoulder=(0.35 * arm_x, 0.92 * arm_x),
                    material=s.get("material", "linen"), around=80, dz=0.025, cloth=linen,
                    cut_regions=hands, cut_radius=0.03)
    if kind == "kilt":
        long = s.get("long", False)
        hem = ankle + 0.14 if long else knee + 0.04
        belt = waist - 0.03
        flare = 0.035 if long else 0.03

        def ease(z):
            if z <= belt:
                t = (belt - z) / max(0.01, belt - hem)
                return 0.018 + flare * t, 0.004 + 0.008 * t, 11
            return 0.012, 0.004, 16
        return dict(hem=hem, belt=belt, top=belt + 0.035, armpit=99.0, ease=ease,
                    covers=lambda z, th: True, material="linen", around=80, dz=0.025, cloth=linen,
                    cut_regions=hands, cut_radius=0.03)
    if kind == "himation":
        hem = knee - s.get("below_knee", 0.16)
        mirror = s.get("side", "l") == "r"     # over the right shoulder, under the left arm
        if s.get("drape") == "hips":           # wrapped round the hips and legs, rolled at the waist
            low, high = waist - 0.03 + s.get("lift", 0.0), waist + 0.05 + s.get("lift", 0.0)
        elif s.get("dress"):                   # a one-shoulder dress: the neckline runs from the clasp
            low, high = armpit + 0.03, top + 0.01   # on one shoulder to under the other arm
        else:                                  # over the left shoulder, under the right arm
            low, high = waist - 0.04, top + 0.01
        power = s.get("edge_power", 1.0)

        def edge(th):
            c = -math.cos(th) if mirror else math.cos(th)
            return low + (high - low) * ((1 + c) / 2) ** power
        wrap = set()
        for side in s.get("wrap", ()):         # arms carried inside the mantle: part of the hull, never cut
            fingers = FINGERS_L if side == "l" else FINGERS_R
            wrap |= {f"lowerarm_{side}", f"hand_{side}", f"upperarm_{side}"} | set(fingers)
        torso = {"pelvis", "spine_01", "spine_02", "spine_03", "clavicle_l", "clavicle_r"}

        def ease(z):
            t = max(0.0, min(1.0, (waist - z) / max(0.01, waist - hem)))
            return 0.026 + 0.03 * t, 0.010 + 0.006 * t, 9
        shoulder_arm = {"upperarm_r"} if mirror else {"upperarm_l"}
        free = (ARMS_FREE - {"upperarm_r"}) | {"upperarm_l"} if mirror else ARMS_FREE
        upper = torso | wrap | (shoulder_arm if s.get("drape") != "hips" else set())
        g = dict(hem=hem, belt=waist, top=high, armpit=99.0, ease=ease, edge=edge,
                 covers=lambda z, th: z <= edge(th) - 0.012, belt_pin=False,
                 pin_upper_edge=lambda z, th: 1.0, upper_regions=upper,
                 lower_regions=torso | {"thigh_l", "thigh_r", "calf_l", "calf_r"} | wrap,
                 material=s.get("material", "wool_blue"), around=88, dz=0.025, cloth=wool,
                 cut_regions=free - wrap, cut_radius=0.03, cut_props=True)
        if s.get("dress"):                     # belted, so it has a waist
            g.update(belt=waist + s.get("belt_lift", 0.0), belt_pin=True)
        return g
    raise KeyError(kind)
