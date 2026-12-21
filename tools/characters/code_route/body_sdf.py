"""Founder 1's clothes and hands as signed distance fields, measured off the sheet.

Front view: X = (col - 655) * S, Z = (1250 - row) * S. Side view: Y = -(col - 650) * S.
The sheet shows a chunky toy build: a round belly in a heavy black hoodie with
pushed-up, bunched sleeves, a kangaroo pocket and a ribbed hem; wide straight
khaki trousers that break over white low-top sneakers turned slightly out.
"""
import numpy as np
import os, sys
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from sdf import ellipsoid, sphere, round_cone, capsule, round_box, smin, smax, rot_matrix  # noqa: E402


def mx(p):
    q = p.copy(); q[..., 0] = np.abs(q[..., 0]); return q


def torus_y(p, c, R, r, scale_x=1.0, scale_y=1.0):
    """Ring around the vertical axis (lying flat), stretched to an ellipse."""
    q = p - np.asarray(c)
    qx, qy = q[..., 0] / scale_x, q[..., 1] / scale_y
    ring = np.hypot(np.hypot(qx, qy) - R, q[..., 2]) - r
    return ring


def torus_axis(p, c, axis, R, r):
    """Ring around an arbitrary axis."""
    a = np.asarray(axis, float); a /= np.linalg.norm(a)
    q = p - np.asarray(c)
    h = q @ a
    radial = np.linalg.norm(q - h[..., None] * a, axis=-1)
    return np.hypot(radial - R, h) - r


SHOULDER = np.array([0.200, 0.010, 0.805])
ELBOW = np.array([0.262, 0.018, 0.672])
CUFF = np.array([0.288, 0.005, 0.565])
WRIST = np.array([0.300, -0.004, 0.505])


def hoodie(p):
    m = mx(p)
    d = ellipsoid(p, (0, 0.010, 0.705), (0.182, 0.136, 0.165))                       # chest and back
    d = smin(d, ellipsoid(p, (0, -0.010, 0.590), (0.188, 0.152, 0.130)), 0.05)        # round belly
    d = smin(d, ellipsoid(p, (0, 0.000, 0.500), (0.184, 0.140, 0.060)), 0.04)         # down to the hem
    d = smin(d, sphere(m, (0.150, 0.012, 0.785), 0.046), 0.05)                        # shoulders
    # hood: lies round the back of the neck and comes forward down both sides to a V on the chest
    d = smin(d, smax(torus_y(p, (0, 0.030, 0.856), 0.095, 0.032, 1.0, 1.0), -(p[..., 1] + 0.02), 0.02), 0.03)
    d = smin(d, ellipsoid(p, (0, 0.112, 0.878), (0.092, 0.045, 0.072)), 0.03)         # hood lying down the back
    for s_ in (1,):
        d = smin(d, round_cone(m, (0.088, -0.012, 0.875), (0.016, -0.122, 0.800), 0.028, 0.018), 0.02)   # hood edges to the V
    d = smax(d, -capsule(p, (0, 0.004, 0.84), (0, 0.004, 1.02), 0.060), 0.008)         # neck hole
    d = smax(d, -round_box(p, (0, -0.110, 0.905), (0.030, 0.07, 0.075), 0.02, rot_matrix(0, 0, 0)), 0.012)
    # sleeves: slim upper arm, then the sleeve pushed up into soft bunched rolls
    d = smin(d, round_cone(m, SHOULDER, ELBOW, 0.050, 0.052), 0.03)
    d = smin(d, round_cone(m, ELBOW, CUFF, 0.054, 0.050), 0.02)
    ax = CUFF - ELBOW
    for t, r in ((0.08, 0.017), (0.36, 0.019), (0.64, 0.019), (0.92, 0.016)):
        c = ELBOW + ax * t
        R = 0.054 + (0.050 - 0.054) * t - 0.002
        d = smin(d, torus_axis(m, c, ax, R, r), 0.008)
    # ribbed hem band
    d = smin(d, torus_y(p, (0, 0.000, 0.474), 0.160, 0.022, 1.13, 0.85), 0.010)
    # kangaroo pocket: a low panel, narrower at the top, slanted sides
    q = p.copy(); q[..., 0] = np.abs(q[..., 0]) + 0.05 * (p[..., 2] - 0.49) / 0.10
    pocket = round_box(q, (0, -0.153, 0.538), (0.112, 0.012, 0.060), 0.010)
    d = smin(d, pocket, 0.004)
    d = np.maximum(d, 0.452 - p[..., 2])                                              # hem bottom
    return d


