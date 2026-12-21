"""Copy calibrated materials (and the calibrated film exposure and AgX look) from one avatar .blend
onto a newly built one, by material name, so a geometry rebuild keeps the Step 5 colours.

usage: blender-python copy_materials.py <calibrated.blend> <new.blend> <out.blend>
"""
import sys

import bpy

src, new, out = (sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else sys.argv[1:])[:3]
bpy.ops.wm.open_mainfile(filepath=new)
with bpy.data.libraries.load(src, link=False) as (data_from, data_to):
    data_to.materials = [m for m in data_from.materials if m.startswith("MAT_")]
    data_to.scenes = list(data_from.scenes)[:1]
cal = {m.name.split(".")[0]: m for m in data_to.materials if m is not None}
for o in bpy.data.objects:
    if o.type != "MESH":
        continue
    for slot in o.material_slots:
        if slot.material is not None:
            base = slot.material.name.split(".")[0]
            if base in cal and slot.material is not cal[base]:
                slot.material = cal[base]
src_scene = data_to.scenes[0]
sc = bpy.context.scene
for k in ("gct_exposure", "gct_look"):
    if k in src_scene:
        sc[k] = src_scene[k]
bpy.data.scenes.remove(src_scene)
for img in bpy.data.images:
    if img.source in ("FILE", "GENERATED") and img.size[0] > 0 and not img.packed_file:
        img.pack()
bpy.ops.outliner.orphans_purge(do_recursive=True)
for base, m in cal.items():
    m.name = base
bpy.ops.wm.save_as_mainfile(filepath=out)
print("copied", sorted(cal), "exposure", sc.get("gct_exposure"))
