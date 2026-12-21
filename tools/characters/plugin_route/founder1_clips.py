"""Founder 1 clips, keyed in Blender on the plugin humanoid rig (animation skill).

Method, as the animation skill lays it out:
1. Block the key poses (contact, passing, holds) on the plugin bone names.
2. Keyframes use Bezier interpolation with auto-clamped handles, so poses ease
   in and out with no overshoot. 30 fps.
3. Overlap: in one-shot clips the keys of the neck, head, forearms and hands
   are offset a few frames behind the spine, the way an animator slides keys
   in the Dope Sheet, so motion rolls out through the body.
4. Each action is named AN_<Character>_<Clip> and pushed to its own NLA track.
5. No scale keys. Every clip is in place: the root never moves. In the seated
   clips the feet stay on the origin and the pelvis sits behind and below,
   so Stand_Up ends exactly where Idle and Run begin.

Poses are written as rotations in degrees about the armature axes (x is the
character's left, y is behind, z is up), measured from the rest pose and
carried along by the parent bone. They are converted to each bone's local
space when keyed, so the numbers read the same on every bone.
"""
import math

import bpy
from mathutils import Euler, Quaternion, Vector

NAME = "Founder1"
FPS = 30
H = 1.25  # height in metres, soles to hair top

# Frames each bone trails the spine in one-shot clips.
LAG = {"spine_02": 0.6, "spine_03": 1.2, "neck": 2.0, "head": 2.8,
       "L_clavicle": 1.2, "R_clavicle": 1.2, "L_arm_upper": 1.8, "R_arm_upper": 1.8,
       "L_arm_lower": 2.8, "R_arm_lower": 2.8, "L_hand": 3.8, "R_hand": 3.8,
       "L_foot": 0.8, "R_foot": 0.8}


# ------------------------------------------------------------------ pose helpers

def lr(bone, rot=(0, 0, 0), right=None):
    """Same pose on both sides; the right side is mirrored unless given."""
    rx, ry, rz = rot
    return {"L_" + bone: {"rot": rot}, "R_" + bone: {"rot": right if right is not None else (rx, -ry, -rz)}}


def merge(*dicts):
    out = {}
    for d in dicts:
        out.update(d)
    return out


def tweak(pose, changes):
    out = {k: dict(v) for k, v in pose.items()}
    for bone, ch in changes.items():
        base = out.setdefault(bone, {"rot": (0, 0, 0)})
        if "rot" in ch:
            base["rot"] = tuple(a + b for a, b in zip(base.get("rot", (0, 0, 0)), ch["rot"]))
        if "loc" in ch:
            base["loc"] = tuple(a + b for a, b in zip(base.get("loc", (0, 0, 0)), ch["loc"]))
    return out


def blend(a, b, t):
    out = {}
    for bone in set(a) | set(b):
        pa, pb = a.get(bone, {"rot": (0, 0, 0)}), b.get(bone, {"rot": (0, 0, 0)})
        e = {"rot": tuple(x + (y - x) * t for x, y in zip(pa.get("rot", (0, 0, 0)), pb.get("rot", (0, 0, 0))))}
        if "twist" in pa or "twist" in pb:
            e["twist"] = pa.get("twist", 0) + (pb.get("twist", 0) - pa.get("twist", 0)) * t
        if "loc" in pa or "loc" in pb:
            e["loc"] = tuple(x + (y - x) * t for x, y in zip(pa.get("loc", (0, 0, 0)), pb.get("loc", (0, 0, 0))))
        out[bone] = e
    return out


def standing():
    return merge(
        {"pelvis": {"rot": (0, 0, 0), "loc": (0, 0, 0)}, "spine_01": {"rot": (0, 0, 0)},
         "spine_02": {"rot": (0, 0, 0)}, "spine_03": {"rot": (0, 0, 0)}, "neck": {"rot": (0, 0, 0)},
         "head": {"rot": (0, 0, 0)}},
        lr("leg_upper"), lr("leg_lower"), lr("foot"), lr("clavicle"),
        lr("arm_upper", (2, 14, 0)), lr("arm_lower", (-8, 0, 0)), lr("hand"),
    )


