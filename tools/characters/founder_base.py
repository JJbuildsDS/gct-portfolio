"""A hand-built chunky human base, written as shapes rather than sculpted.

This is the no-cost route for the founder avatars and the stand-in used to
author and preview the founder animation clips. Proportions were measured from
the approved Phase 2A sheets: about four heads tall, short limbs, big hands.

The shape is written for a figure one unit tall, facing -y, feet on z = 0,
with the character's left on +x. `build()` scales it to the config's height.
Each material is its own mesh so outfits can change by swapping materials.
"""
import numpy as np

import sdf
import rig

# Joint positions for a figure one unit tall. Bone names follow the common
# Mixamo naming, so clips can move between this base and other rigs.
JOINTS = {
    "Hips": (0, 0.0, 0.385), "Spine": (0, 0.0, 0.44), "Spine1": (0, 0.0, 0.51), "Spine2": (0, 0.0, 0.58),
    "Neck": (0, 0.0, 0.685), "Head": (0, 0.0, 0.735), "HeadTop": (0, 0.0, 1.0),
    "LeftShoulder": (0.035, 0.0, 0.655), "LeftArm": (0.150, 0.0, 0.655), "LeftForeArm": (0.205, 0.0, 0.525),
    "LeftHand": (0.238, -0.005, 0.385), "LeftHandEnd": (0.252, -0.012, 0.295),
    "LeftUpLeg": (0.078, 0.0, 0.365), "LeftLeg": (0.095, 0.0, 0.205), "LeftFoot": (0.112, 0.01, 0.06),
    "LeftToeBase": (0.122, -0.075, 0.02), "LeftToeEnd": (0.128, -0.125, 0.02),
}
BONES = [  # name, head joint, tail joint, parent
    ("Hips", "Hips", "Spine", None), ("Spine", "Spine", "Spine1", "Hips"), ("Spine1", "Spine1", "Spine2", "Spine"),
    ("Spine2", "Spine2", "Neck", "Spine1"), ("Neck", "Neck", "Head", "Spine2"), ("Head", "Head", "HeadTop", "Neck"),
    ("LeftShoulder", "LeftShoulder", "LeftArm", "Spine2"), ("LeftArm", "LeftArm", "LeftForeArm", "LeftShoulder"),
    ("LeftForeArm", "LeftForeArm", "LeftHand", "LeftArm"), ("LeftHand", "LeftHand", "LeftHandEnd", "LeftForeArm"),
    ("LeftUpLeg", "LeftUpLeg", "LeftLeg", "Hips"), ("LeftLeg", "LeftLeg", "LeftFoot", "LeftUpLeg"),
    ("LeftFoot", "LeftFoot", "LeftToeBase", "LeftLeg"), ("LeftToeBase", "LeftToeBase", "LeftToeEnd", "LeftFoot"),
]


def mirror(p):
    q = np.array(p, dtype=np.float64, copy=True)
    q[..., 0] *= -1.0
    return q


def J(name):
    return np.array(JOINTS[name], dtype=np.float64)


# ------------------------------------------------------------ body shapes

def left_hand(p, cfg):
    elbow, wrist, tip = J("LeftForeArm"), J("LeftHand"), J("LeftHandEnd")
    along = (tip - wrist) / np.linalg.norm(tip - wrist)
    fwd = np.array([0.0, -1.0, 0.0])
    side = np.cross(along, fwd)
    side /= np.linalg.norm(side)
    fwd = np.cross(side, along)
    basis = np.stack([side, fwd, along], axis=1)  # columns: thin, across, along
    palm = sdf.ellipsoid(p, wrist + along * 0.038, (0.021, 0.036, 0.044), basis)
    parts = [palm]
    for k, (across, reach) in enumerate(((-0.026, 0.092), (-0.009, 0.102), (0.009, 0.098), (0.026, 0.084))):
        a = wrist + along * 0.06 + fwd * across
        b = wrist + along * reach + fwd * across * 1.05 + side * -0.008
        parts.append(sdf.capsule(p, a, b, 0.0115))
    thumb = sdf.capsule(p, wrist + along * 0.022 + fwd * 0.026, wrist + along * 0.062 + fwd * 0.05 + side * -0.006, 0.013)
    parts.append(thumb)
    return sdf.smin_all(parts, 0.012)


