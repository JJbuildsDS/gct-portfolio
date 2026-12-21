"""Low-top white sneaker modelled as signed-distance parts (v11 on).

The v01 to v10 shoes were the sculpt grown by a wide margin and cut by the two-view outline, which
left flat extruded walls and stripes. These parts are modelled directly to the sheet's sneaker:
low rounded toe box rising to the laces, toe-cap and side seams, collar and heel counter, tongue,
four lace rows lying on the vamp, and a thick sole flush with the upper with a groove.

Placement is measured from the sheet crops (lm_concept_*.json, 1.012 mm per pixel): shoe centres
about 0.168 m either side of the middle in the front view, about 0.17 m wide there and 0.27 m long
in the side view, which a 0.25 m by 0.10 m shoe turned out 20 degrees gives.
Local coordinates: x across, y along with the toe at -y, z up.
"""
import numpy as np

from sdf import ellipsoid, capsule, round_box, smin, smax

X0, Y0, YAW = 0.162, 0.015, 20.0
HALF_L, HALF_W = 0.125, 0.050
SOLE_TOP = 0.027


def local(p):
    q = p.copy()
    q[..., 0] = np.abs(q[..., 0]) - X0
    q[..., 1] = q[..., 1] + Y0
    a = np.radians(YAW)
    x, y = q[..., 0].copy(), q[..., 1].copy()
    q[..., 0] = x * np.cos(a) - y * np.sin(a)
    q[..., 1] = x * np.sin(a) + y * np.cos(a)
    return q


def to_world(q, side=1):
    """Local point (x, y, z) to world, for placing things such as the ankle."""
    a = np.radians(YAW)
    x, y = q[0] * np.cos(a) + q[1] * np.sin(a), -q[0] * np.sin(a) + q[1] * np.cos(a)
    return np.array([side * (x + X0), y - Y0, q[2]])


def groove(d, line, width=0.0011, depth=0.0016):
    """Cut a thin seam where the field `line` crosses zero, only near the surface of d."""
    g = np.maximum(np.abs(line) - width, -(d + depth))
    return smax(d, -g, 0.0012)


def _body(q):
    d = round_box(q, (0, 0.000, 0.040), (HALF_W - 0.001, HALF_L - 0.006, 0.016), 0.016)          # walls above the sole
    d = smin(d, ellipsoid(q, (0, 0.030, 0.052), (HALF_W, 0.095, 0.050)), 0.03)                  # vamp rising to the laces
    d = smin(d, ellipsoid(q, (0, -0.072, 0.036), (HALF_W - 0.002, 0.054, 0.027)), 0.03)         # low toe box
    d = smin(d, ellipsoid(q, (0, 0.068, 0.064), (HALF_W - 0.004, 0.054, 0.054)), 0.025)         # heel counter and collar
    d = smax(d, -ellipsoid(q, (0, 0.060, 0.122), (0.035, 0.044, 0.030)), 0.008)                # foot opening
    return d


def _top_z(y):
    """Height of the upper's centre line at local y (for laying the laces on it)."""
    zs = np.linspace(0.02, 0.14, 241)
    pts = np.stack([np.zeros_like(zs), np.full_like(zs, y), zs], -1)
    inside = _body(pts) < 0
    return float(zs[inside].max()) if inside.any() else 0.08


LACE_Y = [-0.034 + i * 0.017 for i in range(4)]
LACE_Z = [_top_z(y) for y in LACE_Y]


def upper(p):
    q = local(p)
    z = q[..., 2]
    d = _body(q)
    tongue = capsule(q, (0, LACE_Y[0] - 0.006, LACE_Z[0] - 0.006), (0, 0.046, LACE_Z[-1] + 0.004), 0.008)
    tongue = np.maximum(tongue, np.abs(q[..., 0]) - 0.024)
    d = smin(d, tongue, 0.008)
    d = np.maximum(d, SOLE_TOP - 0.004 - z)                                             # sits in the sole
    d = groove(d, ellipsoid(q, (0, -0.104, 0.024), (0.060, 0.060, 0.055)))             # toe cap
    d = groove(d, ellipsoid(q, (0, -0.012, 0.112), (0.080, 0.068, 0.082)))             # side panel
    d = groove(d, ellipsoid(q, (0, 0.120, 0.036), (0.070, 0.052, 0.058)))              # heel counter
    return d


def laces(p):
    q = local(p)
    d = np.full(p.shape[:-1], 1.0)
    for y, z in zip(LACE_Y, LACE_Z):
        z = z + 0.0015
        d = np.minimum(d, capsule(q, (-0.022, y, z), (0.022, y + 0.004, z + 0.001), 0.0030))
        for s in (-1, 1):                                                                # eyelet ends
            d = np.minimum(d, capsule(q, (0.022 * s, y + 0.002, z), (0.026 * s, y + 0.003, z - 0.005), 0.0026))
    return d


def sole(p):
    q = local(p)
    z = q[..., 2]
    d = round_box(q, (0, 0.004, 0.014), (HALF_W + 0.0015, HALF_L - 0.004, 0.014), 0.012)
    d = smin(d, ellipsoid(q, (0, -0.074, 0.0145), (HALF_W + 0.0015, 0.055, 0.0150)), 0.012)   # round toe
    d = smax(d, -z, 0.003)                                  # slightly rounded bottom edge
    d = np.maximum(d, z - SOLE_TOP)
    d = groove(d, z - 0.010, 0.0009, 0.0012)                                                  # groove around the side
    return d


def shoe(p):
    return smin(upper(p), laces(p), 0.0015)
