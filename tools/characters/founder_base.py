"""The shared founder figure: skeleton, body, face, clothes and skin weights.

Everything is written for a figure one unit tall, facing -y, feet on z = 0,
with the character's left on +x. Proportions follow the approved Phase 2A
sheets: about four heads tall, short limbs, big hands. A founder is this
figure plus a small config (see founder_styles.py); nothing is sculpted by
hand in an editor, so every founder can be rebuilt or changed from text.

Each visible part is its own mesh node (Skin, Face, Hair, Top, Bottom, Shoes
and so on), so an outfit can be swapped by hiding a node or changing a
material.
"""
import numpy as np

import rig
import sculpt
import sdf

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
SKULL_CENTRE = np.array([0.0, 0.006, 0.872])


def mirror(p):
    q = np.array(p, dtype=np.float64, copy=True)
    q[..., 0] *= -1.0
    return q


def both(fn, p):
    """A left-side shape and its mirror image."""
    return np.minimum(fn(p), fn(mirror(p)))


def J(name):
    return np.array(JOINTS[name], dtype=np.float64)


def unit(v):
    v = np.asarray(v, dtype=np.float64)
    return v / np.linalg.norm(v)


def mix(a, b, t):
    return a + (b - a) * t


# ------------------------------------------------------------------ head

def skull_radii(cfg):
    return np.array([0.097 * cfg["face"]["width"], 0.108, 0.100])


def skull(p, cfg, grow=0.0):
    return sdf.ellipsoid(p, SKULL_CENTRE, skull_radii(cfg) + grow)


def head_base(p, cfg):
    """The head without nose and ears: what the eyes, brows and mouth lie on."""
    f = cfg["face"]
    cheeks = sdf.ellipsoid(p, (0, -0.018, 0.812), (0.095 * f["cheek"], 0.090, 0.068))
    chin = sdf.ellipsoid(p, (0, -0.058, 0.780), (0.056 * f["chin"], 0.038, 0.034))
    jaw = lambda q: sdf.sphere(q, (0.052 * f["jaw"], -0.034, 0.788), 0.034)
    return sdf.smin_all([skull(p, cfg), cheeks, chin, both(jaw, p)], 0.035)


def head_sdf(p, cfg):
    f = cfg["face"]
    n = f.get("nose", 1.0)
    head = head_base(p, cfg)
    out = f.get("nose_out", 1.0)       # how far the nose stands off the face
    tip = sdf.ellipsoid(p, (0, -0.100 - 0.023 * out, 0.811), (0.0215 * n, 0.022 * (0.5 + 0.5 * out), 0.0175))
    bridge = sdf.round_cone(p, (0, -0.100, 0.846), (0, -0.100 - 0.019 * out, 0.816), 0.009, 0.014)
    wing = lambda q: sdf.sphere(q, (0.0165 * n, -0.100 - 0.011 * out, 0.8055), 0.0105)
    nose = sdf.smin_all([tip, bridge, both(wing, p)], 0.008)
    head = sdf.smin(head, nose, 0.013)

    def ear(q):
        turn = sdf.rot_matrix(0, 0, -24)
        shell = sdf.ellipsoid(q, (0.100 * f["width"] + 0.003, 0.016, 0.822), (0.0125, 0.020, 0.031), turn)
        bowl = sdf.ellipsoid(q, (0.100 * f["width"] + 0.011, 0.010, 0.822), (0.0075, 0.012, 0.020), turn)
        return sdf.smax(shell, -bowl, 0.004)
    head = sdf.smin(head, both(ear, p), 0.006)
    neck = sdf.capsule(p, (0, 0.010, 0.655), (0, 0.006, 0.775), 0.047)
    return sdf.smin(head, neck, 0.022)