def skin_parts(p, cfg):
    head = sdf.ellipsoid(p, (0, -0.004, 0.858), (0.097, 0.108, 0.116))
    jaw = sdf.ellipsoid(p, (0, -0.022, 0.800), (0.084 * cfg["jaw"], 0.086, 0.062))
    head = sdf.smin(head, jaw, 0.04)
    nose = sdf.ellipsoid(p, (0, -0.116, 0.812), (0.019, 0.02, 0.017))
    head = sdf.smin(head, nose, 0.014)
    ear = lambda q: sdf.ellipsoid(q, (0.098, 0.012, 0.826), (0.013, 0.02, 0.03), sdf.rot_matrix(0, 0, -18))
    head = sdf.smin(head, np.minimum(ear(p), ear(mirror(p))), 0.008)
    neck = sdf.capsule(p, (0, 0.006, 0.66), (0, 0.004, 0.77), 0.046)
    head = sdf.smin(head, neck, 0.02)

    def arm(q):
        forearm = sdf.round_cone(q, J("LeftForeArm"), J("LeftHand"), 0.040, 0.031)
        return sdf.smin(forearm, left_hand(q, cfg), 0.014)
    return {"head": head, "arm.L": arm(p), "arm.R": arm(mirror(p))}


def top_parts(p, cfg):
    g = cfg["girth"]
    chest = sdf.ellipsoid(p, (0, 0.0, 0.59), (0.150 * g, 0.104 * g, 0.105))
    belly = sdf.ellipsoid(p, (0, -0.006, 0.475), (0.150 * g, 0.110 * g, 0.105))
    torso = sdf.smin(chest, belly, 0.07)
    yoke = sdf.capsule(p, (-0.118, 0.0, 0.652), (0.118, 0.0, 0.652), 0.052)
    torso = sdf.smin(torso, yoke, 0.05)
    torso = sdf.smax(torso, cfg["hem"] - p[..., 2], 0.012)  # straight hem
    band = sdf.ellipsoid(p, (0, -0.004, cfg["hem"] + 0.018), (0.150 * g, 0.108 * g, 0.022))
    torso = sdf.smin(torso, band, 0.012)
    if cfg["hood"]:
        bag = sdf.ellipsoid(p, (0, 0.082, 0.650), (0.092, 0.05, 0.068), sdf.rot_matrix(-14, 0, 0))
        collar = lambda q: sdf.capsule(q, (0.078, 0.0, 0.712), (0.014, -0.082, 0.668), 0.023)
        back = sdf.capsule(p, (-0.066, 0.05, 0.715), (0.066, 0.05, 0.715), 0.024)
        hood = sdf.smin_all([bag, collar(p), collar(mirror(p)), back], 0.03)
        torso = sdf.smin(torso, hood, 0.028)

    cuff = cfg["cuff"]  # 0 is a full-length sleeve, 1 is pushed up to the elbow
    def sleeve(q):
        shoulder, elbow, wrist = J("LeftArm"), J("LeftForeArm"), J("LeftHand")
        end = elbow + (wrist - elbow) * (1.0 - 0.72 * cuff)
        upper = sdf.round_cone(q, shoulder, elbow, 0.055 * g, 0.049)
        lower = sdf.round_cone(q, elbow, end, 0.049, 0.047)
        roll = sdf.sphere(q, end - (wrist - elbow) * 0.08, 0.051)
        return sdf.smin_all([upper, lower, roll], 0.02)
    return {"torso": torso, "sleeve.L": sleeve(p), "sleeve.R": sleeve(mirror(p))}


def top_sdf(p, cfg):
    parts = top_parts(p, cfg)
    return sdf.smin(sdf.smin(parts["torso"], parts["sleeve.L"], 0.025), parts["sleeve.R"], 0.025)


def bottom_sdf(p, cfg):
    g = cfg["girth"]
    hips = sdf.ellipsoid(p, (0, 0.0, 0.405), (0.134 * g, 0.100 * g, 0.075))
    def leg(q):
        hip, knee, ankle = J("LeftUpLeg"), J("LeftLeg"), J("LeftFoot")
        hem = ankle + np.array([0.0, 0.0, 0.03])
        thigh = sdf.round_cone(q, hip, knee, 0.066 * g, 0.058 * cfg["leg"])
        shin = sdf.round_cone(q, knee, hem, 0.058 * cfg["leg"], 0.060 * cfg["leg"])
        d = sdf.smin(thigh, shin, 0.02)
        return sdf.smax(d, 0.078 - q[..., 2], 0.008)
    legs = np.minimum(leg(p), leg(mirror(p)))
    return sdf.smin(hips, legs, 0.03)