def seated(lean=4.0, drop=0.150, back=0.150):
    """Thighs level, shins upright, forearms resting forward on a table."""
    return merge(
        {"pelvis": {"rot": (0, 0, 0), "loc": (0, back * H, -drop * H)},
         "spine_01": {"rot": (lean, 0, 0)}, "spine_02": {"rot": (lean * 0.5, 0, 0)}, "spine_03": {"rot": (0, 0, 0)},
         "neck": {"rot": (0, 0, 0)}, "head": {"rot": (-lean, 0, 0)}},
        lr("leg_upper", (-84, 0, 6)), lr("leg_lower", (84, 0, 0)), lr("foot", (0, 0, 0)),
        lr("clavicle"), lr("arm_upper", (-30, 10, 0)), lr("arm_lower", (-58, 0, -20)),
        # The hand rests with the fingers curled forward, so with the forearm forward they point up.
        # A half turn about the bone's own length, shared by forearm and wrist, puts the palms down.
        {"L_arm_lower": {"rot": (-58, 0, -20), "twist": 90}, "R_arm_lower": {"rot": (-58, 0, 20), "twist": -90},
         "L_hand": {"rot": (0, 0, 0), "twist": 90}, "R_hand": {"rot": (0, 0, 0), "twist": -90}},
    )


# ------------------------------------------------------------------ keying

class Keyer:
    def __init__(self, arm):
        self.arm = arm
        self.rest = {b.name: b.matrix_local.to_quaternion() for b in arm.data.bones}
        self.prev = {}
        arm.animation_data_create()
        for pb in arm.pose.bones:
            pb.rotation_mode = "QUATERNION"

    def begin(self, clip):
        name = f"AN_{NAME}_{clip}"
        act = bpy.data.actions.new(name)
        act.use_fake_user = True
        self.arm.animation_data.action = act
        self.prev = {}
        self.action = act
        return act

    def key(self, frame, pose, lag=None):
        lag = lag or {}
        for pb in self.arm.pose.bones:
            if pb.name == "root":
                continue
            p = pose.get(pb.name, {"rot": (0, 0, 0)})
            r0 = self.rest[pb.name]
            q_arm = Euler([math.radians(a) for a in p.get("rot", (0, 0, 0))], "XYZ").to_quaternion()
            q = r0.inverted() @ q_arm @ r0
            if p.get("twist"):
                q = q @ Quaternion((0, 1, 0), math.radians(p["twist"]))   # roll about the bone's own length
            if pb.name in self.prev and self.prev[pb.name].dot(q) < 0:
                q.negate()                      # keep quaternion keys on one side so curves never flip
            self.prev[pb.name] = q.copy()
            f = frame + lag.get(pb.name, 0.0)
            pb.rotation_quaternion = q
            pb.keyframe_insert("rotation_quaternion", frame=f, group=pb.name)
            if pb.name == "pelvis":
                pb.location = r0.inverted() @ Vector(p.get("loc", (0, 0, 0)))
                pb.keyframe_insert("location", frame=f, group=pb.name)

    def end(self, length, loop):
        act = self.action
        for fc in _fcurves(act, self.arm):
            for kp in fc.keyframe_points:
                kp.interpolation = "BEZIER"
                kp.handle_left_type = kp.handle_right_type = "AUTO_CLAMPED"
            if loop:
                fc.modifiers.new("CYCLES")
            fc.update()
        act.frame_range = (0, length)
        act.use_frame_range = True
        act.use_cyclic = loop
        ad = self.arm.animation_data
        track = ad.nla_tracks.new()
        track.name = act.name
        strip = track.strips.new(act.name, 0, act)
        strip.mute = False
        track.mute = True                       # tracks are kept for export, not stacked in the viewport
        ad.action = None
        return {"name": act.name, "frames": length, "seconds": round(length / FPS, 2), "loop": loop}


def _fcurves(act, arm):
    if hasattr(act, "fcurves") and len(getattr(act, "fcurves", [])):
        return list(act.fcurves)
    out = []
    for layer in getattr(act, "layers", []):
        for strip in layer.strips:
            for bag in strip.channelbags:
                out.extend(bag.fcurves)
    return out