def beard_region(p, cfg):
    """Negative where a beard grows: jaw, chin, sideburns and moustache, with a gap for the lips."""
    x, y, z = p[..., 0], p[..., 1], p[..., 2]
    mouth = cfg["mouth"]
    smile = mouth["z"] + mouth["curve"] * np.clip(np.abs(x) / mouth["width"], 0.0, 1.0) ** 2
    cheek_line = z - (0.795 + 0.42 * (y + 0.075))
    main = sdf.smax(cheek_line, y - 0.004, 0.012)
    sideburn = np.maximum(sculpt.box2(y + 0.014, z - 0.842, 0.0080, 0.032, 0.008), 0.06 - np.abs(x))
    main = sdf.smin(main, sideburn, 0.008)
    # the moustache follows the smile and runs into the beard at its ends
    moustache = np.maximum(sculpt.box2(x, z - (smile + 0.0125 - 0.011 * (x / 0.04) ** 2), 0.043, 0.0058, 0.0055), y + 0.06)
    main = sdf.smin(main, moustache, 0.004)
    gap = sculpt.box2(x, z - (smile - 0.0030), mouth["width"] * 0.80, 0.0062, 0.006)
    return sdf.smax(main, -gap, 0.003)


def paint_head(piece, cfg):
    """Soft skin shading as point colours: lips, cheeks, stubble, a faded haircut."""
    c = cfg["colours"]
    p = piece.verts
    x, y, z = p[:, 0], p[:, 1], p[:, 2]
    colour = np.tile(rig.linear(c["skin"]), (len(p), 1))

    def tint(mask, hex_colour, amount):
        nonlocal colour
        m = (np.clip(mask, 0.0, 1.0) * amount)[:, None]
        colour = colour * (1.0 - m) + rig.linear(hex_colour) * m

    front = rig.smoothstep(-0.03, -0.07, y)
    mouth = cfg["mouth"]
    tint(np.exp(-(((np.abs(x) - 0.060) / 0.024) ** 2 + ((z - 0.802) / 0.019) ** 2)) * front, c["blush"], 0.55)
    tint(np.exp(-((x / 0.021) ** 2 + ((z - (mouth["z"] - 0.0095)) / 0.0058) ** 2)) * front, c["lip"], 0.7)
    tint(np.exp(-((x / 0.02) ** 2 + ((z - 0.809) / 0.016) ** 2)) * rig.smoothstep(-0.105, -0.125, y), c["blush"], 0.3)
    if cfg.get("stubble"):
        on_face = rig.smoothstep(0.006, -0.010, beard_region(p, cfg)) * rig.smoothstep(0.715, 0.745, z)
        tint(on_face, cfg["stubble"]["colour"], cfg["stubble"]["amount"])
    if cfg["hair"].get("fade"):
        fade = cfg["hair"]["fade"]
        height = z - fade["line"](x, y)
        tint(rig.smoothstep(0.0, fade["depth"], height), c["hair"], fade["amount"])
    piece.paint(colour)
    return piece


