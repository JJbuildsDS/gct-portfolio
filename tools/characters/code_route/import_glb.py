"""Import an image-to-3D GLB (for example from Meshy) into a clean scene ready for render_views.py.

Steps: clear the scene, import the GLB, apply transforms, turn the model to face -Y (the FRONT
camera looks along +Y), scale it so soles to hair top is H_M, stand it on z = 0 and centre it on x/y.
The textures that came with the GLB are kept as they are; colour checks then run on the render.

usage: blender-python import_glb.py <in.glb> <out.blend> [--height 1.25] [--yaw DEG]
"""
import math
import sys

import bpy
import numpy as np
from mathutils import Matrix


def main():
    args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else sys.argv[1:]
    src, out = args[0], args[1]
    height = float(args[args.index("--height") + 1]) if "--height" in args else 1.25
    yaw = float(args[args.index("--yaw") + 1]) if "--yaw" in args else 0.0

    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=src)
    meshes = [o for o in bpy.context.scene.objects if o.type == "MESH"]
    for o in bpy.context.scene.objects:
        o.select_set(o.type == "MESH")
    bpy.context.view_layer.objects.active = meshes[0]
    # freeze any skinning (armature modifiers) in the rest pose, then drop the armatures
    for a in bpy.data.armatures:
        a.pose_position = "REST"
    bpy.context.view_layer.update()
    for o in meshes:
        bpy.context.view_layer.objects.active = o
        for md in list(o.modifiers):
            bpy.ops.object.modifier_apply(modifier=md.name)
    # bake parent transforms into the meshes
    for o in meshes:
        mw = o.matrix_world.copy()
        o.parent = None
        o.matrix_world = mw
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)

    rot = Matrix.Rotation(math.radians(yaw), 4, "Z")
    co = []
    for o in meshes:
        o.data.transform(rot)
        co.append(np.array([v.co[:] for v in o.data.vertices]))
    co = np.concatenate(co)
    lo, hi = co.min(0), co.max(0)
    s = height / (hi[2] - lo[2])
    shift = np.array([-(lo[0] + hi[0]) / 2, -(lo[1] + hi[1]) / 2, -lo[2]])
    m = Matrix.Diagonal((s, s, s, 1.0)) @ Matrix.Translation(shift)
    for o in meshes:
        o.data.transform(m)
        o.data.update()
    for o in list(bpy.context.scene.objects):
        if o.type in ("EMPTY", "ARMATURE"):
            bpy.data.objects.remove(o)
    print("imported", len(meshes), "meshes, scale", round(s, 4), "bbox", (hi - lo) * s)
    bpy.ops.wm.save_as_mainfile(filepath=out)


if __name__ == "__main__":
    main()
