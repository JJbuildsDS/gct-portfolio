"""Founder 1's head sculpted in code as a signed distance field.

Every form is a smooth union of simple shapes, so cheeks, nose, lips and ears
melt into each other the way a clay or Pixar-style sculpt does, with no seams.
Landmarks are measured off the approved sheet (front and side views at
1.25 m / 1225 px). Axes: x is the character's left, y is behind, z is up, metres.
"""
import numpy as np
import os, sys
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from sdf import ellipsoid, sphere, round_cone, capsule, smin, smax, rot_matrix  # noqa: E402

EYE_L = np.array([0.0485, -0.093, 1.052])     # character's left eye centre
EYE_R = EYE_L * np.array([-1, 1, 1])
EYE_R_BALL = 0.0275                           # eyeball radius
EAR_C = np.array([0.105, 0.028, 1.027])


def mirror_x(p):
    q = p.copy()
    q[..., 0] = np.abs(q[..., 0])
    return q


def smile_z(x):
    """Height of the mouth line: a gentle upturned smile."""
    return 0.9745 + 6.0 * x * x


def head(p):
    m = mirror_x(p)                               # symmetric parts use |x|
    d = ellipsoid(p, (0, 0.004, 1.098), (0.102, 0.121, 0.128))                 # cranium
    d = smin(d, ellipsoid(p, (0, -0.045, 1.005), (0.092, 0.085, 0.090)), 0.03)  # face and cheeks
    d = smin(d, ellipsoid(p, (0, -0.040, 0.963), (0.080, 0.078, 0.052)), 0.045)  # wide jaw
    d = smin(d, ellipsoid(p, (0, -0.090, 0.936), (0.048, 0.040, 0.030)), 0.02)  # chin
    d = smin(d, sphere(m, (0.053, -0.080, 1.004), 0.041), 0.035)                # full cheeks
    d = smin(d, capsule(m, (0.0, -0.110, 1.088), (0.064, -0.096, 1.086), 0.016), 0.018)   # brow ridge
    # nose: broad soft bridge, big round tip, wings
    d = smin(d, round_cone(p, (0, -0.128, 1.033), (0, -0.147, 1.019), 0.002, 0.007), 0.014)
    d = smin(d, sphere(p, (0, -0.149, 1.010), 0.019), 0.012)
    d = smin(d, sphere(m, (0.0195, -0.137, 1.001), 0.0130), 0.008)
    d = smax(d, -ellipsoid(m, (0.0105, -0.150, 0.995), (0.0050, 0.0055, 0.0032)), 0.003)   # nostrils
    # muzzle and lips
    d = smin(d, ellipsoid(p, (0, -0.108, 0.982), (0.052, 0.030, 0.026)), 0.020)        # muzzle under the nose
    d = smin(d, ellipsoid(p, (0, -0.135, 0.979), (0.040, 0.012, 0.008)), 0.006)        # upper lip
    d = smin(d, ellipsoid(p, (0, -0.130, 0.964), (0.032, 0.012, 0.009)), 0.006)        # lower lip
    x = p[..., 0]
    groove = np.abs(p[..., 2] - smile_z(x)) - 0.0010
    groove = np.maximum(groove, np.abs(x) - 0.049)
    groove = np.maximum(groove, p[..., 1] + 0.110)
    d = smax(d, -groove, 0.0025)                                                # mouth line
    d = smax(d, -sphere(m, (0.050, -0.124, smile_z(0.050) + 0.001), 0.0040), 0.004)  # smile corners
    # eye sockets: the eyeballs sit in these, the lids cover them
    d = smax(d, -sphere(m, EYE_L, EYE_R_BALL + 0.0012), 0.003)
    # ears, joined into the head with a wide blend so there is no gap
    ear = ear_sdf(m)
    d = smin(d, ear, 0.010)
    # neck
    d = smin(d, round_cone(p, (0, 0.012, 0.84), (0, 0.004, 0.97), 0.060, 0.055), 0.03)
    return d


def ear_sdf(m):
    rot = rot_matrix(-10, -6, 3)       # top leans back, the ear opens slightly forward and lies close to the head
    outer = ellipsoid(m, EAR_C, (0.013, 0.033, 0.042), rot)
    outer = smin(outer, ellipsoid(m, EAR_C + np.array([0.000, 0.002, -0.026]), (0.011, 0.016, 0.015), rot), 0.008)  # lobe
    bowl = ellipsoid(m, EAR_C + np.array([0.010, -0.003, 0.004]), (0.008, 0.024, 0.031), rot)
    ear = smax(outer, -bowl, 0.004)
    ear = smin(ear, ellipsoid(m, EAR_C + np.array([0.003, -0.024, -0.004]), (0.006, 0.006, 0.010), rot), 0.004)  # tragus
    ear = smin(ear, ellipsoid(m, EAR_C + np.array([0.007, 0.007, 0.006]), (0.004, 0.009, 0.017), rot), 0.004)   # antihelix ridge
    ear = smax(ear, -sphere(m, EAR_C + np.array([0.011, -0.008, -0.008]), 0.0075), 0.003)                  # deeper bowl by the canal
    return ear