def eye_pieces(cfg, side):
    """One eye as flat-shaded islands lying on the head: white, iris, pupil, glint, lash line."""
    e, c = cfg["eyes"], cfg["colours"]
    base = lambda q: head_base(q, cfg)
    cx, cz, a = side * e["x"], e["z"], e["a"]
    ix, iz = cx - side * 0.0022, cz - 0.0005
    ri, rp = e["iris"], e["pupil"]

    def rim(t):
        b = np.where(np.sin(t) > 0, e["b_up"], e["b_down"])
        return cx + a * np.cos(t), cz + b * np.sin(t)

    def surface(extra=0.0):
        def at(x, z):
            b = np.where(z > cz, e["b_up"], e["b_down"])
            inside = np.clip(1.0 - ((x - cx) / a) ** 2 - ((z - cz) / b) ** 2, -0.3, 1.0)
            return sculpt.lay_on(base, x, z, 0.0006 + e["bulge"] * inside + extra)
        return at

    circle = lambda r, ox=ix, oz=iz: (lambda t: (ox + r * np.cos(t), oz + r * np.sin(t)))

    def toward_rim(k):
        def ring(t):
            x0, z0 = circle(ri)(t)
            x1, z1 = rim(t)
            return x0 + (x1 - x0) * k, z0 + (z1 - z0) * k
        return ring

    pupil = sculpt.fan(surface(), [circle(rp)], centre=(ix, iz)).paint(c["pupil"])
    iris = sculpt.fan(surface(), [circle(rp), circle(mix(rp, ri, 0.5)), circle(ri * 0.9), circle(ri)])
    shades = np.stack([rig.linear(h) for h in (c["iris"], c["iris_light"], c["iris"], c["iris_rim"])])
    iris.paint(shades[iris.ring_of])
    white = sculpt.fan(surface(), [toward_rim(0.0), toward_rim(0.55), toward_rim(1.0)])
    white.paint(np.stack([rig.linear(h) for h in (c["eye_white"], c["eye_white"], c["eye_shade"])])[white.ring_of])
    gx, gz = ix + 0.0048, iz + 0.0052
    glint = sculpt.fan(surface(0.0004), [circle(0.0034, gx, gz)], centre=(gx, gz), segments=14).paint("#FFFFFF")
    small = sculpt.fan(surface(0.0004), [circle(0.0015, ix - 0.0045, iz - 0.0045)], centre=(ix - 0.0045, iz - 0.0045), segments=10).paint("#FFFFFF")

    t = np.radians(np.linspace(-4, 184, 44))
    if side < 0:
        t = t[::-1]
    lx, lz = rim(t)
    along = np.linspace(0.0, 1.0, len(t))
    outer = along if side > 0 else 1.0 - along            # 0 at the outer corner
    thick = 0.0010 + 0.0024 * np.sin(np.pi * along) ** 0.6 + 0.0006 * (1.0 - outer)
    points = sculpt.lay_on(base, lx, lz, 0.0010)
    lash = sculpt.tube(points, thick, sides=8, flat=0.55, flat_axis=sculpt.gradient(base, points)).paint(c["lash"])
    return [white, iris, pupil, glint, small, lash]


def brow_sdf(p, cfg):
    base = lambda q: head_base(q, cfg)
    path = np.array(cfg["brows"]["path"], dtype=np.float64)       # x, z, radius
    centres = sculpt.lay_on(base, path[:, 0], path[:, 1], -cfg["brows"].get("sink", 0.0035))

    def one(q):
        parts = [sdf.round_cone(q, centres[i], centres[i + 1], path[i, 2], path[i + 1, 2]) for i in range(len(path) - 1)]
        return sdf.smin_all(parts, 0.002)
    return both(one, p)


def mouth_piece(cfg):
    m = cfg["mouth"]
    base = lambda q: head_sdf(q, cfg)
    xs = np.linspace(-m["width"], m["width"], 29)
    u = xs / m["width"]
    zs = m["z"] + m["curve"] * u ** 2
    points = sculpt.lay_on(base, xs, zs, -0.0010)
    radius = 0.0007 + 0.0022 * np.sqrt(np.clip(1.0 - u ** 4, 0.0, 1.0))
    return sculpt.tube(points, radius, sides=8, flat=0.7, flat_axis=sculpt.gradient(base, points)).paint(cfg["colours"]["mouth"])


# ------------------------------------------------------------------ arms and hands

def hand_axes():
    wrist, tip = J("LeftHand"), J("LeftHandEnd")
    along = unit(tip - wrist)
    fwd = np.array([0.0, -1.0, 0.0])
    fwd = unit(fwd - along * (fwd @ along))
    palm = np.cross(along, fwd)                # points at the body: the palm side
    return wrist, along, fwd, palm


