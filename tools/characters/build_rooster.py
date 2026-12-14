"""Builds the GCT rooster as a rigged, animated GLB.

Usage: python build_rooster.py <output.glb>

The rooster is modelled by hand from the approved Phase 2A sheet: a pear body,
a lobed comb, a diamond beak with a wattle, two wings, a tail fan, two legs and
flat-top sunglasses that never come off. Shapes are smooth unions of simple
solids, so there are no textures: three flat brand colours carry the look.
"""
import os
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import sdf  # noqa: E402
import rig  # noqa: E402
import props  # noqa: E402

# Brand book values (docs/phase-1/DIRECTION.md)
MALAI_CREAM = "#FAF1E0"
TIKKA_RED = "#C40042"
TANDOOR_BLACK = "#0A0A0A"

HEIGHT = 0.5  # metres from the ground to the top of the comb
S = HEIGHT    # the shape below is written for a rooster one unit tall


def v(*xyz):
    return tuple(c * S for c in xyz)


# ---------------------------------------------------------------- shapes

def body_parts(p):
    """Signed distances of each cream part, so weights can tell them apart."""
    lower = sdf.ellipsoid(p, v(0, 0.005, 0.30), v(0.283, 0.272, 0.26))
    middle = sdf.ellipsoid(p, v(0, 0, 0.53), v(0.21, 0.21, 0.20))
    upper = sdf.ellipsoid(p, v(0, -0.015, 0.73), v(0.15, 0.15, 0.155))
    torso = sdf.smin(sdf.smin(lower, middle, 0.12 * S), upper, 0.12 * S)
    torso = sdf.smax(torso, 0.15 * S - p[..., 2], 0.08 * S)  # flatter underside

    # The sheet's front and back views show a three lobe comb fanned left to
    # right, like the logo. Its side view repeats the fan, which one solid
    # shape cannot do, so the model follows the front view.
    comb_specs = [
        ((0, -0.01, 0.932), (0.052, 0.052, 0.080), (0, 0, 0)),
        ((0.084, -0.01, 0.896), (0.049, 0.050, 0.070), (0, 44, 0)),
        ((-0.084, -0.01, 0.896), (0.049, 0.050, 0.070), (0, -44, 0)),
    ]
    comb = sdf.smin_all([sdf.ellipsoid(p, v(*c), v(*r), sdf.rot_matrix(*e)) for c, r, e in comb_specs], 0.018 * S)

    wings = []
    for side in (1, -1):
        wings.append(sdf.ellipsoid(
            p, v(side * 0.272, 0.03, 0.42), v(0.048, 0.084, 0.160),
            sdf.rot_matrix(-30, side * -12, side * 6)))

    tail_specs = [
        ((0, 0.300, 0.455), (0.046, 0.050, 0.105), (-40, 0, 0)),
        ((0.066, 0.285, 0.400), (0.040, 0.045, 0.085), (-58, 0, -35)),
        ((-0.066, 0.285, 0.400), (0.040, 0.045, 0.085), (-58, 0, 35)),
    ]
    tail = sdf.smin_all([sdf.ellipsoid(p, v(*c), v(*r), sdf.rot_matrix(*e)) for c, r, e in tail_specs], 0.02 * S)
    return {"torso": torso, "comb": comb, "wing.L": wings[0], "wing.R": wings[1], "tail": tail}


def body_sdf(p):
    parts = body_parts(p)
    d = sdf.smin(parts["torso"], parts["comb"], 0.022 * S)
    d = sdf.smin(d, parts["wing.L"], 0.012 * S)
    d = sdf.smin(d, parts["wing.R"], 0.012 * S)
    d = sdf.smin(d, parts["tail"], 0.02 * S)
    return d


def torso_front_y(z, x=0.0):
    """y of the torso's front surface at height z (unit space), by bisection."""
    lo, hi = -0.6, 0.0
    for _ in range(40):
        mid = (lo + hi) / 2
        d = body_parts(np.array([[x * S, mid * S, z * S]]))["torso"][0]
        lo, hi = (lo, mid) if d < 0 else (mid, hi)
    return (lo + hi) / 2


