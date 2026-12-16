"""Founder 1 avatar, v02 method: clothes cut from the rounded two-view hull (vhull.py).

Each garment = the rounded hull of the concept's front and side outlines, intersected with the
garment's sculpt grown by a margin (the sculpt decides depth and which garment owns which region),
then cut at the measured hem, cuff and trouser-hem heights. The body is one SDF: the head with neck
and ears, plus each garment shrunk inward, so it meshes as one closed surface that stays inside the
clothes. Hair: a scalp cap grown to the hull above the hairline, curls on it, trimmed to the hull.

usage: blender-python build_avatar_vh.py <out.blend> <concept_dir> [--hair-cache f.npz] [--cell 0.0017]
"""
import json
import os
import sys
import time

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.path.insert(0, os.path.dirname(HERE))

import bpy  # noqa: E402
import numpy as np  # noqa: E402
from PIL import Image  # noqa: E402

import body_sdf as B  # noqa: E402
import sneaker as SN  # noqa: E402
import head_sdf as H  # noqa: E402
import vhull as VH  # noqa: E402
import build_avatar as BA  # noqa: E402
from sdf import smin, smax, round_cone  # noqa: E402
from blend_util import mesh_object  # noqa: E402

log = BA.log
eval_boxed, sdf_mesh, keep_largest = BA.eval_boxed, BA.sdf_mesh, BA.keep_largest


# ------------------------------------------------------------------ head changes measured on the sheet
# Front outline at ear height (rows 15-20 %) is 0.124-0.133 m from the centre on the sheet, 0.107-0.118 m
# on the round 5 head: the ears move out and up. At 24 % (jaw) the sheet is 0.102 m, the head 0.088 m.
H.EAR_C = np.array([0.119, 0.028, 1.037])
# v09 render vs sheet rows: eyes 5 mm high, brows 10 mm high, mouth 4 mm high
H.EYE_L = np.array([0.0485, -0.093, 1.047])
H.EYE_R = H.EYE_L * np.array([-1, 1, 1])
MOUTH_Z = 0.9660
# sheet feet: 18.5 % of H wide each from the front, 21.5 % long from the side; a 0.27 m shoe turned
# out about 28 degrees gives both
B.SHOE_YAW = 28.0


def smile_z(x):
    return MOUTH_Z + 6.0 * x * x