def left_hand(p):
    wrist, along, fwd, palm = hand_axes()
    basis = np.stack([palm, fwd, along], axis=1)
    body = sdf.ellipsoid(p, wrist + along * 0.031, (0.0185, 0.0345, 0.036), basis)
    fingers = None
    curl = np.radians(32)
    for across, length, radius in ((0.0265, 0.030, 0.0122), (0.0088, 0.0345, 0.0127), (-0.0090, 0.0320, 0.0122), (-0.0260, 0.0250, 0.0112)):
        a = wrist + along * 0.050 + fwd * across
        b = a + along * length * 0.55 + fwd * across * 0.04
        tip = b + (along * np.cos(curl) + palm * np.sin(curl)) * length * 0.45
        finger = np.minimum(sdf.capsule(p, a, b, radius), sdf.round_cone(p, b, tip, radius, radius * 0.93))
        fingers = finger if fingers is None else sdf.smin(fingers, finger, 0.0025)
    a = wrist + along * 0.016 + fwd * 0.027
    thumb = sdf.round_cone(p, a, a + unit(along * 0.72 + fwd * 0.62 + palm * 0.28) * 0.037, 0.0145, 0.0122)
    return sdf.smin_all([body, fingers, thumb], 0.010)


def left_arm(p, cfg):
    """Bare forearm and hand. Long sleeves hide most of the forearm, so it starts lower."""
    elbow, wrist = J("LeftForeArm"), J("LeftHand")
    start = elbow + (wrist - elbow) * cfg["top"].get("arm_from", 0.0)
    r0 = mix(0.042, 0.033, cfg["top"].get("arm_from", 0.0))
    forearm = sdf.round_cone(p, start, wrist, r0, 0.033)
    return sdf.smin(forearm, left_hand(p), 0.012)


# ------------------------------------------------------------------ clothes

def torso_sdf(p, cfg, grow=0.0):
    """The body of a hoodie or jacket: a soft box that blouses over a ribbed band."""
    g, t = cfg["girth"], cfg["top"]
    hem = t["hem"]
    top, bottom = 0.660, hem + 0.004
    body = sdf.round_box(p, (0, -0.002, 0.5 * (top + bottom)), (0.148 * g, 0.104 * g, 0.5 * (top - bottom)), 0.060)
    belly = sdf.ellipsoid(p, (0, -0.024, 0.492), (0.122 * g, 0.094 * g, 0.082))
    yoke = sdf.capsule(p, (-0.085, 0.006, 0.666), (0.085, 0.006, 0.666), 0.046)
    body = sdf.smin_all([body, belly, yoke], 0.04)
    band = sdf.round_box(p, (0, -0.003, hem + 0.021), (0.138 * g, 0.098 * g, 0.021), 0.015)
    return sdf.smin(body, band, 0.005) - grow


def hood_sdf(p, cfg, out=0.0):
    """A hood lying on the back, with its rolled edge coming round to a V at the front."""
    x, y, z = p[..., 0], p[..., 1], p[..., 2]
    # seen from behind the hood is a soft triangle hanging from the shoulders
    side = 0.797 * (np.abs(x) - 0.108) - 0.604 * (z - 0.728)
    outline = sdf.smax(z - 0.728, side, 0.035)
    bag = sdf.smax(outline, np.abs(y - (0.084 + out)) - 0.036, 0.03)

    def edge(q):
        a = sdf.round_cone(q, (0.082, 0.030 + out, 0.716), (0.072, -0.048, 0.700), 0.026, 0.024)
        b = sdf.round_cone(q, (0.072, -0.048, 0.700), (0.020, -0.098, 0.664), 0.024, 0.020)
        return sdf.smin(a, b, 0.01)
    back = sdf.capsule(p, (-0.070, 0.052 + out, 0.722), (0.070, 0.052 + out, 0.722), 0.028)
    return sdf.smin(bag, sdf.smin(both(edge, p), back, 0.02), 0.012)