# ------------------------------------------------------------------ clips

def add_all(arm):
    k = Keyer(arm)
    stand, sit = standing(), seated()
    done = []

    # Idle: 3 s loop. Breath and a small weight shift.
    k.begin("Idle")
    for f, br, sh in ((0, 0, 0), (22, 1, 1), (45, 0, 0), (67, 1, -1), (90, 0, 0)):
        k.key(f, tweak(stand, {
            "pelvis": {"loc": (0.006 * H * sh, 0, -0.003 * H * br), "rot": (0, 1.5 * sh, 0)},
            "spine_02": {"rot": (1.2 * br, -1.5 * sh, 0)}, "spine_03": {"rot": (1.0 * br, 0, 0)},
            "head": {"rot": (-1.0 * br, 0, 2 * sh)},
            "L_arm_upper": {"rot": (0, -1.5 * br, 0)}, "R_arm_upper": {"rot": (0, 1.5 * br, 0)}}))
    done.append(k.end(90, True))

    # Sit_Idle: 4 s loop. Breathing, a slow look to one side and back.
    k.begin("Sit_Idle")
    for f, br, turn, nod in ((0, 0, 0, 0), (30, 1, 7, 1), (60, 0, 4, 0), (90, 1, -6, 2), (120, 0, 0, 0)):
        k.key(f, tweak(sit, {
            "spine_02": {"rot": (1.2 * br, 0, 0)}, "spine_03": {"rot": (1.0 * br, 0, turn * 0.25)},
            "neck": {"rot": (0, 0, turn * 0.35)}, "head": {"rot": (nod, turn * 0.2, turn * 0.65)},
            "L_clavicle": {"rot": (0, -1.5 * br, 0)}, "R_clavicle": {"rot": (0, 1.5 * br, 0)}}))
    done.append(k.end(120, True))

    # Sit_Work: 2 s loop. Alternating typing taps every 5 frames, a slow sway.
    k.begin("Sit_Work")
    for f in range(0, 61, 5):
        tap = math.cos(2 * math.pi * f / 10)
        sway = math.sin(2 * math.pi * f / 60)
        k.key(f, tweak(sit, {
            "spine_02": {"rot": (2 + sway, 0, 0)}, "spine_03": {"rot": (0, 0, 1.5 * sway)},
            "head": {"rot": (7 + 1.5 * sway, 0, -2 * sway)},
            "L_arm_lower": {"rot": (-0.5 - 3.5 * tap, 0, 0)}, "R_arm_lower": {"rot": (-0.5 + 3.5 * tap, 0, 0)},
            "L_hand": {"rot": (-2 - 8 * tap, 0, 0)}, "R_hand": {"rot": (-2 + 8 * tap, 0, 0)}}))
    done.append(k.end(60, True))

    # Stand_Up: 1.6 s. Lean in over the feet, push up, settle.
    lean = tweak(sit, {"spine_01": {"rot": (20, 0, 0)}, "spine_02": {"rot": (8, 0, 0)}, "head": {"rot": (-12, 0, 0)},
                       "pelvis": {"loc": (0, -0.03 * H, 0)},
                       "L_arm_upper": {"rot": (-12, 0, 0)}, "R_arm_upper": {"rot": (-12, 0, 0)}})
    rise = tweak(blend(lean, stand, 0.62), {"spine_01": {"rot": (8, 0, 0)},
                                            "L_arm_upper": {"rot": (14, -6, 0)}, "R_arm_upper": {"rot": (14, 6, 0)}})
    over = tweak(stand, {"pelvis": {"loc": (0, 0, 0.012 * H)}, "spine_01": {"rot": (-3, 0, 0)}, "head": {"rot": (-3, 0, 0)},
                         "L_arm_upper": {"rot": (8, -4, 0)}, "R_arm_upper": {"rot": (8, 4, 0)}})
    k.begin("Stand_Up")
    for f, p in ((0, sit), (11, lean), (24, rise), (34, over), (42, stand)):
        k.key(f, p, LAG)
    done.append(k.end(48, False))

    # Run: 16 frame loop in place. Contact, down, passing, up for each foot.
    k.begin("Run")
    for f in range(0, 17, 2):
        ph = 2 * math.pi * f / 16
        sw, lift, bob = math.sin(ph), math.cos(ph), math.cos(2 * ph)
        up = lambda x: 0.5 * (x + math.sqrt(x * x + 0.08))
        k.key(f, merge({
            "pelvis": {"rot": (0, 3 * sw, -7 * sw), "loc": (0, 0, (0.012 * bob - 0.012) * H)},
            "spine_01": {"rot": (9, 0, 3 * sw)}, "spine_02": {"rot": (3, 0, 4 * sw)}, "spine_03": {"rot": (0, 0, 6 * sw)},
            "neck": {"rot": (-4, 0, -3 * sw)}, "head": {"rot": (-6, 0, -4 * sw)},
            "L_leg_upper": {"rot": (-12 - 42 * sw, 0, 0)}, "R_leg_upper": {"rot": (-12 + 42 * sw, 0, 0)},
            "L_leg_lower": {"rot": (14 + 62 * up(lift), 0, 0)}, "R_leg_lower": {"rot": (14 + 62 * up(-lift), 0, 0)},
            "L_foot": {"rot": (-6 + 22 * up(-sw), 0, 0)}, "R_foot": {"rot": (-6 + 22 * up(sw), 0, 0)},
            "L_arm_upper": {"rot": (6 + 40 * sw, 16, 0)}, "R_arm_upper": {"rot": (6 - 40 * sw, -16, 0)},
            "L_arm_lower": {"rot": (-72 + 12 * sw, 0, 0)}, "R_arm_lower": {"rot": (-72 - 12 * sw, 0, 0)}}))
    done.append(k.end(16, True))

    # Peek: 1.5 s. Lean out to the character's left, a hand up on the edge, back in.
    out_p = tweak(stand, {
        "pelvis": {"loc": (0.035 * H, 0, -0.008 * H), "rot": (0, 4, 0)},
        "spine_01": {"rot": (0, 9, 0)}, "spine_02": {"rot": (0, 9, 0)}, "spine_03": {"rot": (0, 7, 0)},
        "neck": {"rot": (0, 3, 0)}, "head": {"rot": (0, 6, -8)},
        "L_arm_upper": {"rot": (-58, -22, 0)}, "L_arm_lower": {"rot": (-70, 0, 0)}, "L_hand": {"rot": (0, 0, -40)},
        "R_arm_upper": {"rot": (6, 6, 0)},
        "L_leg_upper": {"rot": (0, -4, 0)}, "R_leg_upper": {"rot": (0, -4, 0)}})
    k.begin("Peek")
    for f, p in ((0, stand), (11, out_p), (24, tweak(out_p, {"head": {"rot": (0, 2, 4)}})),
                 (34, blend(stand, out_p, 0.15)), (41, stand)):
        k.key(f, p, LAG)
    done.append(k.end(46, False))

    # Wave: 1.7 s. Right arm up, three waves from the elbow, down.
    up_p = tweak(stand, {
        "spine_03": {"rot": (0, -3, 0)}, "head": {"rot": (0, 5, 3)},
        "R_clavicle": {"rot": (0, 12, 0)}, "R_arm_upper": {"rot": (0, 78, 0)}, "R_arm_lower": {"rot": (8, 73, 0)},
        "R_hand": {"rot": (0, 0, -90)}})
    k.begin("Wave")
    keys = [(0, stand, 0.0), (11, up_p, 0.0)]
    for i, f in enumerate(range(14, 40, 5)):
        keys.append((f, up_p, (1 if i % 2 == 0 else -1) * (0.6 if i in (0, 5) else 1.0)))
    keys += [(41, up_p, 0.0), (52, stand, 0.0)]
    for f, p, w in keys:
        k.key(f, tweak(p, {"R_arm_lower": {"rot": (0, 19 * w, 0)}, "R_hand": {"rot": (0, 9 * w, 0)},
                           "head": {"rot": (0, 0, 1.5 * w)}}))
    done.append(k.end(56, False))
    return done
