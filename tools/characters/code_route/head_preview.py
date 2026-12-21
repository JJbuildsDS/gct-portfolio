"""Build the code-sculpted head and render it next to the sheet (front and side)."""
import os, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
import numpy as np
from PIL import Image
import head_sdf as H
import curls as C
from blend_util import S, sdf_object, principled, assign, studio, ortho_camera, render, hexcol

out = sys.argv[-1]
t0 = time.time()
bpy.ops.wm.read_factory_settings(use_empty=True)
head = sdf_object("Head", H.head, (-0.15, -0.19, 0.84), (0.15, 0.16, 1.24), 0.0016, smooth=2)
lids = []
for eye in (H.EYE_L, H.EYE_R):
    for up in (True, False):
        fn = lambda p, e=eye, u=up: H.lid_shell(p, e, u)
        lids.append(sdf_object("Lid", fn, eye - 0.036, eye + 0.036, 0.0006, smooth=1))
    lashes = [] if "lashes" not in dir() else lashes
    lashes.append(sdf_object("Lash", lambda p, e=eye: H.lash(p, e), eye - 0.036, eye + 0.036, 0.0005, smooth=1))
brows = [sdf_object("Brow", lambda p, s=s: H.brow(p, s), (-0.11 if s < 0 else 0.0, -0.14, 1.05), (0.0 if s < 0 else 0.11, -0.05, 1.12), 0.0007, smooth=1) for s in (1, -1)]
hair = sdf_object("HairBase", H.hair_base, (-0.16, -0.20, 0.94), (0.16, 0.17, 1.27), 0.0018, smooth=2)
import hair_sdf as HS
from blend_util import mesh_object
bv = np.array([v.co[:] for v in hair.data.vertices]); bn = np.array([v.normal[:] for v in hair.data.vertices])
cache = os.environ.get("HAIR_CACHE")
if cache and os.path.exists(cache):
    z = np.load(cache); hv, hf, n_curls = z["v"], z["f"], int(z["n"])
else:
    hv, hf, n_curls = HS.build(bv, bn)
    if cache:
        np.savez(cache, v=hv, f=hf, n=n_curls)
bpy.data.objects.remove(hair)
hair = mesh_object("Hair", hv, hf)
print("curls", n_curls, len(hair.data.polygons), "faces")
print("meshed", round(time.time() - t0, 1), "s", len(head.data.polygons), "faces")

import head_tex as HT
tex_path = HT.paint("/tmp/head_skin.png")
skin_tex = principled("SkinTex", "#ffffff", 0.48, sss=0.10, sss_radius=(0.6, 0.25, 0.12), image=bpy.data.images.load(tex_path))
uvl = head.data.uv_layers.new(name="UV")
co = np.array([v.co[:] for v in head.data.vertices])
U, V = HT.uv_of(co)
for li, loop in enumerate(head.data.loops):
    uvl.data[li].uv = (U[loop.vertex_index], V[loop.vertex_index])
assign(head, skin_tex)
skin = principled("Skin", "#e29872", 0.48, sss=0.10, sss_radius=(0.6, 0.25, 0.12))
for l in lids:
    assign(l, skin)
bm = principled("Brow", "#2a1912", 0.9)
lm = principled("Lash", "#140d0b", 0.6)
for l in lashes:
    assign(l, lm)
for b in brows:
    assign(b, bm)
hm = principled("Hair", "#2a1a13", 0.42, coat=0.12)
hc = hair.data.color_attributes.new("Col", "BYTE_COLOR", "POINT")
hco = np.array([v.co[:] for v in hair.data.vertices])
fade = np.clip((H.hairline_z(hco) + 0.014 - hco[:, 2]) / 0.014, 0, 1) ** 1.5      # short hair fades into skin at the edge
fade = fade * (H.head(hco) < 0.0045)                                               # only the short hair on the skull, not the curls
col_hair = np.array([0.045, 0.022, 0.014]); col_edge = np.array([0.30, 0.16, 0.10])
cols = col_hair * (1 - fade[:, None]) + col_edge * fade[:, None]
hc.data.foreach_set("color", np.hstack([cols, np.ones((len(cols), 1))]).ravel())
nt = hm.node_tree; ca = nt.nodes.new("ShaderNodeVertexColor"); ca.layer_name = "Col"
nt.links.new(ca.outputs["Color"], nt.nodes["Principled BSDF"].inputs["Base Color"])
assign(hair, hm)