def pocket_sdf(p, body, cfg):
    """Kangaroo pocket: a raised panel on the front that follows the body."""
    x, y, z = p[..., 0], p[..., 1], p[..., 2]
    hem = cfg["top"]["hem"]
    low, high = hem + 0.040, hem + 0.118
    width = mix(0.090, 0.060, np.clip((z - low) / (high - low), 0.0, 1.0)) * cfg["girth"]
    region = np.maximum(sdf.smax(np.abs(x) - width, np.abs(z - 0.5 * (low + high)) - 0.5 * (high - low), 0.006), y + 0.03)
    return sculpt.shell(body, 0.0055, region, 0.003)


def sleeve_sdf(q, cfg):
    """Left sleeve."""
    g, t = cfg["girth"], cfg["top"]
    shoulder, elbow, wrist = J("LeftArm"), J("LeftForeArm"), J("LeftHand")
    d = unit(wrist - elbow)
    length = np.linalg.norm(wrist - elbow)
    turn = sculpt.frame(d)
    fat = t.get("sleeve", 1.0)
    upper = sdf.round_cone(q, shoulder, elbow, 0.060 * g * fat, 0.056 * fat)
    ring = lambda at, across, thick: sdf.ellipsoid(q, elbow + d * at, (across, across, thick), turn)
    if t["sleeves"] == "pushed":
        parts = [upper, sdf.capsule(q, elbow, elbow + d * 0.046, 0.046),
                 ring(0.004, 0.0565 * fat, 0.0165), ring(0.026, 0.0550 * fat, 0.0160), ring(0.047, 0.0525 * fat, 0.0150)]
        return sdf.smin_all(parts, 0.006)
    lower = sdf.round_cone(q, elbow, wrist - d * 0.012, 0.055 * fat, 0.047 * fat)
    sleeve = sdf.smin(upper, lower, 0.02)
    for at, across in ((0.42, 0.0565), (0.60, 0.0545), (0.77, 0.0515)):
        sleeve = sdf.smin(sleeve, ring(length * at, across * fat, 0.019), 0.010)
    cuff = ring(length - 0.008, 0.0415, 0.017)
    return sdf.smin(sleeve, cuff, 0.004)


def top_parts(p, cfg):
    t = cfg["top"]
    body = torso_sdf(p, cfg, grow=t.get("grow", 0.0))
    if t["kind"] == "hoodie":
        body = sdf.smin(body, hood_sdf(p, cfg), 0.007)
        body = sdf.smin(body, pocket_sdf(p, body, cfg), 0.002)
    elif t["kind"] == "jacket":
        x, y, z = p[..., 0], p[..., 1], p[..., 2]
        # fold-down collar: a raised flap each side of the opening
        def flap(q):
            u, v = q[..., 0] - 0.070, q[..., 2] - 0.668
            turn = np.radians(-24)
            a, b = u * np.cos(turn) - v * np.sin(turn), u * np.sin(turn) + v * np.cos(turn)
            return np.maximum(sculpt.box2(a, b, 0.026, 0.040, 0.012), q[..., 1] + 0.01)
        body = sdf.smin(body, sculpt.shell(body, 0.007, both(flap, p), 0.003), 0.002)
        opening = np.maximum(np.abs(x) - jacket_gap(z), y + 0.005)
        body = sdf.smax(body, -opening, 0.004)
    return {"torso": body, "sleeve.L": sleeve_sdf(p, cfg), "sleeve.R": sleeve_sdf(mirror(p), cfg)}


def jacket_gap(z):
    """Half width of an open jacket front at height z."""
    return 0.034 + 0.030 * rig.smoothstep(0.54, 0.69, z)


def top_sdf(p, cfg):
    parts = top_parts(p, cfg)
    return sdf.smin(sdf.smin(parts["torso"], parts["sleeve.L"], 0.02), parts["sleeve.R"], 0.02)