def shoes_sdf(p, cfg):
    def shoe(q):
        turn = sdf.rot_matrix(0, 0, 9)
        body = sdf.ellipsoid(q, (0.120, -0.038, 0.040), (0.046, 0.088, 0.042), turn)
        heel = sdf.ellipsoid(q, (0.113, 0.012, 0.055), (0.042, 0.046, 0.05))
        d = sdf.smin(body, heel, 0.02)
        return sdf.smax(d, -q[..., 2], 0.008)
    return np.minimum(shoe(p), shoe(mirror(p)))


# ------------------------------------------------------------ hair and face

def scalp_points(count, lowest, seed=7):
    """Points spread over the hair-covered part of the skull."""
    rng = np.random.default_rng(seed)
    pts = []
    centre = np.array([0, 0.002, 0.860])
    radii = np.array([0.099, 0.111, 0.118])
    golden = np.pi * (3.0 - np.sqrt(5.0))
    total = count * 3
    for i in range(total):
        z = 1.0 - 1.6 * (i + 0.5) / total  # from the crown down past the ears
        r = np.sqrt(max(0.0, 1.0 - z * z))
        a = i * golden
        unit = np.array([r * np.cos(a), r * np.sin(a), z])
        point = centre + unit * radii
        if point[2] > lowest(point[0], point[1]):
            pts.append(point + rng.normal(0, 0.003, 3))
    return np.array(pts)


def hair_sdf(p, cfg):
    style = cfg["hair"]
    skull = sdf.ellipsoid(p, (0, 0.002, 0.862), (0.103, 0.115, 0.122))
    if style == "curls":
        # hairline: high on the forehead, down behind the ears, low at the nape
        lowest = lambda x, y: 0.932 - 0.75 * (y + 0.105)
        pts = scalp_points(cfg.get("curl_count", 110), lowest, seed=cfg.get("seed", 7))
        rng = np.random.default_rng(cfg.get("seed", 7))
        d = np.full(p.shape[:-1], 1e9)
        for point in pts:
            lift = 0.006 if point[2] > 0.93 else 0.0
            d = sdf.smin(d, sdf.sphere(p, point + np.array([0, 0, lift]), cfg.get("curl", 0.021) * rng.uniform(0.85, 1.15)), 0.008)
        return d
    if style == "swept":
        # short faded sides with a fuller top swept up and back
        top = sdf.ellipsoid(p, (0, -0.012, 0.955), (0.088, 0.104, 0.052), sdf.rot_matrix(-10, 0, 0))
        quiff = sdf.ellipsoid(p, (0, -0.075, 0.965), (0.07, 0.04, 0.04), sdf.rot_matrix(25, 0, 0))
        cap = sdf.smax(skull - 0.006, (0.86 - 0.35 * (p[..., 1] + 0.1)) - p[..., 2], 0.01)
        return sdf.smin_all([top, quiff, cap], 0.02)
    raise ValueError(style)


def beard_sdf(p, cfg):
    jaw = sdf.ellipsoid(p, (0, -0.022, 0.800), (0.084 * cfg["jaw"] + 0.008, 0.094, 0.07))
    d = sdf.smax(jaw, p[..., 2] - (0.800 + 0.10 * (p[..., 1] + 0.02)), 0.012)   # below the cheek line
    d = sdf.smax(d, -(sdf.ellipsoid(p, (0, -0.105, 0.782), (0.03, 0.03, 0.012))), 0.006)  # mouth opening
    return sdf.smax(d, p[..., 1] - 0.03, 0.01)