# eyes with a painted iris: smooth brown, lighter low down, big pupil, dark rim, painted catchlights
N = 512
yy, xx = np.mgrid[0:N, 0:N]
cx = (xx - N / 2 + 0.5) / (N / 2); cy = (N / 2 - yy - 0.5) / (N / 2)       # cy up
r = np.hypot(cx, cy)
img = np.ones((N, N, 3)) * np.array([0.96, 0.95, 0.93])
iris_r, pupil_r = 0.64, 0.41
t = np.clip((r - pupil_r) / (iris_r - pupil_r), 0, 1)
low = np.clip(0.5 - cy / iris_r * 0.5, 0, 1)
body = np.array([0.33, 0.15, 0.06]) * (1 - low[..., None]) + np.array([0.55, 0.28, 0.12]) * low[..., None]
body = body * (1 - 0.45 * t[..., None] ** 2.5)
img = np.where((r < iris_r)[..., None], body, img)
ring = np.clip(1 - np.abs(r - iris_r + 0.025) / 0.03, 0, 1)
img = img * (1 - ring[..., None] * 0.75)
img = np.where((r < pupil_r)[..., None], np.array([0.02, 0.015, 0.015]), img)
for (hx, hy, hr) in ((0.17, 0.20, 0.10), (-0.20, -0.20, 0.04)):
    hd = np.hypot(cx - hx, cy - hy)
    img = np.where((hd < hr)[..., None], np.array([1.0, 1.0, 1.0]), img)
Image.fromarray((np.clip(img, 0, 1) * 255).astype(np.uint8)).save("/tmp/iris.png")
iris_img = bpy.data.images.load("/tmp/iris.png")
eye_m = principled("Eye", "#ffffff", 0.32, image=iris_img)
for c in (H.EYE_L, H.EYE_R):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=64, ring_count=32, radius=H.EYE_R_BALL, location=tuple(c))
    e = bpy.context.active_object
    me = e.data
    while me.uv_layers:
        me.uv_layers.remove(me.uv_layers[0])      # the sphere's own lat-long map would win otherwise
    uv = me.uv_layers.new(name="UV")
    for li, loop in enumerate(me.loops):
        v = me.vertices[loop.vertex_index].co
        uv.data[li].uv = (0.5 + (v.x + 0.0022 * (1 if c[0] > 0 else -1)) / (2 * H.EYE_R_BALL), 0.5 + v.z / (2 * H.EYE_R_BALL))   # irises turned in a little
    for p in me.polygons:
        p.use_smooth = True
    assign(e, eye_m)

studio()
bpy.context.scene.render.film_transparent = True
zc = ((1250 - 0) * S + (1250 - 330) * S) / 2
cf = ortho_camera("front", (0, 0, zc), "front", 350 * S, (700, 660))
cs = ortho_camera("side", (0, -(645 - 650) * S, zc), "side", 350 * S, (700, 660))
render(cf, out + "-front.png", 32)
cz = ortho_camera("face", (0, 0, 1.03), "front", 0.16, (640, 640))
render(cz, out + "-face.png", 32)
render(cs, out + "-side.png", 32)
sheet_f = Image.open("/home/user/work4/sheet-face-front.png").convert("RGB")
sheet_s = Image.open("/home/user/work4/sheet-face-side.png").convert("RGB")
def on_cream(path):
    im = Image.open(path).convert("RGBA"); bg = Image.new("RGBA", im.size, (248, 238, 223, 255)); bg.alpha_composite(im); return bg.convert("RGB")
mf = on_cream(out + "-front.png"); ms = on_cream(out + "-side.png")
sheet = Image.new("RGB", (1400, 1320), "white")
sheet.paste(sheet_f, (0, 0)); sheet.paste(mf, (700, 0)); sheet.paste(sheet_s, (0, 660)); sheet.paste(ms, (700, 660))
sheet.save(out + "-cmp.jpg", quality=88)
bl = Image.new("RGB", (1400, 660)); bl.paste(Image.blend(sheet_f, mf, 0.5), (0, 0)); bl.paste(Image.blend(sheet_s, ms, 0.5), (700, 0))
bl.save(out + "-blend.jpg", quality=85)
bpy.ops.wm.save_as_mainfile(filepath=out + ".blend")
print("done", round(time.time() - t0, 1), "s")