def inner_sdf(p, cfg):
    """The hoodie worn under an open jacket: front strip, pocket, and the hood out over the collar."""
    x, y, z = p[..., 0], p[..., 1], p[..., 2]
    inner = dict(cfg, top=dict(cfg["top"], grow=-0.002))
    # the strip dives under the jacket towards its edges so it can never show through
    body = torso_sdf(p, inner) + 0.012 * rig.smoothstep(0.0, 0.014, np.abs(x) - jacket_gap(z))
    front = np.maximum(np.abs(x) - (jacket_gap(z) + 0.014), y + 0.012)
    strip = sdf.smax(body, front, 0.004)
    return sdf.smin(strip, hood_sdf(p, cfg, out=0.008), 0.012)


def left_leg(q, cfg):
    g, b = cfg["girth"], cfg["bottom"]
    hip, ankle = np.array([0.076, 0.0, 0.360]), np.array([0.112, 0.004, 0.060])
    leg = sdf.round_cone(q, hip, ankle, 0.071 * g * b["thigh"], 0.063 * b["ankle"])
    d = unit(ankle - hip)
    turn = sculpt.frame(d)
    for up, across in b.get("folds", ()):
        leg = sdf.smin(leg, sdf.ellipsoid(q, ankle - d * up, (across * b["ankle"], across * b["ankle"], 0.014), turn), 0.010)
    if b.get("cargo"):
        y, z = q[..., 1], q[..., 2]
        outer = -(q[..., 0] - (0.095 + (0.36 - z) * 0.12))            # negative on the outside of the thigh
        pouch = np.maximum(sculpt.box2(y - 0.004, z - 0.236, 0.040, 0.047, 0.008), outer)
        flap = np.maximum(sculpt.box2(y - 0.004, z - 0.268, 0.043, 0.017, 0.006), outer)
        leg = sdf.smin(leg, sculpt.shell(leg, 0.010, pouch, 0.004), 0.002)
        leg = sdf.smin(leg, sculpt.shell(leg, 0.0145, flap, 0.004), 0.002)
    return sdf.smax(leg, b["hem"] - q[..., 2], 0.004)


def bottom_sdf(p, cfg):
    g = cfg["girth"]
    hips = sdf.ellipsoid(p, (0, -0.004, 0.405), (0.132 * g, 0.088 * g, 0.075))
    return sdf.smin(hips, both(lambda q: left_leg(q, cfg), p), 0.03)


SHOE_TURN = sdf.rot_matrix(0, 0, 9)


def shoe_upper(q):
    body = sdf.ellipsoid(q, (0.120, -0.040, 0.038), (0.044, 0.082, 0.037), SHOE_TURN)
    toe = sdf.ellipsoid(q, (0.127, -0.082, 0.032), (0.040, 0.040, 0.027), SHOE_TURN)
    heel = sdf.ellipsoid(q, (0.113, 0.014, 0.052), (0.040, 0.044, 0.050))
    return sdf.smax(sdf.smin_all([body, toe, heel], 0.018), 0.013 - q[..., 2], 0.003)


def shoe_sole(q):
    outline = sdf.ellipsoid(q, (0.1185, -0.030, 0.0), (0.0495, 0.0945, 0.6), SHOE_TURN)
    return sdf.smax(outline, np.abs(q[..., 2] - 0.0095) - 0.0095, 0.0045)


def lace_pieces(cfg):
    pieces = []
    for y in (-0.052, -0.068, -0.084):
        xs = np.linspace(-0.017, 0.017, 9) + 0.120 - (y + 0.04) * 0.16
        top = np.stack([xs, np.full_like(xs, y), np.full_like(xs, 0.12)], axis=-1)
        low = np.stack([xs, np.full_like(xs, y), np.full_like(xs, 0.025)], axis=-1)
        points = sculpt.drop(shoe_upper, top, low) + np.array([0.0, 0.0, 0.0012])
        pieces.append(sculpt.tube(points, 0.0036, sides=8).paint(cfg["colours"]["laces"]))
    return pieces


