"""What makes each founder their own: hair, beard, build, clothes and colours.

Colours were read from the approved sheets. Nothing here comes from a photo.
The repo is public, so the founders are numbered here and not described.
"""
import numpy as np

import founder_base as fb
import rig
import sculpt
import sdf


def profile(points):
    """A hairline drawn in side view: lowest hair height for each front-to-back position."""
    ys, zs = np.array(points, dtype=np.float64).T
    return lambda x, y: np.interp(y, ys, zs)


# Hairline for a full head of hair: across the forehead, down a sideburn,
# up over the ear and down to the nape.
FULL_LINE = profile([(-0.13, 0.914), (-0.085, 0.910), (-0.050, 0.884), (-0.024, 0.836), (-0.008, 0.836),
                     (0.002, 0.862), (0.036, 0.862), (0.052, 0.826), (0.068, 0.800), (0.14, 0.790)])
# A long loose fringe that also hides the top of the ears.
LOOSE_LINE = profile([(-0.13, 0.903), (-0.085, 0.900), (-0.050, 0.874), (-0.024, 0.834), (-0.008, 0.834),
                      (0.002, 0.846), (0.036, 0.846), (0.052, 0.822), (0.068, 0.800), (0.14, 0.792)])
# Only the top of the head: the sides and back are clipped short.
TOP_LINE = profile([(-0.13, 0.926), (-0.060, 0.922), (0.0, 0.912), (0.060, 0.900), (0.14, 0.872)])


def curl_lobes(cfg):
    """Centres and sizes of the round lobes that make up curly hair."""
    hs = cfg["hair"]
    rng = np.random.default_rng(hs["seed"])
    radii = fb.skull_radii(cfg)
    golden = np.pi * (3.0 - np.sqrt(5.0))
    total = 1400
    candidates = []
    for i in range(total):
        up = 1.0 - 1.8 * (i + 0.5) / total
        ring = np.sqrt(max(0.0, 1.0 - up * up))
        d = np.array([ring * np.cos(i * golden), ring * np.sin(i * golden), up])
        s = fb.SKULL_CENTRE + d * radii
        n = fb.unit(d / radii)
        t = float(rig.smoothstep(hs["low_z"], hs["high_z"], s[2]))
        r = fb.mix(hs["r_low"], hs["r_top"], t) * rng.uniform(0.9, 1.12)
        thick = fb.mix(hs["t_low"], hs["t_top"], t) + hs.get("side", 0.0) * t * abs(d[0]) ** 1.5
        centre = s + n * (thick - r)
        if centre[2] - r * hs.get("hang", 0.45) < hs["line"](s[0], s[1]):
            continue
        candidates.append((centre, r))
    order = rng.permutation(len(candidates))
    lobes = []
    for index in order:
        centre, r = candidates[index]
        if all(np.linalg.norm(centre - c) > hs["pack"] * (r + q) for c, q in lobes):
            lobes.append((centre, r))
    for centre, r in hs.get("extra", ()):                 # hand-placed curls, both sides
        lobes.append((np.array(centre, dtype=np.float64), r))
    return lobes


def curls_sdf(p, cfg, lobes):
    hs = cfg["hair"]
    x, y, z = p[..., 0], p[..., 1], p[..., 2]
    d = sdf.smax(fb.skull(p, cfg, hs["cap"]), hs["line"](x, y) - z, 0.010)
    for centre, r in lobes:
        d = sdf.smin(d, sdf.sphere(p, centre, r), hs["k"])
    return d


