"""Founder 1, code route: the final rigged, animated GLB.

Input is the .blend saved by body_preview.py (which holds the head, hair, eyes,
lids and brows from head_preview.py plus the clothes). This script:
1. remakes the upper eyelids as full caps so they can blink,
2. cuts every mesh down to a web budget and joins parts into named meshes,
3. adds the rooster-style sunglasses as a separate prop,
4. builds the humanoid rig (same bone names as the plugin route) plus eye and
   upper-lid bones,
5. weights the meshes, keys the seven clips, then keys smooth eye moves and
   blinks into every clip,
6. exports a GLB.

usage: blender-python build_founder1.py <in.blend> <out.glb> [--blend out.blend]
"""
import json
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.path.insert(0, os.path.join(os.path.dirname(HERE), "plugin_route"))

import bpy  # noqa: E402
import numpy as np  # noqa: E402
from mathutils import Euler, Quaternion, Vector  # noqa: E402

import head_sdf as H  # noqa: E402
from blend_util import sdf_object, principled, assign  # noqa: E402

NAME = "Founder1"
P = f"SM_Char_{NAME}_"

# Face budget per finished mesh (triangles). About 110k in all.
BUDGET = {"Head": 22000, "Hair": 40000, "Hoodie": 15000, "Cords": 1200, "Tee": 1200, "Trousers": 7000,
          "Shoes": 4000, "Soles": 2000, "Laces": 1200, "Hands": 7000, "Brow": 1000, "Lash": 900,
          "LidLow": 1100, "LidUp": 2200}

BONES = [  # name, head, tail, parent: plugin humanoid names, joints moved to this body
    ("root", (0, 0, 0), (0, 0.10, 0), None),
    ("pelvis", (0, 0.0, 0.43), (0, 0.0, 0.50), "root"),
    ("spine_01", (0, 0.0, 0.50), (0, 0.004, 0.60), "pelvis"),
    ("spine_02", (0, 0.004, 0.60), (0, 0.010, 0.70), "spine_01"),
    ("spine_03", (0, 0.010, 0.70), (0, 0.010, 0.84), "spine_02"),
    ("neck", (0, 0.010, 0.84), (0, 0.004, 0.93), "spine_03"),
    ("head", (0, 0.004, 0.93), (0, 0.004, 1.22), "neck"),
    ("L_clavicle", (0.03, 0.010, 0.80), (0.195, 0.012, 0.808), "spine_03"),
    ("L_arm_upper", (0.195, 0.012, 0.808), (0.262, 0.018, 0.672), "L_clavicle"),
    ("L_arm_lower", (0.262, 0.018, 0.672), (0.300, -0.004, 0.505), "L_arm_upper"),
    ("L_hand", (0.300, -0.004, 0.505), (0.302, -0.012, 0.385), "L_arm_lower"),
    ("L_leg_upper", (0.090, 0.0, 0.420), (0.112, 0.0, 0.245), "pelvis"),
    ("L_leg_lower", (0.112, 0.0, 0.245), (0.150, 0.004, 0.080), "L_leg_upper"),
    ("L_foot", (0.150, 0.004, 0.080), (0.180, -0.085, 0.028), "L_leg_lower"),
    ("L_toe", (0.180, -0.085, 0.028), (0.196, -0.150, 0.026), "L_foot"),
    ("L_eye", tuple(H.EYE_L), tuple(H.EYE_L + [0, -0.03, 0]), "head"),
    ("L_lid_up", tuple(H.EYE_L), tuple(H.EYE_L + [0, -0.02, 0.012]), "head"),
]

BLINK_DEG = 110.0     # upper lid swing that closes the eye down to the lower lid


# ------------------------------------------------------------------ helpers

def active(o):
    bpy.ops.object.select_all(action="DESELECT")
    o.select_set(True)
    bpy.context.view_layer.objects.active = o


def decimate(o, faces):
    n = len(o.data.polygons)
    if n > faces:
        mod = o.modifiers.new("dec", "DECIMATE")
        mod.ratio = faces / n
        active(o)
        bpy.ops.object.modifier_apply(modifier=mod.name)
    for p in o.data.polygons:
        p.use_smooth = True
    return o


def join(objs, name):
    active(objs[0])
    for o in objs[1:]:
        o.select_set(True)
    bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active
    o.name = o.data.name = name
    return o


