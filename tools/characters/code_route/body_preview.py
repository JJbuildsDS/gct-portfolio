"""Full-body preview of the code route next to the sheet: front, side, back."""
import os, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
import numpy as np
from PIL import Image
import body_sdf as B
from blend_util import S, sdf_object, principled, assign, studio, ortho_camera, render

out = sys.argv[-1]
base = os.environ.get("HEAD_BLEND")
t0 = time.time()
if base:
    bpy.ops.wm.open_mainfile(filepath=base)
    for o in list(bpy.data.objects):
        if o.type in ("CAMERA", "LIGHT"):
            bpy.data.objects.remove(o)
else:
    bpy.ops.wm.read_factory_settings(use_empty=True)
parts = {
    "Hoodie": (B.hoodie, (-0.38, -0.20, 0.44), (0.38, 0.20, 0.98), 0.0030, "#262020", 0.92, 0.12),
    "Cords": (B.drawstrings, (-0.06, -0.17, 0.70), (0.06, -0.10, 0.88), 0.0010, "#1c1818", 0.8, 0.2),
    "Trousers": (B.trousers, (-0.28, -0.16, 0.05), (0.28, 0.16, 0.48), 0.0030, "#b39478", 0.88, 0.1),
    "Shoes": (B.shoe_upper, (-0.30, -0.18, 0.0), (0.30, 0.16, 0.15), 0.0020, "#f3ebe1", 0.55, 0.0),
    "Soles": (B.shoe_sole, (-0.30, -0.18, -0.01), (0.30, 0.16, 0.04), 0.0020, "#e8ded2", 0.6, 0.0),
    "Laces": (B.laces, (-0.30, -0.12, 0.04), (0.30, 0.06, 0.13), 0.0010, "#efe7dc", 0.6, 0.0),
    "Hands": (B.hands, (-0.35, -0.08, 0.35), (0.35, 0.05, 0.62), 0.0015, "#e29872", 0.5, 0.0),
}
for name, (fn, lo, hi, cell, col, rough, sheen) in parts.items():
    ob = sdf_object(name, fn, lo, hi, cell, smooth=2)
    m = principled("MAT_" + name, col, rough, sheen=sheen, sss=0.1 if name == "Hands" else 0.0, sss_radius=(0.6, 0.25, 0.12))
    assign(ob, m)
    print(name, len(ob.data.polygons), round(time.time() - t0, 1))
if not base:
    pass
studio()
bpy.context.scene.render.film_transparent = True
H = 1.3224
cams = {v: ortho_camera(v, (0, 0.0, 0.6143), v, H, (650, 650)) for v in ("front", "side", "back")}
row = []
for v in ("front", "side", "back"):
    render(cams[v], f"{out}-{v}.png", 24)
bpy.ops.wm.save_as_mainfile(filepath=out + ".blend")
print("done", round(time.time() - t0, 1))