def tee(p):
    return ellipsoid(p, (0, -0.070, 0.842), (0.055, 0.020, 0.035))


def drawstrings(p):
    m = mx(p)
    d = round_cone(m, (0.038, -0.118, 0.862), (0.040, -0.150, 0.735), 0.0045, 0.0045)
    d = smin(d, capsule(m, (0.040, -0.150, 0.735), (0.040, -0.152, 0.715), 0.0062), 0.003)
    return d


def trousers(p):
    m = mx(p)
    seat = ellipsoid(p, (0, 0.008, 0.438), (0.168, 0.126, 0.066))                     # seat and hips
    leg = round_cone(m, (0.094, 0.004, 0.420), (0.114, -0.004, 0.240), 0.082, 0.078)
    leg = smin(leg, round_cone(m, (0.114, -0.004, 0.240), (0.155, 0.002, 0.118), 0.077, 0.068), 0.03)
    leg = smin(leg, torus_axis(m, (0.157, 0.004, 0.116), (0.25, 0.15, 1), 0.062, 0.011), 0.015)   # break over the shoe
    d = smin(seat, leg, 0.025)
    d = np.maximum(d, 0.106 - p[..., 2] - 0.25 * np.maximum(p[..., 1], 0))      # hem lower at the heel
    d = np.maximum(d, p[..., 2] - 0.470)
    return d


SHOE_YAW = 12.0


def shoe_local(p):
    """Shoe coordinates: x across, y along (toe at -y), z up, origin under the ball of the foot."""
    q = p.copy()
    side = np.sign(q[..., 0])
    q[..., 0] = np.abs(q[..., 0]) - 0.178
    q[..., 1] = q[..., 1] + 0.008
    a = np.radians(SHOE_YAW)
    # turn the toe out: rotate about z by -yaw on the left foot (mirrored on the right)
    x, y = q[..., 0], q[..., 1]
    q[..., 0] = x * np.cos(a) - y * np.sin(a)
    q[..., 1] = x * np.sin(a) + y * np.cos(a)
    return q


def shoe_upper(p):
    q = shoe_local(p)
    d = ellipsoid(q, (0, 0.005, 0.054), (0.057, 0.130, 0.055))
    d = smin(d, ellipsoid(q, (0, 0.052, 0.072), (0.052, 0.064, 0.060)), 0.03)        # heel and collar
    d = smin(d, ellipsoid(q, (0, -0.068, 0.039), (0.055, 0.070, 0.037)), 0.03)       # toe box
    d = smax(d, -ellipsoid(q, (0, 0.044, 0.128), (0.043, 0.056, 0.032)), 0.01)       # opening
    return np.maximum(d, 0.020 - q[..., 2])


def shoe_sole(p):
    q = shoe_local(p)
    d = round_box(q, (0, 0.004, 0.014), (0.056, 0.134, 0.014), 0.010)
    d = smin(d, ellipsoid(q, (0, -0.088, 0.015), (0.057, 0.055, 0.015)), 0.01)
    return np.maximum(d, -q[..., 2])


def laces(p):
    q = shoe_local(p)
    d = np.full(p.shape[:-1], 1.0)
    for i in range(4):
        y = -0.035 + i * 0.020
        z = 0.087 + i * 0.008
        d = np.minimum(d, capsule(q, (-0.024, y, z - 0.004), (0.024, y, z - 0.004), 0.0040))
    return d


def hands(p):
    """Forearm out of the sleeve, a chunky relaxed hand, palm toward the thigh."""
    m = mx(p)
    d = round_cone(m, (0.284, 0.004, 0.600), WRIST, 0.038, 0.032)
    palm_c = np.array([0.307, -0.010, 0.455])
    d = smin(d, ellipsoid(m, palm_c, (0.024, 0.042, 0.045)), 0.02)
    for i, (y, ln) in enumerate(((-0.034, 0.040), (-0.012, 0.045), (0.010, 0.043), (0.030, 0.035))):
        top = np.array([0.309, y, 0.418])
        mid = top + np.array([-0.002, -0.010, -ln * 0.55])
        tip = mid + np.array([-0.006, -0.016, -ln * 0.35])
        r = 0.0115 if i in (1, 2) else 0.0105
        d = smin(d, round_cone(m, top, mid, r, r * 0.95), 0.006)
        d = smin(d, round_cone(m, mid, tip, r * 0.95, r * 0.85), 0.004)
    d = smin(d, round_cone(m, (0.300, -0.040, 0.468), (0.296, -0.058, 0.428), 0.013, 0.011), 0.008)   # thumb
    return d
