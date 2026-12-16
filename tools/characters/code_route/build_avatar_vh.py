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
_head0 = H.head


def _head_v03(p):
    from sdf import ellipsoid
    m = H.mirror_x(p)
    d = _head0(p)
    d = smin(d, ellipsoid(p, (0, -0.030, 0.952), (0.097, 0.075, 0.035)), 0.02)          # fuller jaw
    d = smin(d, ellipsoid(m, (0.104, 0.030, 1.036), (0.012, 0.020, 0.028)), 0.008)       # ear root
    return d


H.head = _head_v03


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

    def _hoodie(self, p, e):
        z = p[..., 2]
        m = 0.030 + (0.007 - 0.030) * sstep(0.80, 0.86, z)          # small margin round the neck
        d = smin(B.hoodie(p), B.drawstrings(p), 0.002) - m
        d = smax(d, e, 0.012)
        d = smax(d, self.z_hem - z, 0.002)                          # hem
        sleeve = np.abs(p[..., 0]) - self.x_sleeve
        d = smax(d, np.minimum(self.z_cuff + 0.016 - z, sleeve), 0.002)     # loose sleeve ends above the cuff
        arm = np.abs(p[..., 0]) > self.x_sleeve - 0.01
        if arm.any():                                                        # ribbed cuff hugging the forearm
            q = p[arm]
            fa = self._hands(q, self.hull(q) - 0.03)
            band = smax(fa - 0.0075, -(fa - 0.0004), 0.001)
            band = smax(band, self.z_cuff - q[..., 2], 0.002)
            band = smax(band, q[..., 2] - (self.z_cuff + 0.030), 0.002)
            band = band + 0.0006 * np.sin(q[..., 2] * 2 * np.pi / 0.0045)         # rib ridges
            d[arm] = smin(d[arm], band, 0.008)
        hi = z > 0.78
        if hi.any():                                                 # hood wraps the neck, never inside it
            d[hi] = smax(d[hi], -(H.head(p[hi]) - 0.0005), 0.002)
        return d

    def trousers(self, p):
        return self._near(self._trousers, p)

    def _trousers(self, p, e):
        z = p[..., 2]
        m_ = B.mx(p)
        ext = round_cone(m_, (0.155, 0.002, 0.118), (0.168, 0.0, 0.040), 0.068, 0.066)
        d = smin(B.trousers(p), ext, 0.02) - 0.022
        d = smax(d, e, 0.010)
        hem = self.z_them - 0.25 * np.maximum(p[..., 1], 0) - z                   # hem, lower at the heel
        q = p.copy(); q[..., 2] = 0.05
        fp = B.shoe_upper(q) - 0.014                                               # shoe footprint
        shoe = self._shoe_upper(p, self.hull(p))
        rest = np.maximum(-(shoe - 0.0004), self.z_them - 0.016 - z)               # rests on the shoe, at most 16 mm lower
        w = sstep(0.004, -0.004, fp)
        d = smax(d, w * rest + (1 - w) * hem, 0.002)
        d = smax(d, z - (self.z_hem + 0.025), 0.004)                              # top hidden under the hoodie
        d = d + 0.004 * sstep(self.z_hem - 0.010, self.z_hem + 0.004, z)          # tucked inside the hoodie hem
        return d

    def shoe_upper(self, p):
        return self._near(self._shoe_upper, p)

    def _shoe_upper(self, p, e):
        d = smin(B.shoe_upper(p), B.laces(p), 0.002) - 0.014
        d = smax(d, e, 0.004)
        return smax(d, 0.020 - p[..., 2], 0.002)

    def sole(self, p):
        return self._near(self._sole, p)

    def _sole(self, p, e):
        d = B.shoe_sole(p) - 0.012
        d = smax(d, e, 0.003)
        d = smax(d, -p[..., 2], 0.001)
        return smax(d, p[..., 2] - 0.030, 0.002)

    def hands(self, p):
        return self._near(self._hands, p)

    def _hands(self, p, e):
        d = B.hands(p) - 0.008
        d = smax(d, e, 0.003)
        return smax(d, p[..., 2] - (self.z_cuff + 0.03), 0.004)

    def body(self, p):
        if not hasattr(self, "_parts"):
            def torso(q):
                return np.where(q[..., 2] < 0.845, self.hoodie(q) + 0.009, 1.0)

            def ankles(q):
                m = q.copy(); m[..., 0] = np.abs(m[..., 0])
                return round_cone(m, (0.150, 0.004, 0.130), (0.172, -0.010, 0.045), 0.032, 0.030)

            def legs(q):
                d = self.trousers(q)
                return d + 0.008
            self._parts = [
                eval_boxed(H.head, (-0.17, -0.21, 0.76), (0.17, 0.18, 1.245)),
                eval_boxed(torso, (-0.42, -0.26, 0.40), (0.42, 0.26, 0.86)),
                eval_boxed(self.hands, (-0.38, -0.12, 0.33), (0.38, 0.12, 0.66)),
                eval_boxed(legs, (-0.33, -0.23, 0.04), (0.33, 0.23, 0.50)),
                eval_boxed(lambda q: np.minimum(self.shoe_upper(q), self.sole(q)) + 0.007, (-0.35, -0.26, -0.005), (0.35, 0.26, 0.16)),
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
        fill = smax(e + 0.016, H.hairline_z(p) - p[..., 2], 0.004)        # grow to the outline above the hairline
        fill = smax(fill, -(H.head(p) - 0.0003), 0.001)
        d = smin(d, fill, 0.006)
        return smax(d, e + 0.010, 0.004)


def build(out, concept_dir, hair_cache=None, cell=0.0017):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    F = Fields(concept_dir)
    info = {"x_sleeve": F.x_sleeve, "z_hem": F.z_hem, "z_cuff": F.z_cuff, "z_them": F.z_them}

    body = sdf_mesh("SM_Char_Founder1_Body", F.body, (-0.37, -0.26, -0.005), (0.37, 0.24, 1.245), cell, smooth=2)
    info["body_islands"] = keep_largest(body, 1)
    hoodie = sdf_mesh("SM_Char_Founder1_Hoodie", eval_boxed(F.hoodie, (-0.42, -0.26, 0.40), (0.42, 0.26, 1.0)),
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
                      (-0.11 if s < 0 else 0.0, -0.14, 1.05), (0.0 if s < 0 else 0.11, -0.05, 1.12), 0.0007) for s in (1, -1)]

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