def face_sdfs(cfg):
    """Small face parts as separate shapes: returns {material: sdf function}."""
    eye_c = np.array([0.039, -0.087, 0.840])
    look = np.array([0.0, -1.0, 0.0])

    def whites(p):
        f = lambda q: sdf.sphere(q, eye_c, 0.0215)
        return np.minimum(f(p), f(mirror(p)))

    def iris(p):
        f = lambda q: sdf.ellipsoid(q, eye_c + look * 0.0118, (0.0138, 0.0105, 0.0148))
        return np.minimum(f(p), f(mirror(p)))

    def glint(p):
        return np.minimum(sdf.sphere(p, eye_c + np.array([0.0045, -0.0228, 0.0055]), 0.0034),
                          sdf.sphere(p, mirror(eye_c[None])[0] + np.array([0.0045, -0.0228, 0.0055]), 0.0034))

    def brows(p):
        f = lambda q: sdf.round_cone(q, (0.012, -0.108, 0.8735), (0.071, -0.087, 0.871), 0.0085, 0.0065)
        return np.minimum(f(p), f(mirror(p)))

    def mouth(p):
        pts = [(-0.04, -0.097, 0.786), (-0.02, -0.105, 0.779), (0.0, -0.108, 0.777), (0.02, -0.105, 0.779), (0.04, -0.097, 0.786)]
        d = np.full(p.shape[:-1], 1e9)
        for a, b in zip(pts[:-1], pts[1:]):
            d = np.minimum(d, sdf.capsule(p, a, b, 0.0036))
        return d

    return {"white": whites, "iris": iris, "glint": glint, "brow": brows, "mouth": mouth}


# ------------------------------------------------------------ weights

def chain_weights(p, joints, blend):
    """Weights along a chain of joints. Returns one column per segment plus a
    first column for whatever the chain hangs from."""
    joints = [np.asarray(j, dtype=np.float64) for j in joints]
    lengths = [np.linalg.norm(b - a) for a, b in zip(joints[:-1], joints[1:])]
    dirs = [(b - a) / l for a, b, l in zip(joints[:-1], joints[1:], lengths)]
    s = (p - joints[0]) @ dirs[0]
    start = 0.0
    for i in range(1, len(dirs)):
        start += lengths[i - 1]
        along = (p - joints[i]) @ dirs[i]
        s = np.where(along > 0, start + along, np.minimum(s, start))
    edges = [0.0] + list(np.cumsum(lengths[:-1]))
    steps = [rig.smoothstep(e - b, e + b, s) for e, b in zip(edges, blend)]
    cols = [1.0 - steps[0]]
    for i in range(len(steps)):
        cols.append(steps[i] - steps[i + 1] if i + 1 < len(steps) else steps[i])
    return cols


def spine_weights(z):
    names = ["Hips", "Spine", "Spine1", "Spine2", "Neck", "Head"]
    edges = [JOINTS[n][2] for n in names[1:]]
    steps = [rig.smoothstep(e - 0.03, e + 0.03, z) for e in edges]
    out = {}
    prev = np.ones_like(z)
    for name, step in zip(names, steps + [np.zeros_like(z)]):
        out[name] = prev * (1.0 - step)
        prev = prev * step
    return out


def add(weights, name, values):
    weights[name] = weights.get(name, 0.0) + values


def arm_chain(p, side, weights, share, include_upper=True):
    q = p if side == "Left" else mirror(p)
    cols = chain_weights(q, [J("LeftArm"), J("LeftForeArm"), J("LeftHand"), J("LeftHandEnd")], [0.035, 0.03, 0.016])
    add(weights, "Spine2", cols[0] * share)
    add(weights, side + "Arm", cols[1] * share)
    add(weights, side + "ForeArm", cols[2] * share)
    add(weights, side + "Hand", cols[3] * share)


def leg_chain(p, side, weights, share):
    q = p if side == "Left" else mirror(p)
    cols = chain_weights(q, [J("LeftUpLeg"), J("LeftLeg"), J("LeftFoot"), J("LeftToeBase")], [0.05, 0.03, 0.02])
    add(weights, "Hips", cols[0] * share)
    add(weights, side + "UpLeg", cols[1] * share)
    add(weights, side + "Leg", cols[2] * share)
    add(weights, side + "Foot", cols[3] * share)


def weights_top(p, cfg):
    parts = top_parts(p, cfg)
    w = {}
    m_l = 1.0 - rig.smoothstep(-0.012, 0.016, parts["sleeve.L"] - parts["torso"])
    m_r = 1.0 - rig.smoothstep(-0.012, 0.016, parts["sleeve.R"] - parts["torso"])
    m_l *= p[:, 0] > 0
    m_r *= p[:, 0] < 0
    body = np.clip(1.0 - m_l - m_r, 0.0, 1.0)
    for name, col in spine_weights(p[:, 2]).items():
        add(w, name, col * body)
    arm_chain(p, "Left", w, m_l)
    arm_chain(p, "Right", w, m_r)
    return w