# ------------------------------------------------------------------ skin weights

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


def spine_weights(z, top="Head"):
    names = ["Hips", "Spine", "Spine1", "Spine2", "Neck", "Head"]
    names = names[:names.index(top) + 1]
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


def arm_chain(p, side, weights, share):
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


def weights_top(cfg):
    def fn(p):
        parts = top_parts(p, cfg)
        w = {}
        m_l = (1.0 - rig.smoothstep(-0.012, 0.016, parts["sleeve.L"] - parts["torso"])) * (p[:, 0] > 0)
        m_r = (1.0 - rig.smoothstep(-0.012, 0.016, parts["sleeve.R"] - parts["torso"])) * (p[:, 0] < 0)
        body = np.clip(1.0 - m_l - m_r, 0.0, 1.0)
        # clothes stop at the top of the chest: a hood must not follow the head
        for name, col in spine_weights(p[:, 2], top="Spine2").items():
            add(w, name, col * body)
        arm_chain(p, "Left", w, m_l)
        arm_chain(p, "Right", w, m_r)
        return w
    return fn


def weights_body_only(p):
    return spine_weights(p[:, 2], top="Spine2")


def weights_head(p):
    return spine_weights(p[:, 2])


def weights_left_arm(p):
    w = {}
    arm_chain(p, "Left", w, np.ones(len(p)))
    return w


def weights_bottom(p):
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


def weights_left_shoe(p):
    toe = rig.smoothstep(-0.05, -0.095, p[:, 1])
    return {"LeftFoot": 1.0 - toe, "LeftToeBase": toe}


def head_only(p):
    return {"Head": np.ones(len(p))}


# ------------------------------------------------------------------ build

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


def pair(piece):
    return [piece, piece.mirrored()]


# The sheets draw big heads. The head is shaped at a plain size and then
# enlarged about the chin, so every measurement above stays easy to read.
HEAD_SCALE = 1.12
HEAD_PIVOT = np.array([0.0, 0.0, 0.745])


def enlarge(piece):
    piece.verts = HEAD_PIVOT + (piece.verts - HEAD_PIVOT) * HEAD_SCALE
    return piece