def lid_shell(p, eye, upper=True, open_deg=0.0):
    """Eyelid: a thin shell over the eyeball, cut by a tilted plane at the lid edge."""
    q = p - eye
    r = np.linalg.norm(q, axis=-1)
    shell = np.abs(r - (EYE_R_BALL + 0.0017)) - 0.0013
    side = np.sign(eye[0])
    # lid edge plane: upper lid covers the top of the iris, tilted down toward the outer corner
    if upper:
        n = np.array([0.0, 0.42, 1.0]); n /= np.linalg.norm(n)
        edge = -(q @ n - 0.0100)
        tilt = -0.05 * side * q[..., 0]
        cut = edge + tilt
    else:
        n = np.array([0.0, 0.25, -1.0]); n /= np.linalg.norm(n)
        cut = -(q @ n - 0.0205)
    d = smax(shell, cut, 0.002)
    if not upper:
        d = smax(d, q[..., 1] - 0.012, 0.004)  # only the front of the ball
    # The upper lid is a full cap that runs on over the top of the ball to the back,
    # hidden inside the head when open. A blink swings it forward about the eye centre
    # by about 110 degrees and it still covers the ball down to the lower lid.
    return d


def brow(p, side):
    """Thick flat-bottomed brow strip laid on the forehead surface."""
    m = p.copy(); m[..., 0] *= side
    a, b, c = (0.024, 1.090), (0.051, 1.097), (0.084, 1.090)
    x, z = m[..., 0], m[..., 2]
    def seg(p0, p1, r0, r1):
        px, pz = x - p0[0], z - p0[1]
        dx, dz = p1[0] - p0[0], p1[1] - p0[1]
        t = np.clip((px * dx + pz * dz) / (dx * dx + dz * dz), 0, 1)
        return np.hypot(px - t * dx, pz - t * dz) - (r0 + (r1 - r0) * t)
    d2 = np.minimum(seg(a, b, 0.0110, 0.0110), seg(b, c, 0.0110, 0.0078))
    d2 = np.maximum(d2, (1.0840 - 0.012 * (x - 0.02)) - z)          # flat bottom edge
    hs = head(p)
    return np.maximum(d2, np.abs(hs - 0.0002) - 0.0012)


def lash(p, eye):
    """Dark lash line along the upper lid edge, sitting just on top of the lid."""
    q = p - eye
    r = np.linalg.norm(q, axis=-1)
    side = np.sign(eye[0])
    n = np.array([0.0, 0.42, 1.0]); n /= np.linalg.norm(n)
    cut = -(q @ n - 0.0100) - 0.05 * side * q[..., 0]
    shell = np.abs(r - (EYE_R_BALL + 0.0026)) - 0.0014
    band = np.abs(cut + 0.0034) - 0.0034
    d = np.maximum(shell, band)
    return smax(d, q[..., 1] - 0.010, 0.003)


# ------------------------------------------------------------------ hair
HAIRLINE_DEG = [0, 30, 45, 54, 60, 84, 88, 120, 128, 180]
HAIRLINE_Z = [1.158, 1.152, 1.136, 1.115, 1.010, 1.010, 1.070, 1.070, 1.000, 0.962]


def hairline_z(p):
    phi = np.degrees(np.abs(np.arctan2(p[..., 0], -p[..., 1])))
    return np.interp(phi, HAIRLINE_DEG, HAIRLINE_Z)


def hair_base(p):
    """The solid hair under the curls: a cap that follows the skull, a tall mass on
    top and a fringe that leans over the forehead, cut along the hairline."""
    t = 0.011
    d = ellipsoid(p, (0, 0.006, 1.098), (0.102 + t, 0.121 + t, 0.128 + t))
    d = smin(d, ellipsoid(p, (0, -0.010, 1.150), (0.116, 0.128, 0.080)), 0.04)
    d = smin(d, ellipsoid(p, (0, -0.080, 1.172), (0.092, 0.052, 0.036)), 0.03)
    d = smin(d, ellipsoid(mirror_x(p), (0.088, -0.005, 1.118), (0.036, 0.075, 0.045)), 0.03)   # fuller sides above the ears
    hz = hairline_z(p)
    d = d + np.clip(0.008 - 0.5 * (p[..., 2] - hz), 0, 0.008)     # thinner toward the hairline: a soft edge
    d = smax(d, hz - p[..., 2], 0.004)
    d = smax(d, -(head(p) - 0.0003), 0.001)      # never inside the skin, no gap above it
    return d