def build_shades():
    """The rooster's flat-top black shades, sized to this head. A separate prop the site hides on load."""
    import bmesh
    parts = []
    for side in (-1, 1):
        bpy.ops.mesh.primitive_circle_add(vertices=48, radius=1.0, fill_type="NGON")
        o = bpy.context.object
        for v in o.data.vertices:
            x, z = v.co.x, min(v.co.y, 0.62)          # flat top edge, like the rooster's pair
            v.co = Vector((x * 0.041, 0.0, z * 0.031))
        o.location = (side * 0.049, -0.163, 1.054)
        o.rotation_euler = (math.radians(-4), 0, side * math.radians(-8))
        bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
        so = o.modifiers.new("solid", "SOLIDIFY")
        so.thickness = 0.005
        active(o)
        bpy.ops.object.modifier_apply(modifier=so.name)
        parts.append(o)

    def box(c, size, rot=(0, 0, 0)):
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=c, rotation=rot)
        o = bpy.context.object
        o.scale = size
        bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
        bv = o.modifiers.new("bevel", "BEVEL")
        bv.width, bv.segments = min(size) * 0.3, 2
        bpy.ops.object.modifier_apply(modifier=bv.name)
        return o
    parts.append(box((0, -0.165, 1.0705), (0.196, 0.006, 0.007)))
    for s in (-1, 1):
        parts.append(box((s * 0.111, -0.075, 1.068), (0.005, 0.175, 0.006), (0, 0, s * math.radians(-3))))
    o = join(parts, P + "Sunglasses")
    assign(o, principled("MAT_Plastic_Shades", "#111111", 0.22, coat=0.6))
    return o


# ------------------------------------------------------------------ rig and weights

def build_rig():
    data = bpy.data.armatures.new(f"ARM_{NAME}")
    arm = bpy.data.objects.new(f"ARM_{NAME}", data)
    bpy.context.scene.collection.objects.link(arm)
    active(arm)
    bpy.ops.object.mode_set(mode="EDIT")
    eb = data.edit_bones
    spec = list(BONES)
    for name, h, t, parent in BONES:
        if name.startswith("L_"):
            m = lambda p: (-p[0], p[1], p[2])
            spec.append((name.replace("L_", "R_"), m(h), m(t), parent.replace("L_", "R_") if parent.startswith("L_") else parent))
    for name, h, t, parent in spec:
        b = eb.new(name)
        b.head, b.tail, b.roll = Vector(h), Vector(t), 0.0
        if parent:
            b.parent = eb[parent]
            b.use_connect = (Vector(eb[parent].tail) - b.head).length < 1e-5 and parent != "root"
        b.use_deform = name != "root"
    bpy.ops.object.mode_set(mode="OBJECT")
    return arm


def attach(mesh, arm):
    mesh.parent = arm
    mod = mesh.modifiers.new("armature", "ARMATURE")
    mod.object = arm


def set_weights(mesh, arm, weights):
    """weights: dict bone -> array over vertices."""
    for b in arm.data.bones:
        if b.use_deform and b.name not in mesh.vertex_groups:
            mesh.vertex_groups.new(name=b.name)
    for bone, w in weights.items():
        g = mesh.vertex_groups[bone]
        for i, wi in enumerate(w):
            if wi > 1e-4:
                g.add([i], float(wi), "REPLACE")
    attach(mesh, arm)


def rigid(mesh, arm, bone):
    set_weights(mesh, arm, {bone: np.ones(len(mesh.data.vertices))})