def build(cfg, hair_pieces, only=None):
    """Create the meshes and armature for one founder. Returns (armature, objects).

    hair_pieces(cfg) returns the hair, beard and other head pieces in the hair
    colour. only limits the build to some nodes, for quick looks while shaping.
    """
    h, name, c = cfg["height"], cfg["name"], cfg["colours"]
    arm = rig.make_armature(name, armature_spec(h))
    objects = {}
    wanted = lambda part: only is None or part in only
    flat = lambda key, hex_colour, rough: rig.make_material(f"{name}_{key}", hex_colour, roughness=rough)
    painted = lambda key, rough: rig.make_material(f"{name}_{key}", "#FFFFFF", roughness=rough, vertex_colours=True)

    if wanted("Skin"):
        # a painted face needs closer points to carry the sheet's detail
        head_tris = 36000 if cfg.get("painted") else 6500
        head = sculpt.solid(lambda q: head_sdf(q, cfg), (-0.135, -0.150, 0.650), (0.135, 0.130, 0.985), 0.003, head_tris)
        enlarge(paint_head(head, cfg)).weigh(weights_head)
        mouth = enlarge(mouth_piece(cfg)).weigh(head_only)
        arm_l = sculpt.solid(lambda q: left_arm(q, cfg), (0.150, -0.075, 0.275), (0.305, 0.055, 0.545), 0.0025, 2200, longest=0.024, relax=0)
        arm_l.paint(c["skin"]).weigh(weights_left_arm)
        face_bits = [] if cfg.get("painted") else [mouth]          # a painted face carries its own mouth
        objects["Skin"] = sculpt.assemble(f"{name}_Skin", [head] + face_bits + pair(arm_l), painted("Skin", 0.72), arm, h)

    if wanted("Face"):
        pieces = eye_pieces(cfg, 1) + eye_pieces(cfg, -1) + cfg.get("face_extras", lambda _cfg: [])(cfg)
        for piece in pieces:
            enlarge(piece).weigh(head_only)
        objects["Face"] = sculpt.assemble(f"{name}_Face", pieces, painted("Face", 0.3), arm, h)

    if wanted("Hair"):
        brows = sculpt.solid(lambda q: brow_sdf(q, cfg), (-0.10, -0.135, 0.845), (0.10, -0.050, 0.905), 0.0014, 700)
        pieces = ([] if cfg.get("painted") else [brows]) + hair_pieces(cfg)
        for piece in pieces:
            enlarge(piece).weigh(head_only)
        objects["Hair"] = sculpt.assemble(f"{name}_Hair", pieces, flat("Hair", c["hair"], 0.62), arm, h)

    if wanted("Top"):
        top = sculpt.solid(lambda q: top_sdf(q, cfg), (-0.31, -0.16, 0.36), (0.31, 0.17, 0.78), 0.0032, cfg["top"].get("tris", 9500), longest=0.030, relax=0)
        top.weigh(weights_top(cfg))
        pieces = [top]
        if cfg["top"]["kind"] == "hoodie":
            pieces += drawstrings(cfg, lambda q: top_sdf(q, cfg))
        objects["Top"] = sculpt.assemble(f"{name}_Top", pieces, flat("Top", c["top"], 0.95), arm, h)

    if wanted("Inner") and cfg["top"]["kind"] == "jacket":
        inner = sculpt.solid(lambda q: inner_sdf(q, cfg), (-0.14, -0.16, 0.38), (0.14, 0.17, 0.78), 0.003, 3500, longest=0.030, relax=0)
        inner.weigh(weights_body_only)
        pieces = [inner] + drawstrings(cfg, lambda q: inner_sdf(q, cfg))
        objects["Inner"] = sculpt.assemble(f"{name}_Inner", pieces, flat("Inner", c["inner"], 0.95), arm, h)

    if wanted("Bottom"):
        bottom = sculpt.solid(lambda q: bottom_sdf(q, cfg), (-0.23, -0.14, 0.03), (0.23, 0.14, 0.50), 0.0035, cfg["bottom"].get("tris", 4500), longest=0.034)
        bottom.weigh(weights_bottom)
        objects["Bottom"] = sculpt.assemble(f"{name}_Bottom", [bottom], flat("Bottom", c["bottom"], 0.9), arm, h)

    if wanted("Shoes"):
        upper = sculpt.solid(shoe_upper, (0.05, -0.15, 0.0), (0.19, 0.08, 0.12), 0.0025, 1100).paint(c["shoes"]).weigh(weights_left_shoe)
        sole = sculpt.solid(shoe_sole, (0.05, -0.15, -0.01), (0.19, 0.08, 0.03), 0.0025, 500).paint(c["sole"]).weigh(weights_left_shoe)
        laces = [piece.weigh(weights_left_shoe) for piece in lace_pieces(cfg)]
        pieces = []
        for piece in [upper, sole] + laces:
            pieces += pair(piece)
        objects["Shoes"] = sculpt.assemble(f"{name}_Shoes", pieces, painted("Shoes", 0.7), arm, h)
    return arm, objects


def drawstrings(cfg, shape):
    """Two cords hanging from the neck of a hoodie, each with a small tip."""
    pieces = []
    for side in (1, -1):
        zs = np.linspace(0.652, 0.578, 12)
        xs = side * (0.021 + 0.004 * (0.652 - zs) / 0.074)
        radius = np.where(zs < 0.590, 0.0062, 0.0042)
        points = sculpt.lay_on(shape, xs, zs, 0.0036)
        pieces.append(sculpt.tube(points, radius, sides=8).weigh(weights_body_only))
    return pieces
