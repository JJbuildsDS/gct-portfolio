"""Founder 1 avatar for the overlay gates: one watertight body, clothing shells fitted to the concept
outlines, hair on a scalp cap, eyes in sockets with lids, palette materials.

Body (one SDF, one mesh): head with neck, ears and face features, torso and upper arms (the hoodie
shrunk inward), forearms and hands, legs (the trousers shrunk inward), feet (the shoes shrunk inward)
and ankle links. Because the body is the clothes shrunk inward, nothing pokes through, and because it
is one field it meshes as one closed surface.

Clothing: the sculpted hoodie, trousers and shoes keep their folds, pocket, rolls, rib and laces in a
thin band under a rounded hull read from the concept's front and side outlines (silhouette.py).

usage: blender-python build_avatar.py <out.blend> <concept_dir> [--hair-cache file.npz] [--cell 0.0017]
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
import silhouette as SIL  # noqa: E402
from sdf import smin, smax, round_cone, capsule, ellipsoid  # noqa: E402
from blend_util import mesh_object, principled, assign, hexcol  # noqa: E402
from sdf import mesh_from_sdf  # noqa: E402

T0 = time.time()


def log(*a):
    print(f"[{time.time() - T0:6.1f}s]", *a, flush=True)


def pct_z(pct):
    return SIL.H_M * (1 - pct / 100.0)


# ------------------------------------------------------------------ hulls from the concept outlines

def make_hulls(concept_dir):
    sys.path.insert(0, concept_dir)
    import gatelib as G
    lmf = json.load(open(os.path.join(concept_dir, "lm_concept_front.json")))
    lms = json.load(open(os.path.join(concept_dir, "lm_concept_side.json")))
    o = SIL.Outline(os.path.join(concept_dir, "concept_front.png"), os.path.join(concept_dir, "concept_side.png"),
                    lmf, lms, G.mask_figure, side_y_of_centre=-0.014)
    hf = lmf["H"]
    z_hem, z_sh, z_cuff = pct_z(hf["hoodie_hem_centre"]), pct_z(31.6), pct_z(hf["sleeve_cuff_L"])
    z_fing, z_them = pct_z(hf["fingertips_L"]), pct_z(hf["trouser_hem"])

    def sleeve_depth(z, xc, ax, sr):
        if abs(xc) > 0.17:                       # a sleeve on its own: round, on the arm line
            return 0.008, ax * 0.95
        return None

    hood = SIL.Hull(o, z_hem - 0.012, z_sh, "dark", "dark", ((-0.40, -0.25), (0.40, 0.25)), depth_fn=sleeve_depth)
    hands = SIL.Hull(o, z_fing, z_cuff - 0.004, "skin", "skin", ((-0.40, -0.15), (0.40, 0.15)),
                     pick=lambda z, fr: [r for r in fr if abs((r[0] + r[1]) / 2) > 0.17])
    trou = SIL.Hull(o, z_them, z_hem + 0.004, "beige", "beige", ((-0.32, -0.22), (0.32, 0.22)),
                    pick=lambda z, fr: [r for r in fr if abs((r[0] + r[1]) / 2) < 0.26])
    shoes = SIL.Hull(o, 0.0, z_them + 0.012, "figure", "figure", ((-0.34, -0.25), (0.34, 0.25)), ramp=0.006,
                     pick=lambda z, fr: [r for r in fr if r[1] - r[0] > 0.03])
    hair = SIL.Hull(o, pct_z(8.7), SIL.H_M, "figure", "figure", ((-0.20, -0.24), (0.20, 0.22)), ramp=0.01)
    log("hulls ready")
    return dict(hood=hood, hands=hands, trou=trou, shoes=shoes, hair=hair, outline=o)


# ------------------------------------------------------------------ fields

class Fields:
    def __init__(self, hulls):
        self.h = hulls

    def hoodie(self, p):
        d = smin(B.hoodie(p), B.drawstrings(p), 0.002)
        return SIL.fit(d, self.h["hood"], p, band=0.007)

    def trousers(self, p):
        return SIL.fit(B.trousers(p), self.h["trou"], p, band=0.006)

    def shoe_upper(self, p):
        d = smin(B.shoe_upper(p), B.laces(p), 0.002)
        return SIL.fit(d, self.h["shoes"], p, band=0.006)

    def sole(self, p):
        return SIL.fit(B.shoe_sole(p), self.h["shoes"], p, band=0.004)

    def hands(self, p):
        return SIL.fit(B.hands(p), self.h["hands"], p, band=0.006)

    def body(self, p):
        if not hasattr(self, "_parts"):
            def torso(q):
                return np.where(q[..., 2] < 0.845, self.hoodie(q) + 0.009, 1.0)

            def ankles(q):
                m = q.copy(); m[..., 0] = np.abs(m[..., 0])
                return round_cone(m, (0.150, 0.004, 0.130), (0.172, -0.010, 0.045), 0.032, 0.030)
            self._parts = [
                eval_boxed(H.head, (-0.17, -0.21, 0.76), (0.17, 0.18, 1.245)),
                eval_boxed(torso, (-0.42, -0.26, 0.40), (0.42, 0.26, 0.86)),
                eval_boxed(self.hands, (-0.38, -0.12, 0.33), (0.38, 0.12, 0.66)),
                eval_boxed(lambda q: self.trousers(q) + 0.008, (-0.33, -0.23, 0.04), (0.33, 0.23, 0.50)),
                eval_boxed(lambda q: np.minimum(self.shoe_upper(q), self.sole(q)) + 0.007, (-0.35, -0.26, -0.005), (0.35, 0.26, 0.16)),
                eval_boxed(ankles, (-0.23, -0.06, 0.0), (0.23, 0.06, 0.18)),
            ]
            self._k = [None, 0.02, 0.01, 0.02, 0.01, 0.01]
        d = self._parts[0](p)
        for f, k in zip(self._parts[1:], self._k[1:]):
            d = smin(d, f(p), k)
        return d


def eval_boxed(fn, box_lo, box_hi):
    """Wrap fn so it only runs on points inside its box (others get +1)."""
    lo, hi = np.asarray(box_lo), np.asarray(box_hi)

    def f(p):
        inside = np.all((p >= lo) & (p <= hi), axis=-1)
        out = np.ones(p.shape[:-1], np.float32)
        if inside.any():
            out[inside] = fn(p[inside])
        return out
    return f


def sdf_mesh(name, fn, lo, hi, cell, smooth=1):
    t = time.time()
    v, f = mesh_from_sdf(fn, lo, hi, cell)
    ob = mesh_object(name, v, f)
    if smooth:
        mod = ob.modifiers.new("smooth", "SMOOTH"); mod.iterations = smooth; mod.factor = 0.5
        bpy.context.view_layer.objects.active = ob
        bpy.ops.object.modifier_apply(modifier=mod.name)
    log(name, len(ob.data.polygons), "faces", round(time.time() - t, 1), "s")
    return ob


def keep_largest(ob, n=1):
    """Delete loose islands smaller than the n largest (specks from marching cubes)."""
    import bmesh
    bm = bmesh.new(); bm.from_mesh(ob.data)
    bm.verts.ensure_lookup_table()
    seen, islands = set(), []
    for v in bm.verts:
        if v.index in seen:
            continue
        stack, isl = [v], []
        seen.add(v.index)
        while stack:
            a = stack.pop(); isl.append(a)
            for e in a.link_edges:
                b = e.other_vert(a)
                if b.index not in seen:
                    seen.add(b.index); stack.append(b)
        islands.append(isl)
    islands.sort(key=len, reverse=True)
    drop = [v for isl in islands[n:] for v in isl]
    bmesh.ops.delete(bm, geom=drop, context="VERTS")
    bm.to_mesh(ob.data); bm.free()
    return len(islands), [len(i) for i in islands[:n + 3]]


# ------------------------------------------------------------------ build

def build(out, concept_dir, hair_cache=None, cell=0.0017):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    hulls = make_hulls(concept_dir)
    F = Fields(hulls)
    info = {}

    body = sdf_mesh("SM_Char_Founder1_Body", F.body, (-0.37, -0.26, -0.005), (0.37, 0.24, 1.245), cell, smooth=2)
    info["body_islands"] = keep_largest(body, 1)
    hoodie = sdf_mesh("SM_Char_Founder1_Hoodie", eval_boxed(F.hoodie, (-0.42, -0.26, 0.40), (0.42, 0.26, 1.0)),
                      (-0.42, -0.26, 0.40), (0.42, 0.26, 1.0), 0.0025, smooth=2)
    info["hoodie_islands"] = keep_largest(hoodie, 1)
    trousers = sdf_mesh("SM_Char_Founder1_Trousers", eval_boxed(F.trousers, (-0.33, -0.23, 0.04), (0.33, 0.23, 0.50)),
                        (-0.33, -0.23, 0.04), (0.33, 0.23, 0.50), 0.0025, smooth=2)
    info["trousers_islands"] = keep_largest(trousers, 1)
    shoes = sdf_mesh("SM_Char_Founder1_Shoes", F.shoe_upper, (-0.35, -0.26, 0.0), (0.35, 0.26, 0.16), 0.0018, smooth=1)
    info["shoes_islands"] = keep_largest(shoes, 2)
    soles = sdf_mesh("SM_Char_Founder1_Soles", F.sole, (-0.35, -0.26, -0.004), (0.35, 0.26, 0.05), 0.0018, smooth=1)
    info["soles_islands"] = keep_largest(soles, 2)

    # face pieces
    lids = []
    for eye, side in ((H.EYE_L, "L"), (H.EYE_R, "R")):
        lo, hi = eye - 0.036, eye + 0.036
        up = sdf_mesh(f"LidUp_{side}", lambda p, e=eye: H.lid_shell(p, e, True), lo, hi, 0.0006)
        lash = sdf_mesh(f"Lash_{side}", lambda p, e=eye: H.lash(p, e), lo, hi, 0.0005)
        low = sdf_mesh(f"LidLow_{side}", lambda p, e=eye: H.lid_shell(p, e, False), lo, hi, 0.0006)
        lids.append((up, lash, low))
    brows = [sdf_mesh(f"Brow_{'L' if s > 0 else 'R'}", lambda p, s=s: H.brow(p, s),
                      (-0.11 if s < 0 else 0.0, -0.14, 1.05), (0.0 if s < 0 else 0.11, -0.05, 1.12), 0.0007) for s in (1, -1)]

    # hair: scalp cap fitted under the hull, curls on it, trimmed to the hull
    hh = hulls["hair"]

    def hair_core(p):
        d = H.hair_base(p)
        e, inside = hh(p)
        w = hh.weight(p[..., 2]) * inside
        return np.where(w > 0.5, smax(smin(d, e + 0.016, 0.006), e + 0.011, 0.004), d)
    base = sdf_mesh("HairBase", hair_core, (-0.17, -0.22, 0.94), (0.17, 0.20, 1.26), 0.0018, smooth=2)
    import hair_sdf as HS
    bv = np.array([v.co[:] for v in base.data.vertices]); bn = np.array([v.normal[:] for v in base.data.vertices])
    if hair_cache and os.path.exists(hair_cache):
        z = np.load(hair_cache); hv, hf = z["v"], z["f"]
    else:
        hv, hf, _ = HS.build(bv, bn, base_fn=hair_core, trim_fn=lambda q: hh(q)[0] - 0.001)
        if hair_cache:
            np.savez(hair_cache, v=hv, f=hf)
    bpy.data.objects.remove(base)
    hair = mesh_object("SM_Char_Founder1_Hair", hv, hf)
    info["hair_islands"] = keep_largest(hair, 1)
    log("hair", len(hair.data.polygons))

    materials(body, hoodie, trousers, shoes, soles, hair, lids, brows)
    eyes()
    # join face pieces into named objects
    join([l[0] for l in lids[:1]] + [lids[0][1]], "SM_Char_Founder1_EyelidUpper_L")
    join([lids[1][0], lids[1][1]], "SM_Char_Founder1_EyelidUpper_R")
    join([lids[0][2], lids[1][2]], "SM_Char_Founder1_EyelidsLower")
    join(brows, "SM_Char_Founder1_Brows")
    info["faces"] = {o.name: len(o.data.polygons) for o in bpy.data.objects if o.type == "MESH"}
    bpy.ops.wm.save_as_mainfile(filepath=out)
    json.dump(info, open(out.replace(".blend", "_build.json"), "w"), indent=1, default=str)
    log("saved", out)
    return info


def join(objs, name):
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    if len(objs) > 1:
        bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active
    o.name = o.data.name = name
    return o


# ------------------------------------------------------------------ materials (palette.json values, calibrated in calibrate.py)

PALETTE = {   # base colours (sRGB hex); calibrate.py rewrites these to hit the concept under AgX
    "skin": "#e8a07a", "hoodie": "#2a2323", "chinos": "#b89678", "sneaker": "#f6ece2", "sole": "#efe2d6",
    "hair": "#2a1c1a", "brows": "#3c2b26", "lash": "#140d0b", "iris": "#79402a",
}


def load_palette():
    p = os.path.join(HERE, "avatar_palette.json")
    if os.path.exists(p):
        PALETTE.update(json.load(open(p)))


def materials(body, hoodie, trousers, shoes, soles, hair, lids, brows):
    load_palette()
    import head_tex as HT
    tex = HT.paint("/tmp/avatar_skin.png", base_rgb=PALETTE["skin"])
    img = bpy.data.images.load(tex)
    skin = principled("MAT_Skin", "#ffffff", 0.5, sss=0.12, sss_radius=(0.6, 0.25, 0.12), image=img)
    for n in skin.node_tree.nodes:
        if n.type == "TEX_IMAGE":
            n.extension = "EXTEND"
    uvl = body.data.uv_layers.new(name="UV")
    co = np.array([v.co[:] for v in body.data.vertices])
    U, V = HT.uv_of(co)
    V = np.clip(V, 0.0, 1.0)
    uv = np.stack([U, V], 1)
    li = np.array([l.vertex_index for l in body.data.loops])
    uvl.data.foreach_set("uv", uv[li].ravel())
    assign(body, skin)
    hm_ = principled("MAT_Fabric_Hoodie", PALETTE["hoodie"], 0.9, sheen=0.08)
    hm_.node_tree.nodes["Principled BSDF"].inputs["Specular IOR Level"].default_value = 0.25
    assign(hoodie, hm_)
    assign(trousers, principled("MAT_Fabric_Chinos", PALETTE["chinos"], 0.85, sheen=0.1))
    assign(shoes, principled("MAT_Leather_Sneaker", PALETTE["sneaker"], 0.55))
    assign(soles, principled("MAT_Rubber_Sole", PALETTE["sole"], 0.7))
    hm = principled("MAT_Hair", PALETTE["hair"], 0.38, coat=0.15)
    assign(hair, hm)
    lid_m = principled("MAT_Skin_Lids", PALETTE["skin"], 0.5, sss=0.12, sss_radius=(0.6, 0.25, 0.12))
    lash_m = principled("MAT_Lash", PALETTE["lash"], 0.6)
    for up, lash, low in lids:
        assign(up, lid_m); assign(low, lid_m); assign(lash, lash_m)
    bm = principled("MAT_Brows", PALETTE["brows"], 0.85)
    for b in brows:
        assign(b, bm)


def eye_texture(iris, N=512):
    """Painted eyeball: off-white sclera, iris (sRGB 0-1) darker toward the rim, dark limbal ring,
    small pupil."""
    yy, xx = np.mgrid[0:N, 0:N]
    cx = (xx - N / 2 + 0.5) / (N / 2); cy = (N / 2 - yy - 0.5) / (N / 2)
    r = np.hypot(cx, cy)
    img = np.ones((N, N, 3)) * np.array([0.96, 0.95, 0.93])
    iris_r, pupil_r = 0.62, 0.31
    iris = np.asarray(iris, float)
    t = np.clip((r - pupil_r) / (iris_r - pupil_r), 0, 1)
    low = np.clip(0.5 - cy / iris_r * 0.5, 0, 1)
    body = iris * (0.75 + 0.5 * low[..., None])
    body = body * (1 - 0.40 * t[..., None] ** 2.5)
    img = np.where((r < iris_r)[..., None], body, img)
    ring = np.clip(1 - np.abs(r - iris_r + 0.025) / 0.03, 0, 1)
    img = img * (1 - ring[..., None] * 0.7)
    img = np.where((r < pupil_r)[..., None], np.array([0.02, 0.015, 0.015]), img)
    return np.clip(img, 0, 1)


def eyes():
    iris = np.array([int(PALETTE["iris"][i:i + 2], 16) / 255 for i in (1, 3, 5)])
    Image.fromarray((eye_texture(iris) * 255).astype(np.uint8)).save("/tmp/avatar_iris.png")
    eye_m = principled("MAT_Eye", "#ffffff", 0.35, image=bpy.data.images.load("/tmp/avatar_iris.png"))
    eye_m["iris_srgb"] = list(iris)
    eb = eye_m.node_tree.nodes["Principled BSDF"]
    eb.inputs["Coat Weight"].default_value = 0.0          # no clear coat: it mirrored the world as a grey veil
    eb.inputs["Roughness"].default_value = 0.06            # the catchlight comes from render_views.eye_lights
    for c, side in ((H.EYE_L, "L"), (H.EYE_R, "R")):
        bpy.ops.mesh.primitive_uv_sphere_add(segments=64, ring_count=32, radius=H.EYE_R_BALL, location=tuple(c))
        e = bpy.context.active_object
        me = e.data
        while me.uv_layers:
            me.uv_layers.remove(me.uv_layers[0])
        uv = me.uv_layers.new(name="UV")
        for li, loop in enumerate(me.loops):
            v = me.vertices[loop.vertex_index].co
            uv.data[li].uv = (0.5 + (v.x + 0.0022 * (1 if c[0] > 0 else -1)) / (2 * H.EYE_R_BALL), 0.5 + v.z / (2 * H.EYE_R_BALL))
        for p in me.polygons:
            p.use_smooth = True
        assign(e, eye_m)
        join([e], f"SM_Char_Founder1_Eye_{side}")


if __name__ == "__main__":
    args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else sys.argv[1:]
    opt = {}
    for k in ("--hair-cache", "--cell"):
        if k in args:
            i = args.index(k); opt[k] = args[i + 1]; del args[i:i + 2]
    print(json.dumps(build(args[0], args[1], opt.get("--hair-cache"), float(opt.get("--cell", 0.0017))), indent=1, default=str))