def swept_sdf(p, cfg):
    """Short sides with a fuller top combed up and back in thick strands."""
    hs = cfg["hair"]
    x, y, z = p[..., 0], p[..., 1], p[..., 2]
    d = sdf.smax(fb.skull(p, cfg, 0.006), hs["line"](x, y) - z, 0.006)
    radii = fb.skull_radii(cfg)
    count = hs["strands"]
    for index, u in enumerate(np.linspace(-1.0, 1.0, count)):
        x0 = u * hs["spread"]
        across = np.sqrt(1.0 - (x0 / radii[0]) ** 2)        # the skull is smaller away from the middle
        wobble = 1.0 + 0.08 * np.sin(index * 2.4)
        points, sizes = [], []
        for t in np.linspace(0.0, 1.0, 9):
            angle = np.radians(fb.mix(30.0, 168.0 - 14.0 * u * u, t))
            lift = hs["lift"] * np.exp(-((t - 0.22) / 0.26) ** 2) * (1.0 - 0.35 * u * u) + 0.004
            size = fb.mix(hs["thick"], hs["thick"] * 0.62, t) * (1.0 - 0.3 * np.exp(-(t / 0.1) ** 2)) * wobble
            ring = np.array([0.0, -np.cos(angle), np.sin(angle)])
            points.append(fb.SKULL_CENTRE + np.array([x0 + hs["lean"] * t, 0.0, 0.0]) + ring * (radii * np.array([1.0, across, across]) + lift))
            sizes.append(size)
        strand = None
        for i in range(len(points) - 1):
            part = sdf.round_cone(p, points[i], points[i + 1], sizes[i], sizes[i + 1])
            strand = part if strand is None else np.minimum(strand, part)
        d = sdf.smin(d, strand, hs["k"])
    return d


def beard_sdf(p, cfg):
    y, z = p[..., 1], p[..., 2]
    base = fb.head_base(p, cfg)
    region = np.maximum(fb.beard_region(p, cfg), 0.737 - z)
    full = rig.smoothstep(0.0, -0.007, region)             # thin at its edges, full in the middle
    k = cfg.get("beard_scale", 1.0)                        # a painted beard needs less bulk
    thick = (0.0016 + full * (0.0032 + 0.0045 * rig.smoothstep(0.800, 0.765, z) * rig.smoothstep(-0.02, -0.07, y))) * k
    return sculpt.shell(base, thick, region, 0.0035)


def hair_pieces(cfg):
    hs = cfg["hair"]
    box = ((-0.17, -0.17, 0.76), (0.17, 0.17, 1.04))
    if hs["kind"] == "curls":
        lobes = curl_lobes(cfg)
        pieces = [sculpt.solid(lambda q: curls_sdf(q, cfg, lobes), *box, 0.003, hs["tris"])]
    else:
        pieces = [sculpt.solid(lambda q: swept_sdf(q, cfg), *box, 0.003, hs["tris"])]
    if cfg.get("beard"):
        pieces.append(sculpt.solid(lambda q: beard_sdf(q, cfg), (-0.12, -0.14, 0.72), (0.12, 0.03, 0.86), 0.0022, 2600))
    return pieces


def ear_studs(cfg):
    stud = lambda q: sdf.sphere(q, (0.1080, 0.006, 0.7985), 0.0046)
    piece = sculpt.solid(stud, (0.098, -0.004, 0.788), (0.119, 0.016, 0.809), 0.0012, 120).paint("#D9DADF")
    return fb.pair(piece)


EYES = dict(x=0.039, z=0.8385, a=0.0235, b_up=0.0178, b_down=0.0205, iris=0.0152, pupil=0.0078, bulge=0.0022)
COMMON = {"eye_white": "#F6F0E8", "eye_shade": "#D8CCC2", "pupil": "#120A08", "lash": "#1B1210",
          "iris": "#6A3A1E", "iris_light": "#8A5228", "iris_rim": "#2E170C", "laces": "#F4EEE6"}