def _head_v04(p):
    """Round 5 head with the Step 3 face fixes: a smaller rounded nose with a bridge, the mouth
    moved down to the sheet's mouth line with defined lips, a fuller jaw, ears out to the sheet's
    width on a root that joins them to the head."""
    from sdf import ellipsoid, sphere, round_cone, capsule
    m = H.mirror_x(p)
    d = ellipsoid(p, (0, 0.004, 1.098), (0.102, 0.121, 0.128))                 # cranium
    d = smin(d, ellipsoid(p, (0, -0.045, 1.005), (0.092, 0.085, 0.090)), 0.03)  # face and cheeks
    d = smin(d, ellipsoid(p, (0, -0.040, 0.963), (0.080, 0.078, 0.052)), 0.045)  # jaw
    d = smin(d, ellipsoid(p, (0, -0.030, 0.952), (0.097, 0.075, 0.035)), 0.02)   # fuller jaw (sheet 0.102 m at 24 %)
    d = smin(d, ellipsoid(p, (0, -0.090, 0.936), (0.048, 0.040, 0.030)), 0.02)  # chin
    d = smin(d, sphere(m, (0.053, -0.080, 1.004), 0.041), 0.035)                # full cheeks
    d = smin(d, capsule(m, (0.0, -0.110, 1.088), (0.064, -0.096, 1.086), 0.016), 0.018)   # brow ridge
    # nose (v13): the sheet's nose is a broad soft bulb with a low bridge and full wings
    d = smin(d, round_cone(p, (0, -0.122, 1.040), (0, -0.140, 1.012), 0.006, 0.011), 0.016)
    d = smin(d, sphere(p, (0, -0.150, 1.004), 0.0170), 0.012)
    d = smin(d, sphere(m, (0.0185, -0.133, 0.998), 0.0125), 0.010)
    d = smax(d, -ellipsoid(m, (0.0105, -0.146, 0.990), (0.0035, 0.0040, 0.0022)), 0.002)   # nostrils
    # muzzle and lips, on the sheet's mouth line
    dz = MOUTH_Z - 0.9745
    d = smin(d, ellipsoid(p, (0, -0.108, 0.982 + dz), (0.052, 0.030, 0.026)), 0.020)
    d = smin(d, ellipsoid(p, (0, -0.136, 0.979 + dz), (0.042, 0.012, 0.0075)), 0.005)   # upper lip
    d = smin(d, ellipsoid(p, (0, -0.132, 0.963 + dz), (0.034, 0.013, 0.0095)), 0.005)   # lower lip
    x = p[..., 0]
    groove = np.abs(p[..., 2] - smile_z(x)) - 0.0012
    groove = np.maximum(groove, np.abs(x) - 0.050)
    groove = np.maximum(groove, p[..., 1] + 0.110)
    d = smax(d, -groove, 0.0025)                                                # mouth line
    d = smax(d, -sphere(m, (0.051, -0.124, smile_z(0.051) + 0.001), 0.0042), 0.004)   # smile corners
    d = smax(d, -sphere(m, H.EYE_L, H.EYE_R_BALL + 0.0012), 0.003)             # eye sockets
    d = smin(d, H.ear_sdf(m), 0.010)
    d = smin(d, ellipsoid(m, (0.104, 0.030, 1.036), (0.012, 0.020, 0.028)), 0.008)   # ear root
    d = smin(d, round_cone(p, (0, 0.012, 0.84), (0, 0.004, 0.97), 0.060, 0.055), 0.03)   # neck
    return d


def _brow_v04(p, side):
    """Brow strip lying on the skin (0 to 3 mm above it) so it is never buried."""
    m = p.copy(); m[..., 0] *= side
    a, b, c = (0.030, 1.074), (0.053, 1.082), (0.079, 1.075)   # v19: 7 mm lower than v15 (side brow_line -1.08 % in v18)
    x, z = m[..., 0], m[..., 2]

    def seg(p0, p1, r0, r1):
        px, pz = x - p0[0], z - p0[1]
        dx, dz = p1[0] - p0[0], p1[1] - p0[1]
        t = np.clip((px * dx + pz * dz) / (dx * dx + dz * dz), 0, 1)
        return np.hypot(px - t * dx, pz - t * dz) - (r0 + (r1 - r0) * t)
    d2 = np.minimum(seg(a, b, 0.0115, 0.0115), seg(b, c, 0.0115, 0.0080))
    d2 = np.maximum(d2, (1.0675 - 0.012 * (x - 0.02)) - z)
    hs = H.head(p)
    return np.maximum(d2, np.abs(hs - 0.0014) - 0.0016)


H.smile_z = smile_z
H.brow = _brow_v04
H.head = _head_v04


def pct_z(pct):
    return VH.H_M * (1 - pct / 100.0)


def sstep(e0, e1, x):
    t = np.clip((x - e0) / (e1 - e0), 0, 1)
    return t * t * (3 - 2 * t)