def leg_parts(p):
    out = {}
    for name, side in (("L", 1), ("R", -1)):
        x = side * 0.108
        shin = sdf.capsule(p, v(x, 0.01, 0.24), v(x, 0.01, 0.045), 0.040 * S)
        toes = [
            sdf.round_cone(p, v(x, 0.0, 0.042), v(x, -0.112, 0.034), 0.036 * S, 0.040 * S),
            sdf.round_cone(p, v(x, 0.0, 0.042), v(x + 0.068, -0.088, 0.034), 0.034 * S, 0.038 * S),
            sdf.round_cone(p, v(x, 0.0, 0.042), v(x - 0.068, -0.088, 0.034), 0.034 * S, 0.038 * S),
            sdf.round_cone(p, v(x, 0.01, 0.042), v(x, 0.052, 0.032), 0.034 * S, 0.028 * S),
        ]
        foot = sdf.smin_all(toes, 0.012 * S)
        foot = sdf.smax(foot, -(p[..., 2] - 0.0), 0.006 * S)  # flat sole on the ground
        out["shin." + name] = shin
        out["foot." + name] = foot
    return out


def face_parts(p):
    beak_z = 0.632
    beak_y = torso_front_y(beak_z) + 0.012
    beak = sdf.octahedron(p, v(0, beak_y, beak_z), v(0.060, 0.085, 0.066), rounding=0.006 * S)
    top_z, low_z = 0.585, 0.462
    top = (0, torso_front_y(top_z) - 0.004, top_z)
    low = (0, torso_front_y(low_z) - 0.012, low_z)
    wattle = sdf.round_cone(p, v(*top), v(*low), 0.014 * S, 0.046 * S)
    return {"beak": beak, "wattle": wattle}


def red_sdf(p):
    legs = leg_parts(p)
    face = face_parts(p)
    d = sdf.smin(legs["shin.L"], legs["foot.L"], 0.02 * S)
    d = np.minimum(d, sdf.smin(legs["shin.R"], legs["foot.R"], 0.02 * S))
    d = np.minimum(d, sdf.smin(face["beak"], face["wattle"], 0.01 * S))
    return d


# ---------------------------------------------------------------- build