def smooth01(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def head_weights(mesh, arm):
    z = np.array([v.co.z for v in mesh.data.vertices])
    h = smooth01(0.905, 0.955, z)
    sp = 1 - smooth01(0.830, 0.875, z)
    n = np.clip(1 - h - sp, 0, 1)
    set_weights(mesh, arm, {"head": h, "neck": n, "spine_03": sp})


def bone_seg(arm, name):
    b = arm.data.bones[name]
    return np.array(b.head_local[:]), np.array(b.tail_local[:])


def spine_split(z):
    """Torso height to spine bones, blended over 4 cm at each joint."""
    j = [0.50, 0.60, 0.70]
    s1, s2, s3 = (smooth01(v - 0.02, v + 0.02, z) for v in j)
    return {"pelvis": 1 - s1, "spine_01": s1 - s2, "spine_02": s2 - s3, "spine_03": s3}


def hoodie_weights(mesh, arm):
    """Sleeves follow the arms, the body follows the spine. Heat weights let the arm
    bones pull the chest along, so the split is made from distances instead: a vertex
    belongs to the sleeve when it is nearer the arm bones than the torso surface."""
    co = np.array([v.co[:] for v in mesh.data.vertices])
    x, y, z = co[:, 0], co[:, 1], co[:, 2]
    w = {k: np.zeros(len(co)) for k in ("neck",)}
    torso = spine_split(z)
    d_axis = np.hypot(x, y * 0.95) - 0.165
    neck = smooth01(0.85, 0.90, z) * 0.35
    for side, sgn in (("L_", 1), ("R_", -1)):
        mine = (sgn * x > 0).astype(float)
        du = seg_dist(co, *bone_seg(arm, side + "arm_upper"))
        dl = seg_dist(co, *bone_seg(arm, side + "arm_lower"))
        a = smooth01(-0.025, 0.025, d_axis - np.minimum(du, dl)) * mine
        lower = smooth01(-0.015, 0.015, du - dl)
        clav = smooth01(0.10, 0.19, sgn * x) * smooth01(0.70, 0.80, z) * mine * (1 - a)
        w[side + "arm_upper"] = a * (1 - lower)
        w[side + "arm_lower"] = a * lower
        w[side + "clavicle"] = clav * 0.6
    arm_total = sum(w[k] for k in w if "arm" in k)
    clav_total = w["L_clavicle"] + w["R_clavicle"]
    rest = np.clip(1 - arm_total - clav_total, 0, 1)
    for k, v in torso.items():
        w[k] = v * rest * (1 - neck)
    w["neck"] = rest * neck
    set_weights(mesh, arm, w)


def trouser_weights(mesh, arm):
    co = np.array([v.co[:] for v in mesh.data.vertices])
    x, z = co[:, 0], co[:, 2]
    leg = 1 - smooth01(0.36, 0.45, z)
    knee = smooth01(0.275, 0.215, z)
    w = {"pelvis": 1 - leg}
    for side, sgn in (("L_", 1), ("R_", -1)):
        s = smooth01(-0.02, 0.02, sgn * x)
        w[side + "leg_upper"] = leg * s * (1 - knee)
        w[side + "leg_lower"] = leg * s * knee
    set_weights(mesh, arm, w)


def seg_dist(p, a, b):
    ab = b - a
    t = np.clip(((p - a) @ ab) / (ab @ ab), 0, 1)
    return np.linalg.norm(p - (a + t[:, None] * ab), axis=1)


def auto_weights(mesh, arm, allowed):
    """Bone heat weights limited to the bones that may move this garment. A vertex left
    without weight gets the nearest allowed bone. Then smooth, limit to 4, normalise."""
    active(mesh)
    arm.select_set(True)
    bpy.context.view_layer.objects.active = arm
    bpy.ops.object.parent_set(type="ARMATURE_AUTO")
    for g in list(mesh.vertex_groups):
        if g.name not in allowed:
            mesh.vertex_groups.remove(g)
    for b in allowed:
        if b not in mesh.vertex_groups:
            mesh.vertex_groups.new(name=b)
    co = np.array([v.co[:] for v in mesh.data.vertices])
    bones = {b.name: (np.array(b.head_local[:]), np.array(b.tail_local[:])) for b in arm.data.bones if b.name in allowed}
    names = list(bones)
    dist = np.stack([seg_dist(co, *bones[n]) for n in names], 1)
    empty = 0
    for v in mesh.data.vertices:
        if sum(g.weight for g in v.groups) < 1e-3:
            mesh.vertex_groups[names[int(np.argmin(dist[v.index]))]].add([v.index], 1.0, "REPLACE")
            empty += 1
    active(mesh)
    bpy.ops.object.mode_set(mode="WEIGHT_PAINT")
    bpy.ops.object.vertex_group_smooth(group_select_mode="ALL", factor=0.5, repeat=3)
    bpy.ops.object.vertex_group_limit_total(group_select_mode="ALL", limit=4)
    bpy.ops.object.vertex_group_normalize_all(lock_active=False)
    bpy.ops.object.mode_set(mode="OBJECT")
    return empty


# ------------------------------------------------------------------ eyes and blinks

# Gaze keys per clip: (frame, yaw, pitch) in degrees. Yaw + turns the eyes to the
# character's left, pitch + looks down. Moves take 3 to 4 frames and ease in and out,
# like a real saccade; holds in between keep the eyes alive without drifting.
GAZE = {
    "Idle": [(0, 0, 0), (14, 0, 0), (18, 13, -2), (38, 13, -2), (42, -9, 1), (62, -9, 1), (66, 0, 0), (90, 0, 0)],
    "Sit_Idle": [(0, 0, 0), (20, 0, 0), (24, 15, 0), (50, 15, 0), (54, 5, 1), (80, 5, 1), (84, -15, 2),
                 (104, -15, 2), (108, 0, 0), (120, 0, 0)],
    "Sit_Work": [(0, -7, 13), (10, -7, 13), (13, 4, 13), (28, 4, 13), (31, 10, 14), (44, 10, 14), (48, -7, 13), (60, -7, 13)],
    "Stand_Up": [(0, 0, 10), (9, 0, -5), (30, 0, -4), (42, 0, 0), (48, 0, 0)],
    "Run": [(0, 0, -2), (16, 0, -2)],
    "Peek": [(0, 0, 0), (10, 9, 0), (19, 9, 0), (22, -5, 0), (28, -5, 0), (31, 6, 1), (37, 0, 0), (46, 0, 0)],
    "Wave": [(0, 0, 0), (8, -6, -2), (22, -6, -2), (26, 0, 0), (56, 0, 0)],
}
BLINKS = {"Idle": [50], "Sit_Idle": [21, 82], "Sit_Work": [36], "Stand_Up": [3], "Run": [],
          "Peek": [29], "Wave": [30]}


def ease(t):
    return t * t * (3 - 2 * t)


def gaze_at(keys, f):
    for (f0, y0, p0), (f1, y1, p1) in zip(keys, keys[1:]):
        if f0 <= f <= f1:
            t = ease((f - f0) / max(1e-6, f1 - f0))
            return y0 + (y1 - y0) * t, p0 + (p1 - p0) * t
    return keys[-1][1], keys[-1][2]


def blink_at(blinks, f):
    a = 0.0
    for b in blinks:
        if b <= f < b + 3:
            a = max(a, ease((f - b) / 3))           # close in 3 frames
        elif b + 3 <= f < b + 4:
            a = 1.0                                 # hold one frame
        elif b + 4 <= f < b + 9:
            a = max(a, 1 - ease((f - b - 4) / 5))   # open in 5 frames
    return a


def channelbag(act):
    for layer in act.layers:
        for strip in layer.strips:
            for bag in strip.channelbags:
                return bag
    return None


def key_eyes(arm):
    rest = {b.name: b.matrix_local.to_quaternion() for b in arm.data.bones}
    out = {}
    for act in bpy.data.actions:
        clip = act.name.replace(f"AN_{NAME}_", "")
        if clip not in GAZE:
            continue
        bag = channelbag(act)
        length = int(act.frame_range[1])
        for fc in [fc for fc in bag.fcurves if any(f'"{b}"' in fc.data_path for b in ("L_eye", "R_eye", "L_lid_up", "R_lid_up"))]:
            bag.fcurves.remove(fc)
        curves = {}
        for b in ("L_eye", "R_eye", "L_lid_up", "R_lid_up"):
            for i in range(4):
                fc = bag.fcurves.new(f'pose.bones["{b}"].rotation_quaternion', index=i)
                fc.group = bag.groups.get(b) or bag.groups.new(b)
                curves[b, i] = fc
        for f in range(length + 1):
            yaw, pitch = gaze_at(GAZE[clip], f)
            bl = blink_at(BLINKS[clip], f)
            lid = BLINK_DEG * bl + (1 - bl) * 0.45 * max(pitch, -4)   # upper lid follows the eye down a little
            for b, rot in (("L_eye", (pitch, 0, yaw)), ("R_eye", (pitch, 0, yaw)),
                           ("L_lid_up", (lid, 0, 0)), ("R_lid_up", (lid, 0, 0))):
                r0 = rest[b]
                q = r0.inverted() @ Euler([math.radians(a) for a in rot], "XYZ").to_quaternion() @ r0
                for i in range(4):
                    curves[b, i].keyframe_points.insert(f, q[i], options={"FAST"})
        for fc in curves.values():
            for kp in fc.keyframe_points:
                kp.interpolation = "LINEAR"
            if act.use_cyclic:
                fc.modifiers.new("CYCLES")
            fc.update()
        out[clip] = {"blinks": len(BLINKS[clip]), "gaze_keys": len(GAZE[clip])}
    return out


# ------------------------------------------------------------------ build

def build(src, out, blend=None):
    bpy.ops.wm.open_mainfile(filepath=src)
    sc = bpy.context.scene
    sc.render.fps = 30
    for o in list(bpy.data.objects):
        if o.type in ("CAMERA", "LIGHT"):
            bpy.data.objects.remove(o)
    ob = bpy.data.objects
    log = {}

    # upper lids: remade as full caps so the blink can swing them shut
    skin = ob["Lid.001"].data.materials[0]
    lash_mat = ob["Lash"].data.materials[0]
    for n in ("Lid", "Lid.002", "Lash", "Lash.001"):
        bpy.data.objects.remove(ob[n])
    lids_up, lashes = [], []
    for eye, side in ((H.EYE_L, "L"), (H.EYE_R, "R")):
        lo, hi = eye - 0.036, eye + 0.036
        lid = sdf_object("LidUp_" + side, lambda p, e=eye: H.lid_shell(p, e, True), lo, hi, 0.0006, smooth=1)
        assign(lid, skin)
        lids_up.append(lid)
        lash = sdf_object("Lash_" + side, lambda p, e=eye: H.lash(p, e), lo, hi, 0.0005, smooth=1)
        assign(lash, lash_mat)
        lashes.append(lash)

    for o in [o for o in ob if o.type == "MESH"]:
        key = o.name.split(".")[0]
        key = {"Lid": "LidLow", "Sphere": None}.get(key, key)
        if key and key.startswith("LidUp"):
            key = "LidUp"
        if key and key.startswith("Lash"):
            key = "Lash"
        if key in BUDGET:
            decimate(o, BUDGET[key])

    # names (founder 1 naming; materials get MAT_ names)
    head = ob["Head"]; head.name = head.data.name = P + "Head"
    hair = ob["Hair"]; hair.name = hair.data.name = P + "Hair"
    brows = join([ob["Brow"], ob["Brow.001"]], P + "Brows")
    low = join([ob["Lid.001"], ob["Lid.003"]], P + "EyelidsLower")
    up_l = join([lids_up[0], lashes[0]], P + "EyelidUpper_L")
    up_r = join([lids_up[1], lashes[1]], P + "EyelidUpper_R")
    eye_l = ob["Sphere"]; eye_l.name = eye_l.data.name = P + "Eye_L"
    eye_r = ob["Sphere.001"]; eye_r.name = eye_r.data.name = P + "Eye_R"
    hoodie = join([ob[n] for n in ("Hoodie", "Cords", "Tee") if n in ob], P + "Hoodie")
    trousers = ob["Trousers"]; trousers.name = trousers.data.name = P + "Trousers"
    shoes = join([ob["Shoes"], ob["Soles"], ob["Laces"]], P + "Shoes")
    hands = ob["Hands"]; hands.name = hands.data.name = P + "Hands"
    shades = build_shades()
    for m in bpy.data.materials:
        if not m.name.startswith("MAT_"):
            m.name = "MAT_" + {"SkinTex": "Skin", "Skin": "Skin_Lids"}.get(m.name, m.name)
    for m in bpy.data.materials:         # the web build stays matte: three.js sheen reads as satin
        bsdf = m.node_tree.nodes.get("Principled BSDF") if m.use_nodes else None
        if bsdf:
            bsdf.inputs["Sheen Weight"].default_value = 0.0
    for img in bpy.data.images:          # web texture sizes
        if img.size[0] > 1024:
            img.scale(1024, 1024)

    arm = build_rig()
    head_weights(head, arm)
    for o in (hair, brows, low, shades):
        rigid(o, arm, "head")
    rigid(eye_l, arm, "L_eye"); rigid(eye_r, arm, "R_eye")
    rigid(up_l, arm, "L_lid_up"); rigid(up_r, arm, "R_lid_up")
    xs = np.array([v.co.x for v in shoes.data.vertices])
    set_weights(shoes, arm, {"L_foot": (xs > 0).astype(float), "R_foot": (xs <= 0).astype(float)})
    sides = ("L_", "R_")
    hoodie_weights(hoodie, arm)
    trouser_weights(trousers, arm)
    log["hands_unweighted_fixed"] = auto_weights(hands, arm, [s + b for s in sides for b in ("arm_lower", "hand")])

    import founder1_clips
    log["clips"] = founder1_clips.add_all(arm)
    log["eyes"] = key_eyes(arm)
    for pb in arm.pose.bones:
        pb.rotation_quaternion = (1, 0, 0, 0)
        pb.location = (0, 0, 0)

    tris = {o.name: sum(len(p.vertices) - 2 for p in o.data.polygons) for o in bpy.data.objects if o.type == "MESH"}
    log["tris"] = tris
    log["total_tris"] = sum(tris.values())
    if blend:
        bpy.ops.wm.save_as_mainfile(filepath=blend)
    bpy.ops.export_scene.gltf(filepath=out, export_format="GLB", export_yup=True, export_apply=True,
                              export_animations=True, export_animation_mode="ACTIONS",
                              export_skins=True, export_morph=False, export_image_format="JPEG",
                              export_jpeg_quality=88)
    return log


if __name__ == "__main__":
    args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else sys.argv[1:]
    blend = None
    if "--blend" in args:
        blend = args[args.index("--blend") + 1]
        del args[args.index("--blend"):args.index("--blend") + 2]
    print(json.dumps(build(args[0], args[1], blend), indent=1))