class Fields:
    def __init__(self, concept_dir):
        sys.path.insert(0, concept_dir)
        import gatelib as G
        lmf = json.load(open(os.path.join(concept_dir, "lm_concept_front.json")))
        lms = json.load(open(os.path.join(concept_dir, "lm_concept_side.json")))
        self.hull = VH.load(concept_dir, G.mask_figure, lmf, lms)
        fm = G.mask_figure(np.asarray(Image.open(os.path.join(concept_dir, "concept_front.png")).convert("RGB")))
        hf = lmf["H"]
        self.z_hem = pct_z(hf["hoodie_hem_centre"])
        self.z_cuff = pct_z((hf["sleeve_cuff_L"] + hf["sleeve_cuff_R"]) / 2)
        self.z_them = pct_z(hf["trouser_hem"])
        zs = np.linspace(self.z_hem, self.z_cuff, 40)
        tw = VH.torso_halfwidth(fm, lmf, zs)
        self.x_sleeve = float(np.nanmax(tw)) + 0.006
        # sleeve tubes (v14): round cross-section whose width comes from the front outline, from the
        # crease against the torso to the outer edge, so the side view gets a sleeve as deep as it is
        # wide instead of a block as deep as the torso
        self.arm_z = np.linspace(self.z_cuff - 0.02, 0.80, 60)
        xo = VH.outer_extent(fm, lmf, self.arm_z)
        xin = np.interp(self.arm_z, [0.60, 0.68, 0.76], [0.214, 0.205, 0.190])
        self.arm_xc = 0.5 * (xo + xin)
        self.arm_w = 0.5 * (xo - xin) + 0.004
        log("hull ready; hem", round(self.z_hem, 4), "cuff", round(self.z_cuff, 4), "trouser hem",
            round(self.z_them, 4), "sleeve cut |x| >", round(self.x_sleeve, 4))

    # garments -------------------------------------------------------------------------------------
    def _near(self, fn, p, pad=0.02):
        """Evaluate fn only where the hull is near or inside (elsewhere the hull value is a safe
        stand-in: the garment is outside the hull there anyway)."""
        e = self.hull(p)
        out = e.astype(np.float32).copy()
        near = e < pad
        if near.any():
            out[near] = fn(p[near], e[near])
        return out

    def hoodie(self, p):
        return self._near(self._hoodie, p)

    # surface details on the fitted hoodie (the outline cut removes the sculpt's own) ---------------
    def _front_surface(self):
        """y of the fitted hoodie's front surface on a grid over the chest and belly."""
        if hasattr(self, "_yf"):
            return
        from scipy.interpolate import RegularGridInterpolator
        xs = np.arange(-0.14, 0.1401, 0.005); zs = np.arange(0.44, 0.90, 0.005); ys = np.arange(-0.24, 0.0, 0.001)
        X, Z, Y = np.meshgrid(xs, zs, ys, indexing="ij")
        self._relief_on = False
        d = self.hoodie(np.stack([X, Y, Z], -1))
        self._relief_on = True
        inside = d < 0
        first = np.where(inside.any(-1), np.argmax(inside, -1), len(ys) - 1)
        yf = ys[first]
        self._yf = RegularGridInterpolator((xs, zs), yf, bounds_error=False, fill_value=None)

    def relief(self, p, d):
        if not getattr(self, "_relief_on", True):
            return d
        self._front_surface()
        x, y, z = p[..., 0], p[..., 1], p[..., 2]
        box = (np.abs(x) < 0.14) & (z > 0.44) & (z < 0.90) & (y < 0.0)
        if not box.any():
            return d
        q = p[box]
        yr = q[..., 1] - self._yf(np.stack([q[..., 0], q[..., 2]], -1))      # negative = in front of the surface
        qx, qz = np.abs(q[..., 0]), q[..., 2]

        def seg(ax, az, bx, bz):
            dx, dz = bx - ax, bz - az
            t = np.clip(((qx - ax) * dx + (qz - az) * dz) / (dx * dx + dz * dz), 0, 1)
            return np.hypot(qx - ax - t * dx, qz - az - t * dz)
        out = d[box]
        # kangaroo pocket: a panel raised 1.2 mm with seam grooves round its top and slanted openings
        top, bot, wt, wb = 0.600, 0.482, 0.085, 0.125
        e = np.minimum(np.minimum(seg(0, top, wt, top), seg(wt, top, wb, bot)), seg(0, bot, wb, bot))
        frac = np.clip((top - qz) / (top - bot), 0, 1)
        inside = (qz < top) & (qz > bot) & (qx < wt + (wb - wt) * frac)
        out = out - 0.0012 * (inside & (np.abs(yr) < 0.006))
        groove = np.hypot(np.minimum(seg(0, top, wt, top), seg(wt, top, wb, bot)), yr) - 0.0020
        out = smax(out, -groove, 0.0012)
        # rib band at the hem: a groove along its top edge and fine vertical ribs
        band = (qz < 0.478) & (qz > 0.448)
        out = smax(out, -(np.hypot(qz - 0.478, yr) - 0.0016), 0.001)
        out = out + 0.0005 * band * np.sin(q[..., 0] * 2 * np.pi / 0.006) * (np.abs(yr) < 0.004)
        # drawstrings: cords lying on the chest from the hood opening, with tipped ends
        cord = np.hypot(seg(0.038, 0.862, 0.040, 0.735), yr + 0.0040) - 0.0045
        tip = np.hypot(seg(0.040, 0.735, 0.040, 0.712), yr + 0.0045) - 0.0060
        out = smin(out, np.minimum(cord, tip), 0.002)
        d = d.copy(); d[box] = out
        return d

    def _hoodie(self, p, e):
        z = p[..., 2]
        # margin: wide everywhere (the outline decides), small only at the front of the neck where the
        # sheet shows the skin in the hood's V
        front_neck = sstep(0.80, 0.86, z) * (1 - sstep(0.05, 0.08, np.abs(p[..., 0]))) * (p[..., 1] < 0.0)
        m = 0.045 + (0.007 - 0.045) * front_neck
        # near the cuff the sleeve follows its own tube, so the hoodie does not fill the forearm outline
        # on the arms the sleeve follows its own tube (sculpt grown 14 mm), so it is a round sleeve
        # and not a block as deep as the torso, which is what the side outline alone gives there
        d = B.hoodie(p) - m
        d = smax(d, e, 0.012)
        arm = np.abs(p[..., 0]) > self.x_sleeve - 0.01
        if arm.any():
            q = p[arm]; zq = q[..., 2]
            xc = np.interp(zq, self.arm_z, self.arm_xc); w = np.interp(zq, self.arm_z, self.arm_w)
            w = 0.040 + (w - 0.040) * sstep(self.z_cuff, self.z_cuff + 0.035, zq)      # bunches into the cuff
            # depth limit only: across x the outline decides (x is scaled down so the tube never cuts
            # it or splits the sleeve from the torso); the sheet's side view shows sleeves about 1.35x
            # deeper than the front view's width
            tube = np.hypot(0.5 * (np.abs(q[..., 0]) - xc), (q[..., 1] - 0.004) / 1.35) - w
            wt = sstep(self.x_sleeve - 0.01, self.x_sleeve + 0.01, np.abs(q[..., 0])) * (1 - sstep(0.74, 0.80, zq))
            d[arm] = smax(d[arm], tube - (1 - wt) * 0.2, 0.010)       # where wt is 0 the tube is switched off
        d = smax(d, self.z_hem + 0.013 * sstep(0.0, 0.12, p[..., 1]) - z, 0.002)   # hem, 13 mm higher at the back (side view)
        sleeve = np.abs(p[..., 0]) - self.x_sleeve
        d = smax(d, np.minimum(self.z_cuff + 0.016 - z, sleeve), 0.002)     # loose sleeve ends above the cuff
        arm = np.abs(p[..., 0]) > self.x_sleeve - 0.01
        if arm.any():                                                        # ribbed cuff hugging the forearm
            q = p[arm]
            fa = self._hands(q, self.hull(q) - 0.03)
            band = smax(fa - 0.0075, -(fa - 0.0004), 0.001)
            band = smax(band, self.z_cuff - 0.012 - q[..., 2], 0.002)                 # v17: 12 mm lower (cuff -1.2 % in v16)
            band = smax(band, q[..., 2] - (self.z_cuff + 0.030), 0.002)
            band = band + 0.0006 * np.sin(q[..., 2] * 2 * np.pi / 0.0045)         # rib ridges
            fo, fov = self.hull.f.sample(self.hull.f.d, q)
            band = smax(band, fo + fov - 0.008, 0.003)       # v23: within 8 mm of the FRONT outline (the side outline cut the band front)
            d[arm] = smin(d[arm], band, 0.008)
        hi = z > 0.70                                                # v17: from 0.70 so the neck hole has no floor inside the body
        if hi.any():                                                 # hood wraps the neck, never inside it
            d[hi] = smax(d[hi], -(H.head(p[hi]) - 0.0005), 0.002)
        d = self.relief(p, d)
        # crease where the sleeve lies against the torso, front and back, armpit to cuff
        xc = np.interp(z, [0.60, 0.68, 0.76], [0.214, 0.205, 0.190])
        g = np.maximum(np.abs(np.abs(p[..., 0]) - xc) - 0.0022, -(d + 0.007))
        g = np.maximum(g, np.maximum(z - 0.765, self.z_cuff + 0.012 - z))
        return smax(d, -g, 0.002)

    def trousers(self, p):
        return self._near(self._trousers, p)

    def _trousers(self, p, e):
        z = p[..., 2]
        m_ = B.mx(p)
        ext = round_cone(m_, (0.155, 0.002, 0.118), (0.168, 0.0, 0.040), 0.068, 0.066)
        d = smin(B.trousers(p), ext, 0.02) - 0.040
        d = smax(d, e, 0.010)
        # hem flat at the sheet's trouser-hem height (lower at the heel); where the sneaker rises
        # into the leg the trousers are cut around it, so the hem rests on the shoe (v13)
        hem = self.z_them - 0.12 * np.maximum(p[..., 1], 0) - z
        d = smax(d, hem, 0.002)
        near = (z < 0.16)
        if near.any():
            sh = np.minimum(SN.upper(p[near]), SN.sole(p[near]))
            d[near] = smax(d[near], -(sh - 0.0008), 0.002)
        d = smax(d, z - (self.z_hem + 0.025), 0.004)                              # top hidden under the hoodie
        d = d + 0.004 * sstep(self.z_hem - 0.010, self.z_hem + 0.004, z)          # tucked inside the hoodie hem
        return d

    def shoe_upper(self, p):
        return self._near(self._shoe_upper, p)

    def _shoe_upper(self, p, e):
        # modelled sneaker (sneaker.py), not cut by the outline: the outline cut made flat walls
        return SN.shoe(p)

    def sole(self, p):
        return self._near(self._sole, p)

    def _sole(self, p, e):
        return SN.sole(p)

    def hands(self, p):
        return self._near(self._hands, p)

    def _hands(self, p, e):
        d = B.hands(p) - 0.020                                    # v16: chunkier, the outline still caps them
        d = smax(d, e, 0.003)
        return smax(d, p[..., 2] - (self.z_cuff + 0.03), 0.004)

    def body(self, p):
        if not hasattr(self, "_parts"):
            def torso(q):
                return np.where(q[..., 2] < 0.845, self.hoodie(q) + 0.009, 1.0)   # (v20 tried 13 mm near the neck: the head came loose)

            def ankles(q):
                m = q.copy(); m[..., 0] = np.abs(m[..., 0])
                return round_cone(m, (0.165, 0.010, 0.135), tuple(SN.to_world((0.0, 0.056, 0.042))), 0.023, 0.021)   # into the sneaker opening

            def legs(q):
                d = self.trousers(q)
                return d + 0.008
            self._parts = [
                eval_boxed(H.head, (-0.17, -0.21, 0.76), (0.17, 0.18, 1.245)),
                eval_boxed(torso, (-0.42, -0.26, 0.40), (0.42, 0.26, 0.86)),
                eval_boxed(self.hands, (-0.38, -0.12, 0.33), (0.38, 0.12, 0.66)),
                eval_boxed(legs, (-0.33, -0.23, 0.04), (0.33, 0.23, 0.50)),
                eval_boxed(lambda q: np.minimum(self.shoe_upper(q), self.sole(q)) + 0.010, (-0.35, -0.26, -0.005), (0.35, 0.26, 0.16)),
                eval_boxed(ankles, (-0.23, -0.06, 0.0), (0.23, 0.06, 0.18)),
            ]
            self._k = [None, 0.02, 0.01, 0.02, 0.01, 0.01]
        d = self._parts[0](p)
        for f, k in zip(self._parts[1:], self._k[1:]):
            d = smin(d, f(p), k)
        return d

    # hair -----------------------------------------------------------------------------------------
    def hair_core(self, p):
        d = H.hair_base(p)
        e = self.hull(p)
        phi = np.degrees(np.abs(np.arctan2(p[..., 0], -p[..., 1])))
        hz = np.where(phi < 125, np.maximum(H.hairline_z(p), 1.088), H.hairline_z(p))   # never over the ears
        hz = hz - 0.008 * sstep(150, 170, phi)                                            # v20: nape hairline 8 mm lower (5.6 mm gap in v19)
        fill = smax(e + 0.016, hz - p[..., 2], 0.004)                                   # grow to the outline above the hairline
        fill = smax(fill, -(H.head(p) - 0.0003), 0.001)
        d = smin(d, fill, 0.006)
        t = sstep(45, 60, phi) * (1 - sstep(95, 110, phi))                                # v20: temples clear down to the brow,
        zc = 1.078 + 0.017 * sstep(45, 55, phi) * (1 - sstep(80, 92, phi))               # v23: 1.095 behind the brow tail
        d = smax(d, (zc - p[..., 2]) - (1 - t) * 0.2, 0.004)                              # as in the sheet's side view
        return smax(d, e + 0.010, 0.004)