def build(out_path):
    rig.reset_scene()
    cream = rig.make_material("Rooster_Cream", MALAI_CREAM, roughness=0.9)
    red = rig.make_material("Rooster_Red", TIKKA_RED, roughness=0.8)
    black = rig.make_material("Rooster_Shades", TANDOOR_BLACK, roughness=0.35)

    cell = 0.0045 * S
    bv, bf = sdf.mesh_from_sdf(body_sdf, v(-0.38, -0.36, 0.12), v(0.38, 0.46, 1.04), cell)
    body = rig.make_mesh_object("Rooster_Body", bv, bf, cream, target_tris=9000)
    rv, rf = sdf.mesh_from_sdf(red_sdf, v(-0.26, -0.40, -0.02), v(0.26, 0.12, 0.72), cell * 0.75)
    reds = rig.make_mesh_object("Rooster_Red", rv, rf, red, target_tris=5000)

    lens_z = 0.742
    frame_obj, lens_obj = props.make_glasses(
        "Rooster_Sunglasses", shape="half", lens_width=0.165 * S, lens_height=0.096 * S,
        gap=0.010 * S, centre=v(0, torso_front_y(lens_z - 0.035) - 0.012, lens_z),
        wrap_radius=0.26 * S, lens_material=black, frame_material=black,
        lens_thickness=0.016 * S, bar=(0.022 * S, 0.02 * S), arm_length=0.25 * S,
        arm_radius=0.010 * S, arm_drop=0.06 * S, bevel=0.003 * S)
    import bpy
    bpy.ops.object.select_all(action="DESELECT")
    frame_obj.select_set(True)
    lens_obj.select_set(True)
    bpy.context.view_layer.objects.active = lens_obj
    bpy.ops.object.join()
    shades = lens_obj
    shades.name = shades.data.name = "Rooster_Sunglasses"

    arm = rig.make_armature("Rooster", [
        {"name": "root", "head": v(0, 0, 0), "tail": v(0, 0, 0.1)},
        {"name": "body", "head": v(0, 0, 0.22), "tail": v(0, 0, 0.5), "parent": "root"},
        {"name": "head", "head": v(0, 0, 0.5), "tail": v(0, 0, 0.86), "parent": "body"},
        {"name": "comb", "head": v(0, 0, 0.86), "tail": v(0, 0, 1.0), "parent": "head"},
        {"name": "wattle", "head": v(0, torso_front_y(0.585), 0.585), "tail": v(0, torso_front_y(0.44), 0.44), "parent": "head"},
        {"name": "wing.L", "head": v(0.235, 0.0, 0.555), "tail": v(0.30, 0.07, 0.30), "parent": "body"},
        {"name": "wing.R", "head": v(-0.235, 0.0, 0.555), "tail": v(-0.30, 0.07, 0.30), "parent": "body"},
        {"name": "tail", "head": v(0, 0.235, 0.40), "tail": v(0, 0.35, 0.54), "parent": "body"},
        {"name": "leg.L", "head": v(0.108, 0.01, 0.22), "tail": v(0.108, 0.01, 0.05), "parent": "body"},
        {"name": "foot.L", "head": v(0.108, 0.01, 0.05), "tail": v(0.108, -0.10, 0.02), "parent": "leg.L"},
        {"name": "leg.R", "head": v(-0.108, 0.01, 0.22), "tail": v(-0.108, 0.01, 0.05), "parent": "body"},
        {"name": "foot.R", "head": v(-0.108, 0.01, 0.05), "tail": v(-0.108, -0.10, 0.02), "parent": "leg.R"},
    ])

    # Weights come from the shapes themselves: a vertex belongs to the part
    # whose surface it sits on, with a soft hand-over where parts meet.
    p = rig.vertex_positions(body)
    parts = body_parts(p)
    away = rig.smoothstep(0.004 * S, 0.04 * S, parts["torso"])  # 0 on the torso, 1 well clear of it
    w_comb = (1.0 - rig.smoothstep(0.0, 0.03 * S, parts["comb"])) * away
    w_wl = (1.0 - rig.smoothstep(0.0, 0.02 * S, parts["wing.L"])) * away
    w_wr = (1.0 - rig.smoothstep(0.0, 0.02 * S, parts["wing.R"])) * away
    w_tail = (1.0 - rig.smoothstep(0.0, 0.03 * S, parts["tail"])) * away
    rest = np.clip(1.0 - w_comb - w_wl - w_wr - w_tail, 0.0, 1.0)
    head_share = rig.smoothstep(0.40 * S, 0.68 * S, p[:, 2])
    rig.skin(body, arm, {
        "body": rest * (1.0 - head_share), "head": rest * head_share, "comb": w_comb,
        "wing.L": w_wl, "wing.R": w_wr, "tail": w_tail,
    })

    p = rig.vertex_positions(reds)
    face = face_parts(p)
    is_face = p[:, 2] > 0.33 * S
    w_wattle = np.where(is_face, rig.smoothstep(0.585 * S, 0.53 * S, p[:, 2]), 0.0)
    w_head = np.where(is_face, 1.0 - w_wattle, 0.0)
    w_foot = rig.smoothstep(0.075 * S, 0.045 * S, p[:, 2])
    left = p[:, 0] > 0
    legs = ~is_face
    rig.skin(reds, arm, {
        "head": w_head, "wattle": w_wattle,
        "leg.L": np.where(legs & left, 1.0 - w_foot, 0.0), "foot.L": np.where(legs & left, w_foot, 0.0),
        "leg.R": np.where(legs & ~left, 1.0 - w_foot, 0.0), "foot.R": np.where(legs & ~left, w_foot, 0.0),
    })

    p = rig.vertex_positions(shades)
    rig.skin(shades, arm, {"head": np.ones(len(p))})

    animate(arm)
    rig.export_glb(out_path)
    return {o.name: len(o.data.polygons) for o in (body, reds, shades)}


# ---------------------------------------------------------------- motion