def weights_skin(p, cfg):
    w = {}
    is_arm_l = (p[:, 0] > 0.13) & (p[:, 2] < 0.62)
    is_arm_r = (p[:, 0] < -0.13) & (p[:, 2] < 0.62)
    head = ~(is_arm_l | is_arm_r)
    for name, col in spine_weights(p[:, 2]).items():
        add(w, name, col * head)
    arm_chain(p, "Left", w, is_arm_l.astype(float))
    arm_chain(p, "Right", w, is_arm_r.astype(float))
    return w


def weights_bottom(p, cfg):
    w = {}
    left = rig.smoothstep(-0.025, 0.025, p[:, 0])
    leg_chain(p, "Left", w, left)
    leg_chain(p, "Right", w, 1.0 - left)
    # the waistband follows the spine a little so a lean does not tear it
    up = rig.smoothstep(0.41, 0.47, p[:, 2])
    for name in list(w):
        w[name] = w[name] * (1.0 - up)
    add(w, "Spine", up)
    return w


def weights_shoes(p, cfg):
    w = {}
    for side, q in (("Left", p), ("Right", mirror(p))):
        mask = (q[:, 0] > 0).astype(float)
        toe = rig.smoothstep(-0.05, -0.095, q[:, 1])
        add(w, side + "Foot", mask * (1.0 - toe))
        add(w, side + "ToeBase", mask * toe)
    return w


def head_only(p, cfg):
    return {"Head": np.ones(len(p))}


# ------------------------------------------------------------ build

def armature_spec(height):
    spec = []
    for name, head, tail, parent in BONES:
        spec.append({"name": name, "head": tuple(J(head) * height), "tail": tuple(J(tail) * height), "parent": parent})
    for name, head, tail, parent in BONES:
        if not name.startswith("Left"):
            continue
        right = name.replace("Left", "Right")
        par = parent.replace("Left", "Right") if parent else None
        spec.append({"name": right, "head": tuple(mirror(J(head)) * height), "tail": tuple(mirror(J(tail)) * height), "parent": par})
    return spec


def build(cfg):
    """Create the meshes and armature for one founder. Returns (armature, objects)."""
    h = cfg["height"]
    name = cfg["name"]
    arm = rig.make_armature(name, armature_spec(h))
    mats = {key: rig.make_material(f"{name}_{key}", value[0], roughness=value[1]) for key, value in cfg["materials"].items()}
    objects = {}

    def make(part, fn, lo, hi, cell, tris, material, weight_fn):
        verts, faces = sdf.mesh_from_sdf(lambda q: fn(q, cfg), lo, hi, cell)
        obj = rig.make_mesh_object(f"{name}_{part}", verts * h, faces, mats[material], target_tris=tris)
        rig.skin(obj, arm, weight_fn(rig.vertex_positions(obj) / h, cfg))
        objects[part] = obj

    skin_fn = lambda q, c: (lambda d: np.minimum(np.minimum(d["head"], d["arm.L"]), d["arm.R"]))(skin_parts(q, c))
    make("Skin", skin_fn, (-0.30, -0.16, 0.26), (0.30, 0.14, 1.0), 0.0035, 9000, "skin", weights_skin)
    make("Top", top_sdf, (-0.30, -0.15, 0.38), (0.30, 0.18, 0.78), 0.004, 8000, "top", weights_top)
    make("Bottom", bottom_sdf, (-0.22, -0.13, 0.06), (0.22, 0.13, 0.50), 0.004, 4000, "bottom", weights_bottom)
    make("Shoes", shoes_sdf, (-0.20, -0.15, -0.01), (0.20, 0.08, 0.12), 0.003, 2500, "shoes", weights_shoes)
    make("Hair", hair_sdf, (-0.16, -0.16, 0.74), (0.16, 0.16, 1.03), 0.003, 7000, "hair", head_only)
    if cfg.get("beard"):
        make("Beard", beard_sdf, (-0.12, -0.14, 0.70), (0.12, 0.06, 0.86), 0.003, 1800, "hair", head_only)
    face = face_sdfs(cfg)
    budgets = {"white": 500, "iris": 400, "glint": 120, "brow": 300, "mouth": 300}
    face_mat = {"white": "eye_white", "iris": "iris", "glint": "eye_white", "brow": "hair", "mouth": "mouth"}
    for key, fn in face.items():
        make("Face_" + key, lambda q, c, fn=fn: fn(q), (-0.09, -0.135, 0.76), (0.09, -0.06, 0.90), 0.0012, budgets[key], face_mat[key], head_only)
    return arm, objects