def build(out, concept_dir, hair_cache=None, cell=0.0017):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    F = Fields(concept_dir)
    info = {"x_sleeve": F.x_sleeve, "z_hem": F.z_hem, "z_cuff": F.z_cuff, "z_them": F.z_them}

    body = sdf_mesh("SM_Char_Founder1_Body", F.body, (-0.37, -0.26, -0.005), (0.37, 0.24, 1.245), cell, smooth=2)
    info["body_islands"] = keep_largest(body, 1)
    hfun = eval_boxed(F.hoodie, (-0.42, -0.26, 0.40), (0.42, 0.26, 1.0))

    def hoodie_shell(p):
        # v20: the body is cut out of the hoodie, so the hoodie is a fabric layer whose inside lies on
        # the body (open at the neck, hem and cuffs) and no part of it sits inside the body
        return np.maximum(hfun(p), -(F.body(p) - 0.0005))
    hoodie = sdf_mesh("SM_Char_Founder1_Hoodie", hoodie_shell,
                      (-0.42, -0.26, 0.40), (0.42, 0.26, 1.0), 0.0022, smooth=2)
    info["hoodie_islands"] = keep_largest(hoodie, 1)
    trousers = sdf_mesh("SM_Char_Founder1_Trousers", eval_boxed(F.trousers, (-0.33, -0.23, 0.03), (0.33, 0.23, 0.50)),
                        (-0.33, -0.23, 0.03), (0.33, 0.23, 0.50), 0.0022, smooth=2)
    info["trousers_islands"] = keep_largest(trousers, 1)
    shoes = sdf_mesh("SM_Char_Founder1_Shoes", F.shoe_upper, (-0.35, -0.27, 0.0), (0.35, 0.26, 0.16), 0.0018, smooth=1)
    info["shoes_islands"] = keep_largest(shoes, 2)
    soles = sdf_mesh("SM_Char_Founder1_Soles", F.sole, (-0.35, -0.27, -0.004), (0.35, 0.26, 0.04), 0.0018, smooth=1)
    info["soles_islands"] = keep_largest(soles, 2)

    if os.environ.get("QUICK"):
        BA.materials(body, hoodie, trousers, shoes, soles, body, [], []); body.data.materials.clear(); BA.assign(body, bpy.data.materials["MAT_Skin"])
        bpy.ops.wm.save_as_mainfile(filepath=out); log("saved quick", out); return info
    lids = []
    for eye, side in ((H.EYE_L, "L"), (H.EYE_R, "R")):
        lo, hi = eye - 0.036, eye + 0.036
        up = sdf_mesh(f"LidUp_{side}", lambda p, e=eye: H.lid_shell(p, e, True), lo, hi, 0.0006)
        lash = sdf_mesh(f"Lash_{side}", lambda p, e=eye: H.lash(p, e), lo, hi, 0.0005)
        low = sdf_mesh(f"LidLow_{side}", lambda p, e=eye: H.lid_shell(p, e, False), lo, hi, 0.0006)
        lids.append((up, lash, low))
    brows = [sdf_mesh(f"Brow_{'L' if s > 0 else 'R'}", lambda p, s=s: H.brow(p, s),
                      (-0.11 if s < 0 else 0.0, -0.14, 1.04), (0.0 if s < 0 else 0.11, -0.05, 1.11), 0.0007) for s in (1, -1)]
    info["brow_islands"] = [keep_largest(b, 1) for b in brows]          # drops slivers at the eye-socket rim

    base = sdf_mesh("HairBase", F.hair_core, (-0.17, -0.22, 0.94), (0.17, 0.20, 1.26), 0.0018, smooth=2)
    import hair_sdf as HS
    bv = np.array([v.co[:] for v in base.data.vertices]); bn = np.array([v.normal[:] for v in base.data.vertices])
    if hair_cache and os.path.exists(hair_cache):
        z = np.load(hair_cache); hv, hf = z["v"], z["f"]
    else:
        hv, hf, _ = HS.build(bv, bn, base_fn=F.hair_core, trim_fn=lambda q: F.hull(q) - 0.001)
        if hair_cache:
            np.savez(hair_cache, v=hv, f=hf)
    bpy.data.objects.remove(base)
    hair = mesh_object("SM_Char_Founder1_Hair", hv, hf)
    info["hair_islands"] = keep_largest(hair, 1)
    log("hair", len(hair.data.polygons))

    BA.materials(body, hoodie, trousers, shoes, soles, hair, lids, brows)
    BA.eyes()
    BA.join([lids[0][0], lids[0][1]], "SM_Char_Founder1_EyelidUpper_L")
    BA.join([lids[1][0], lids[1][1]], "SM_Char_Founder1_EyelidUpper_R")
    BA.join([lids[0][2], lids[1][2]], "SM_Char_Founder1_EyelidsLower")
    BA.join(brows, "SM_Char_Founder1_Brows")
    info["faces"] = {o.name: len(o.data.polygons) for o in bpy.data.objects if o.type == "MESH"}
    bpy.ops.wm.save_as_mainfile(filepath=out)
    json.dump(info, open(out.replace(".blend", "_build.json"), "w"), indent=1, default=str)
    log("saved", out)
    return info


if __name__ == "__main__":
    args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else sys.argv[1:]
    opt = {}
    for k in ("--hair-cache", "--cell"):
        if k in args:
            i = args.index(k); opt[k] = args[i + 1]; del args[i:i + 2]
    print(json.dumps(build(args[0], args[1], opt.get("--hair-cache"), float(opt.get("--cell", 0.0017))), indent=1, default=str))
