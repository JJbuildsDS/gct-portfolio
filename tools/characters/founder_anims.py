"""Founder animation clips, written as poses rather than captured motion.

Rotations are in degrees about the armature's x, y and z axes (x is the
character's left, y is behind them, z is up), measured from the rest pose and
carried along by the parent bone. Because nothing depends on a bone's own
axes, the same clips can be keyed onto any rig that uses these bone names and
rests in a similar A-pose.

Clips: Sit_Idle, Sit_Work, Stand_Up, Run, Peek, Wave, Idle. They are baked on
every frame through anim_tools, which joins the key poses with smooth curves
and lets the head, hands and feet trail the body by a few frames.
All are in place. In the seated clips the feet stay on the origin and the
hips sit behind it, so Stand_Up ends standing exactly where Run and Idle begin.
"""
import numpy as np

from anim_tools import Spline, bake


def lr(bone, rot=(0, 0, 0), right=None):
    """Same pose on both sides. The right side is mirrored unless given."""
    rx, ry, rz = rot
    return {"Left" + bone: {"rot": rot}, "Right" + bone: {"rot": right if right is not None else (rx, -ry, -rz)}}


def merge(*dicts):
    out = {}
    for d in dicts:
        out.update(d)
    return out


def seated(h, lean=4.0, drop=0.150, back=0.150):
    """The base seated pose: thighs level, shins upright, forearms on the table."""
    return merge(
        {"Hips": {"rot": (0, 0, 0), "loc": (0, back * h, -drop * h)},
         "Spine": {"rot": (lean, 0, 0)}, "Spine1": {"rot": (lean * 0.5, 0, 0)}, "Spine2": {"rot": (0, 0, 0)},
         "Neck": {"rot": (0, 0, 0)}, "Head": {"rot": (-lean, 0, 0)}},
        lr("UpLeg", (-84, 0, 6)), lr("Leg", (84, 0, 0)), lr("Foot", (0, 0, 0)),
        lr("Shoulder", (0, 0, 0)), lr("Arm", (-30, 6, 0)), lr("ForeArm", (-58, 0, -20)), lr("Hand", (0, 0, -70)),
    )


def standing(h):
    return merge(
        {"Hips": {"rot": (0, 0, 0), "loc": (0, 0, 0)}, "Spine": {"rot": (0, 0, 0)}, "Spine1": {"rot": (0, 0, 0)},
         "Spine2": {"rot": (0, 0, 0)}, "Neck": {"rot": (0, 0, 0)}, "Head": {"rot": (0, 0, 0)}},
        lr("UpLeg"), lr("Leg"), lr("Foot"), lr("Shoulder"), lr("Arm", (0, 10, 0)), lr("ForeArm", (-8, 0, 0)), lr("Hand"),
    )


def tweak(pose, changes):
    """Copy a pose and add rotations (and locations) on top of it."""
    out = {k: dict(v) for k, v in pose.items()}
    for bone, change in changes.items():
        base = out.setdefault(bone, {"rot": (0, 0, 0)})
        if "rot" in change:
            base["rot"] = tuple(a + b for a, b in zip(base.get("rot", (0, 0, 0)), change["rot"]))
        if "loc" in change:
            base["loc"] = tuple(a + b for a, b in zip(base.get("loc", (0, 0, 0)), change["loc"]))
    return out


def blend(a, b, t):
    """Mix two poses bone by bone. Fine for the modest angles used here."""
    out = {}
    for bone in set(a) | set(b):
        pa, pb = a.get(bone, {"rot": (0, 0, 0)}), b.get(bone, {"rot": (0, 0, 0)})
        entry = {"rot": tuple(x + (y - x) * t for x, y in zip(pa.get("rot", (0, 0, 0)), pb.get("rot", (0, 0, 0))))}
        if "loc" in pa or "loc" in pb:
            entry["loc"] = tuple(x + (y - x) * t for x, y in zip(pa.get("loc", (0, 0, 0)), pb.get("loc", (0, 0, 0))))
        out[bone] = entry
    return out