def animate(arm):
    a = rig.Animator(arm)
    d = S  # distances in the poses scale with the rooster

    # Idle: slow breath, a small head tilt, wattle and tail drifting. 3 s loop.
    a.begin("Idle")
    for f, breath, tilt in ((0, 0.0, 0), (22, 1.0, 2), (45, 0.0, 0), (67, 1.0, -2), (90, 0.0, 0)):
        a.key(f, {
            "body": {"loc": (0, 0, -0.006 * d * breath)},
            "head": {"rot": (1.5 * breath, tilt, 0), "loc": (0, 0, 0.004 * d * breath)},
            "comb": {"rot": (-2 * breath, -tilt * 1.5, 0)},
            "wattle": {"rot": (3 * breath, 0, tilt * 2)},
            "wing.L": {"rot": (0, -3 * breath, 0)},
            "wing.R": {"rot": (0, 3 * breath, 0)},
            "tail": {"rot": (4 * breath, 0, tilt * 2)},
        })

    # Run: 12 frame loop, in place. Legs scissor, body bobs twice per cycle.
    a.begin("Run")
    for f in range(0, 13):
        t = (f % 12) / 12.0
        swing = np.sin(2 * np.pi * t)
        lift = np.cos(2 * np.pi * t)
        bob = abs(np.sin(2 * np.pi * t))
        a.key(f, {
            "root": {"rot": (0, 0, 0)},
            "body": {"rot": (-10, 0, 5 * swing), "loc": (0, 0, (0.02 * bob - 0.008) * d)},
            "head": {"rot": (4 + 3 * bob, 0, -4 * swing), "loc": (0, 0, -0.006 * d * bob)},
            "comb": {"rot": (10 - 12 * bob, 0, 0)},
            "wattle": {"rot": (14 - 18 * bob, 0, 6 * swing)},
            "wing.L": {"rot": (0, -22 - 14 * bob, -8 * swing)},
            "wing.R": {"rot": (0, 22 + 14 * bob, -8 * swing)},
            "tail": {"rot": (10 - 14 * bob, 0, 8 * swing)},
            "leg.L": {"rot": (10 + 46 * swing, 0, 0), "loc": (0, 0, 0.02 * d * max(lift, 0))},
            "foot.L": {"rot": (-18 * swing + 22 * max(lift, 0), 0, 0)},
            "leg.R": {"rot": (10 - 46 * swing, 0, 0), "loc": (0, 0, 0.02 * d * max(-lift, 0))},
            "foot.R": {"rot": (18 * swing + 22 * max(-lift, 0), 0, 0)},
        })

    # Peek: lean out to the rooster's left from behind an edge, hold, return. 1.3 s.
    a.begin("Peek")
    for f, lean, look in ((0, 0, 0), (8, 1.1, 0.6), (12, 1.0, 1.0), (24, 1.0, 1.0), (27, 1.0, 0.7), (34, -0.08, 0), (39, 0, 0)):
        a.key(f, {
            "root": {"rot": (0, 0, 0)},
            "body": {"rot": (0, 20 * lean, 0), "loc": (0.03 * d * lean, 0, -0.012 * d * abs(lean))},
            "head": {"rot": (0, 14 * lean, -10 * look)},
            "comb": {"rot": (0, -14 * (lean - look * 0.4), 0)},
            "wattle": {"rot": (0, -16 * lean, 0)},
            "wing.L": {"rot": (0, -26 * max(lean, 0), 0)},
            "wing.R": {"rot": (0, 6 * lean, 0)},
            "tail": {"rot": (0, 0, 10 * lean)},
            "leg.L": {"rot": (0, -20 * lean, 0)},
            "leg.R": {"rot": (0, -20 * lean, 0)},
        })

    # Wave: the right wing lifts and flaps three times. 1.5 s.
    a.begin("Wave")
    frames = [(0, 0, 0), (7, 1, 0), (12, 1, 1), (17, 1, -1), (22, 1, 1), (27, 1, -1), (32, 1, 1), (38, 0.3, 0), (45, 0, 0)]
    for f, up, flap in frames:
        a.key(f, {
            "body": {"rot": (0, -5 * up, 0), "loc": (0, 0, 0.006 * d * up)},
            "head": {"rot": (-3 * up, -6 * up, 0)},
            "comb": {"rot": (0, 5 * flap * up, 0)},
            "wattle": {"rot": (0, 0, 6 * flap * up)},
            "wing.R": {"rot": (0, 78 * up + 20 * flap * up, 0), "scale": 1.0 + 0.06 * up},
            "wing.L": {"rot": (0, -8 * up, 0)},
            "tail": {"rot": (6 * up, 0, 6 * flap * up)},
        })
    a.finish()


if __name__ == "__main__":
    args = [x for x in sys.argv[1:] if not x.startswith("-")]
    out = args[-1] if args else "rooster.glb"
    print(build(out))
