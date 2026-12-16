"""Rebuild only the brows of a calibrated avatar .blend with the current build_avatar_vh brow shape.

The brows are their own object lying on the skin, so a brow change does not need the full
(25 minute) rebuild. usage: blender-python rebuild_brows.py <in.blend> <out.blend>
"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402
import build_avatar_vh as BV  # noqa: E402

src, out = (sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else sys.argv[1:])[:2]
bpy.ops.wm.open_mainfile(filepath=src)
old = bpy.data.objects["SM_Char_Founder1_Brows"]
mats = list(old.data.materials)
bpy.data.objects.remove(old)
brows = [BV.sdf_mesh(f"Brow_{'L' if s > 0 else 'R'}", lambda p, s=s: BV.H.brow(p, s),
                     (-0.11 if s < 0 else 0.0, -0.14, 1.04), (0.0 if s < 0 else 0.11, -0.05, 1.11), 0.0007) for s in (1, -1)]
print("brow islands", [BV.keep_largest(b, 1) for b in brows])
BV.BA.join(brows, "SM_Char_Founder1_Brows")
ob = bpy.data.objects["SM_Char_Founder1_Brows"]
ob.data.materials.clear()
for m in mats:
    ob.data.materials.append(m)
for p in ob.data.polygons:
    p.material_index = 0
import calibrate  # noqa: E402
calibrate.orient_meshes()                 # outward normals, as calibrate gives the rest
bpy.ops.wm.save_as_mainfile(filepath=out)
print("saved", out)