FOUNDERS = {
    "founder1": dict(
        name="Founder1", height=1.25, girth=1.0,
        face=dict(width=1.0, cheek=1.0, chin=1.0, jaw=1.0),
        eyes=EYES,
        brows=dict(path=[(0.015, 0.8830, 0.0066), (0.037, 0.8860, 0.0072), (0.061, 0.8835, 0.0064), (0.081, 0.8745, 0.0040)]),
        mouth=dict(z=0.7765, width=0.034, curve=0.0085),
        stubble=dict(colour="#5A4A44", amount=0.5),
        hair=dict(kind="curls", seed=7, line=FULL_LINE, r_top=0.0190, r_low=0.0135, t_top=0.029, t_low=0.011,
                  low_z=0.855, high_z=0.935, side=0.006, cap=0.007, k=0.004, pack=0.58, tris=11000),
        top=dict(kind="hoodie", sleeves="pushed", hem=0.405),
        bottom=dict(thigh=1.0, ankle=1.0, hem=0.050),
        eyewear=[("Sunglasses", "gct_shades")],
        sheet_tweaks=dict(face=dict(nose_out=0.55, jaw=0.70, cheek=0.90, chin=0.92),
                          hair=dict(r_top=0.0135, r_low=0.0105, t_top=0.026, t_low=0.010, tris=16000)),
        colours=dict(COMMON, skin="#EBA57D", blush="#E88468", lip="#D9705C", mouth="#8A4031", hair="#352622",
                     top="#3A3130", bottom="#B8967A", shoes="#F1E6DA", sole="#E9DCCD"),
    ),
    "founder2": dict(
        name="Founder2", height=1.25, girth=1.02,
        face=dict(width=1.0, cheek=1.0, chin=1.0, jaw=1.0),
        eyes=EYES,
        brows=dict(path=[(0.014, 0.8825, 0.0072), (0.037, 0.8868, 0.0080), (0.061, 0.8848, 0.0070), (0.082, 0.8745, 0.0040)]),
        mouth=dict(z=0.7765, width=0.030, curve=0.0075),
        beard=True,
        hair=dict(kind="swept", line=TOP_LINE, strands=7, spread=0.070, thick=0.0215, lift=0.020, lean=0.012, k=0.0035, tris=7500,
                  fade=dict(line=FULL_LINE, depth=0.055, amount=0.86)),
        face_extras=ear_studs,
        top=dict(kind="hoodie", sleeves="long", hem=0.400, arm_from=0.62),
        bottom=dict(thigh=1.06, ankle=1.10, hem=0.046, cargo=True, folds=((0.026, 0.068), (0.052, 0.066)), tris=6000),
        eyewear=[("Sunglasses", "gct_shades")],
        sheet_tweaks=dict(face=dict(nose_out=0.6)),
        beard_scale=0.5,
        eyewear_fit=dict(centre=(0.0, -0.121, 0.8430)),   # shorter nose, so the shades sit closer to the face
        colours=dict(COMMON, skin="#EDA57A", blush="#E88468", lip="#D9785F", mouth="#8A4031", hair="#17120F",
                     top="#4E4833", bottom="#28231F", shoes="#F1E8DE", sole="#1E1A17"),
    ),
    "founder3": dict(
        name="Founder3", height=1.25, girth=0.90,
        face=dict(width=0.95, cheek=0.92, chin=0.86, jaw=0.86),
        eyes=dict(EYES, x=0.0375),
        brows=dict(path=[(0.014, 0.8825, 0.0064), (0.035, 0.8858, 0.0070), (0.058, 0.8832, 0.0062), (0.077, 0.8745, 0.0038)]),
        mouth=dict(z=0.7765, width=0.032, curve=0.0090),
        hair=dict(kind="curls", seed=11, line=LOOSE_LINE, r_top=0.0235, r_low=0.0170, t_top=0.036, t_low=0.016,
                  low_z=0.850, high_z=0.930, side=0.024, cap=0.008, k=0.0045, pack=0.58, hang=0.6, tris=11000,
                  extra=[((-0.030, -0.106, 0.909), 0.016), ((0.004, -0.110, 0.905), 0.015), ((0.036, -0.104, 0.908), 0.016)]),
        top=dict(kind="jacket", sleeves="long", hem=0.400, arm_from=0.62, grow=0.005, sleeve=0.97),
        bottom=dict(thigh=0.90, ankle=0.86, hem=0.046),
        eyewear=[("Glasses", "clear_square"), ("Sunglasses", "gct_shades")],
        sheet_tweaks=dict(face=dict(nose_out=0.5, jaw=0.70, cheek=0.84, chin=0.82),
                          hair=dict(r_top=0.0175, r_low=0.0130, t_top=0.031, t_low=0.013, tris=16000)),
        colours=dict(COMMON, skin="#E69A6E", blush="#E07E60", lip="#CF735A", mouth="#844030", hair="#241A17",
                     top="#2B2321", inner="#F2E7DE", bottom="#6F8FBE", shoes="#8F8884", sole="#F1ECE6"),
    ),
}

# Where a pair of glasses sits on the shared head (figure one unit tall).
EYEWEAR_FIT = dict(centre=(0.0, -0.130, 0.8430), arm_length=0.142, arm_spread=0.02)