# Overlapping action: how many frames each bone trails the hips (30 fps).
LAG = {
    "Hips": 0.0, "Spine": 0.6, "Spine1": 1.2, "Spine2": 1.8, "Neck": 2.6, "Head": 3.4,
    "LeftShoulder": 1.8, "RightShoulder": 1.8, "LeftArm": 2.4, "RightArm": 2.4,
    "LeftForeArm": 3.4, "RightForeArm": 3.4, "LeftHand": 4.4, "RightHand": 4.4,
    "LeftUpLeg": 0.0, "RightUpLeg": 0.0, "LeftLeg": 0.4, "RightLeg": 0.4, "LeftFoot": 0.9, "RightFoot": 0.9,
}
# Running needs the legs in step with the body, so only the top trails.
RUN_LAG = dict(LAG, LeftLeg=0.0, RightLeg=0.0, LeftFoot=0.3, RightFoot=0.3)


def soft_pos(x, k=0.08):
    """A smooth stand-in for max(x, 0), so knees and feet never snap."""
    return 0.5 * (x + np.sqrt(x * x + k))


def add_clips(anim, h):
    sit = seated(h)
    stand = standing(h)
    tau = 2 * np.pi

    # Sit_Idle: 4 s loop. Breathing, a slow look to one side and back.
    keys = []
    for f, breath, turn, nod in ((0, 0, 0, 0), (30, 1, 7, 1), (60, 0, 4, 0), (90, 1, -6, 2), (120, 0, 0, 0)):
        keys.append((f, tweak(sit, {
            "Spine1": {"rot": (1.2 * breath, 0, 0)}, "Spine2": {"rot": (1.0 * breath, 0, turn * 0.25)},
            "Neck": {"rot": (0, 0, turn * 0.35)}, "Head": {"rot": (nod, turn * 0.2, turn * 0.65)},
            "LeftShoulder": {"rot": (0, -1.5 * breath, 0)}, "RightShoulder": {"rot": (0, 1.5 * breath, 0)},
        })))
    bake(anim, "Sit_Idle", Spline(keys, loop=True), 120, LAG)

    # Sit_Work: 2 s loop. Smooth alternating typing and a gentle sway.
    def work(t):
        sway = np.sin(tau * t / 60.0)
        tap = np.sin(tau * t / 10.0)
        return tweak(sit, {
            "Spine1": {"rot": (2 + sway, 0, 0)}, "Spine2": {"rot": (0, 0, 1.5 * sway)},
            "Head": {"rot": (7 + 1.5 * sway, 0, -2 * sway)},
            "LeftForeArm": {"rot": (-0.5 - 3.5 * tap, 0, 0)}, "RightForeArm": {"rot": (-0.5 + 3.5 * tap, 0, 0)},
            "LeftHand": {"rot": (-2 - 8 * tap, 0, 0)}, "RightHand": {"rot": (-2 + 8 * tap, 0, 0)},
        })
    bake(anim, "Sit_Work", work, 60, LAG)

    # Stand_Up: 1.4 s. Lean in, push up over the feet, settle.
    lean = tweak(sit, {"Spine": {"rot": (20, 0, 0)}, "Spine1": {"rot": (8, 0, 0)}, "Head": {"rot": (-12, 0, 0)},
                       "Hips": {"loc": (0, -0.03 * h, 0)}, "LeftArm": {"rot": (-12, 0, 0)}, "RightArm": {"rot": (-12, 0, 0)}})
    rise = blend(lean, stand, 0.62)
    rise = tweak(rise, {"Spine": {"rot": (8, 0, 0)}, "LeftArm": {"rot": (14, -6, 0)}, "RightArm": {"rot": (14, 6, 0)}})
    over = tweak(stand, {"Hips": {"loc": (0, 0, 0.012 * h)}, "Spine": {"rot": (-3, 0, 0)}, "Head": {"rot": (-3, 0, 0)},
                         "LeftArm": {"rot": (8, -4, 0)}, "RightArm": {"rot": (8, 4, 0)}})
    bake(anim, "Stand_Up", Spline([(0, sit), (11, lean), (24, rise), (34, over), (42, stand)]), 47, LAG)

    # Run: 16 frame loop, in place.
    def run(t):
        ph = tau * t / 16.0
        swing, lift = np.sin(ph), np.cos(ph)
        bob = np.cos(2 * ph)
        return {
            "Hips": {"rot": (0, 3 * swing, -7 * swing), "loc": (0, 0, (0.012 * bob - 0.012) * h)},
            "Spine": {"rot": (9, 0, 3 * swing)}, "Spine1": {"rot": (3, 0, 4 * swing)}, "Spine2": {"rot": (0, 0, 6 * swing)},
            "Neck": {"rot": (-4, 0, -3 * swing)}, "Head": {"rot": (-6, 0, -4 * swing)},
            "LeftUpLeg": {"rot": (-12 - 42 * swing, 0, 0)}, "RightUpLeg": {"rot": (-12 + 42 * swing, 0, 0)},
            "LeftLeg": {"rot": (14 + 62 * soft_pos(lift), 0, 0)}, "RightLeg": {"rot": (14 + 62 * soft_pos(-lift), 0, 0)},
            "LeftFoot": {"rot": (-6 + 22 * soft_pos(-swing), 0, 0)}, "RightFoot": {"rot": (-6 + 22 * soft_pos(swing), 0, 0)},
            "LeftShoulder": {"rot": (0, 0, 0)}, "RightShoulder": {"rot": (0, 0, 0)},
            "LeftArm": {"rot": (6 + 40 * swing, 12, 0)}, "RightArm": {"rot": (6 - 40 * swing, -12, 0)},
            "LeftForeArm": {"rot": (-72 + 12 * swing, 0, 0)}, "RightForeArm": {"rot": (-72 - 12 * swing, 0, 0)},
            "LeftHand": {"rot": (0, 0, 0)}, "RightHand": {"rot": (0, 0, 0)},
        }
    bake(anim, "Run", run, 16, RUN_LAG)

    # Peek: 1.5 s. Lean out to the character's left, one hand up on the edge, back in.
    out_pose = tweak(stand, {
        "Hips": {"loc": (0.035 * h, 0, -0.008 * h), "rot": (0, 4, 0)},
        "Spine": {"rot": (0, 9, 0)}, "Spine1": {"rot": (0, 9, 0)}, "Spine2": {"rot": (0, 7, 0)},
        "Neck": {"rot": (0, 3, 0)}, "Head": {"rot": (0, 6, -8)},
        "LeftArm": {"rot": (-58, -22, 0)}, "LeftForeArm": {"rot": (-70, 0, 0)}, "LeftHand": {"rot": (0, 0, -40)},
        "RightArm": {"rot": (6, 10, 0)},
        "LeftUpLeg": {"rot": (0, -4, 0)}, "RightUpLeg": {"rot": (0, -4, 0)},
    })
    look = tweak(out_pose, {"Head": {"rot": (0, 2, 4)}})
    bake(anim, "Peek", Spline([(0, stand), (11, out_pose), (24, look), (34, blend(stand, out_pose, 0.15)), (41, stand)]), 46, LAG)

    # Wave: 1.7 s. Right arm up, three smooth waves, down.
    up = tweak(stand, {
        "Spine2": {"rot": (0, -3, 0)}, "Head": {"rot": (0, 5, 3)},
        "RightShoulder": {"rot": (0, 12, 0)}, "RightArm": {"rot": (0, 92, 0)}, "RightForeArm": {"rot": (8, 73, 0)},
        "RightHand": {"rot": (0, 0, -90)},
    })
    raise_arm = Spline([(0, stand), (11, up), (40, up), (51, stand)])

    def wave(t):
        pose = raise_arm(t)
        env = np.clip((t - 8) / 6.0, 0, 1) * np.clip((44 - t) / 6.0, 0, 1)
        env = env * env * (3 - 2 * env)
        w = np.sin(tau * (t - 11) / 10.0) * env
        return tweak(pose, {"RightForeArm": {"rot": (0, 19 * w, 0)}, "RightHand": {"rot": (0, 9 * w, 0)},
                            "Head": {"rot": (0, 0, 1.5 * w)}})
    bake(anim, "Wave", wave, 56, LAG)

    # Idle: 3 s loop, standing. Breath and a small weight shift.
    keys = []
    for f, breath, shift in ((0, 0, 0), (22, 1, 1), (45, 0, 0), (67, 1, -1), (90, 0, 0)):
        keys.append((f, tweak(stand, {
            "Hips": {"loc": (0.006 * h * shift, 0, -0.003 * h * breath), "rot": (0, 1.5 * shift, 0)},
            "Spine1": {"rot": (1.2 * breath, -1.5 * shift, 0)}, "Spine2": {"rot": (1.0 * breath, 0, 0)},
            "Head": {"rot": (-1.0 * breath, 0, 2 * shift)},
            "LeftArm": {"rot": (0, -1.5 * breath, 0)}, "RightArm": {"rot": (0, 1.5 * breath, 0)},
        })))
    bake(anim, "Idle", Spline(keys, loop=True), 90, LAG)
