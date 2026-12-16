"""Step 2 and Step 5: FRONT and SIDE orthographic cameras framed to the concept crops, studio light,
a soft contact shadow, Cycles with AgX, renders composited on the concept's background colour.

Framing: the top of the hair and the bottom of the soles land on the same pixel rows as in the
concept crop, and the head centre lands on the concept's head centre column. Each camera also holds
its concept crop as a 50% background image, for modelling against it in Blender.

usage: blender-python render_views.py <in.blend> <out_prefix> <landmarks.json> <concept_front.png> <concept_side.png>
       [--samples N] [--save out.blend] [--views front,side,back,top,three_quarter]
"""
import json
import math
import os
import sys

import bpy
import numpy as np
from mathutils import Vector

BG_HEX = "#f7edde"
FRONT_SIZE = (755, 1296)
SIDE_SIZE = (486, 1296)


def hexrgb(h):
    return tuple(int(h[i:i + 2], 16) / 255 for i in (1, 3, 5))


def figure_bounds():
    """Hair top and sole bottom of the visible character, from evaluated mesh vertices."""
    dg = bpy.context.evaluated_depsgraph_get()
    zmin, zmax = 1e9, -1e9
    for o in bpy.context.scene.objects:
        if o.type != "MESH" or o.hide_render or o.get("not_figure"):
            continue
        e = o.evaluated_get(dg)
        me = e.to_mesh()
        mw = o.matrix_world
        co = np.array([(mw @ v.co)[:] for v in me.vertices])
        e.to_mesh_clear()
        if len(co):
            zmin, zmax = min(zmin, co[:, 2].min()), max(zmax, co[:, 2].max())
    return zmin, zmax


def clean_scene():
    for o in list(bpy.data.objects):
        if o.type in ("CAMERA", "LIGHT") or o.name.startswith("FLOOR_"):
            bpy.data.objects.remove(o)


def lights():
    """Large soft key from the front and a little above, soft fill, rim from behind for the black
    hoodie and hair, sky-like world light. Sizes and powers set by looking at the concept."""
    def area(name, loc, size, energy, target=(0, 0, 0.65)):
        ld = bpy.data.lights.new(name, "AREA")
        ld.shape = "DISK"
        ld.size = size
        ld.energy = energy
        ob = bpy.data.objects.new(name, ld)
        bpy.context.scene.collection.objects.link(ob)
        ob.location = loc
        d = Vector(target) - Vector(loc)
        ob.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
        return ob
    area("LGT_Key", (-0.9, -2.6, 2.2), 2.4, 260)
    area("LGT_Fill", (1.8, -2.0, 1.2), 2.8, 90)
    area("LGT_Rim_L", (-1.2, 1.6, 1.9), 1.4, 120, (0, 0, 0.8))
    area("LGT_Rim_R", (1.3, 1.5, 1.8), 1.4, 100, (0, 0, 0.8))
    area("LGT_Floor_Fill", (0.0, -1.4, 0.18), 1.2, float(bpy.context.scene.get("gct_floor_fill", 70.0)), (0, 0, 0.04))     # low soft fill on the white shoes
    eye_lights()
    w = bpy.context.scene.world or bpy.data.worlds.new("World")
    bpy.context.scene.world = w
    w.use_nodes = True
    bgn = w.node_tree.nodes["Background"]
    bgn.inputs["Color"].default_value = (*hexrgb(BG_HEX), 1)
    bgn.inputs["Strength"].default_value = 0.30


def aim(ob, target):
    ob.rotation_euler = (Vector(target) - ob.location).to_track_quat("-Z", "Y").to_euler()


def eye_lights():
    """The sheet's eyes show one small crisp catchlight. The big soft lights would mirror in the
    glossy eyeballs as large grey patches, so they skip the eyeballs (Cycles light linking) and a
    small light lights the eyes and gives the catchlight."""
    eyes = [o for o in bpy.data.objects if o.type == "MESH" and "_Eye_" in o.name]
    if not eyes:
        return
    # the link state lives on the collection entry, so the big lights and the eye lights each need
    # their own collection: one marks the eyes EXCLUDE, the other INCLUDE (only the eyes)
    def coll_with(name, state):
        c = bpy.data.collections.get(name) or bpy.data.collections.new(name)
        for o in eyes:
            if o.name not in c.objects:
                c.objects.link(o)
        for co in c.collection_objects:
            co.light_linking.link_state = state
        return c
    excl = coll_with("LL_Eyes_Exclude", "EXCLUDE")
    coll = coll_with("LL_Eyes_Only", "INCLUDE")
    for o in bpy.data.objects:
        if o.type == "LIGHT" and o.name.startswith("LGT_") and not o.name.startswith("LGT_Eye_"):
            o.light_linking.receiver_collection = excl
    sc = bpy.context.scene
    # soft front light for the eyes' colour: diffuse only, so it never mirrors as a grey patch
    fd = bpy.data.lights.new("LGT_Eye_Fill", "AREA")
    fd.size = 0.8
    fd.energy = float(sc.get("gct_eye_fill", 40.0))
    fo = bpy.data.objects.new("LGT_Eye_Fill", fd)
    sc.collection.objects.link(fo)
    fo.location = (-0.35, -1.6, 1.35)
    aim(fo, (0.0, -0.09, 1.047))
    fo.visible_glossy = False
    fo.light_linking.receiver_collection = coll
    # small point light: the crisp catchlight only (glossy only)
    ld = bpy.data.lights.new("LGT_Eye_Catch", "POINT")
    ld.shadow_soft_size = 0.012
    ld.energy = float(sc.get("gct_eye_light", 6.0))
    ob = bpy.data.objects.new("LGT_Eye_Catch", ld)
    sc.collection.objects.link(ob)
    ob.location = (0.30, -1.30, 1.35)
    ob.visible_diffuse = False
    ob.light_linking.receiver_collection = coll                    # only the eyes


def floor():
    bpy.ops.mesh.primitive_plane_add(size=8, location=(0, 0, -0.0003))   # just under the soles: no coplanar faces
    f = bpy.context.object
    f.name = "FLOOR_ShadowCatcher"
    f.is_shadow_catcher = True
    f["not_figure"] = True
    return f


def camera(name, view, size, lm, zmin, zmax, offset=0.0):
    """Orthographic camera with the concept crop's framing."""
    fig = lm[view if view in ("front", "side") else "front"]["figure_px"]
    r0, r1 = fig[0], fig[1]
    hm = zmax - zmin
    s = hm / (r1 - r0)                       # metres per pixel
    w, h = size
    cd = bpy.data.cameras.new(name)
    cd.type = "ORTHO"
    cd.ortho_scale = max(w, h) * s
    cam = bpy.data.objects.new(name, cd)
    bpy.context.scene.collection.objects.link(cam)
    zc = zmin + (r1 - (h - 1) / 2) * s        # row r -> z = zmin + (r1 - r) * s
    col = lm[view]["head_centre_col"] if view in ("front", "side") else None
    if view == "front":
        cam.location = (-(col - (w - 1) / 2) * s + offset, -4.0, zc)
        cam.rotation_euler = (math.radians(90), 0, 0)
    elif view == "side":
        y0 = float(lm[view].get("side_y_of_centre", -0.014))                # model y of the side crop's centre column
        cam.location = (-4.0, (col - (w - 1) / 2) * s + y0 + offset, zc)      # image right is the character's front (-y)
        cam.rotation_euler = (math.radians(90), 0, math.radians(-90))
    cam["res"] = size
    return cam


def other_camera(name, loc, target, scale, size=(700, 1000)):
    cd = bpy.data.cameras.new(name)
    cd.type = "ORTHO"
    cd.ortho_scale = scale
    cam = bpy.data.objects.new(name, cd)
    bpy.context.scene.collection.objects.link(cam)
    cam.location = loc
    cam.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    cam["res"] = size
    return cam


def background_image(cam, path):
    img = bpy.data.images.load(path, check_existing=True)
    cam.data.show_background_images = True
    bgimg = cam.data.background_images.new()
    bgimg.image = img
    bgimg.alpha = 0.5
    bgimg.frame_method = "FIT"


def setup_render(samples):
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.device = "CPU"
    sc.cycles.samples = samples
    sc.cycles.use_denoising = True
    sc.render.film_transparent = True
    sc.view_settings.view_transform = "AgX"
    sc.view_settings.look = str(sc.get("gct_look", "None"))            # set by calibrate.py
    sc.view_settings.exposure = float(sc.get("gct_exposure", 0.0))     # set by calibrate.py
    sc.render.image_settings.file_format = "PNG"
    sc.render.image_settings.color_mode = "RGBA"


def render(cam, path):
    sc = bpy.context.scene
    sc.camera = cam
    sc.render.resolution_x, sc.render.resolution_y = cam["res"]
    sc.render.resolution_percentage = 100
    sc.render.filepath = path
    bpy.ops.render.render(write_still=True)
    # composite on the concept's background colour (shadow catcher alpha darkens it)
    from PIL import Image
    im = np.asarray(Image.open(path)).astype(np.float32) / 255.0
    rgb, a = im[..., :3], im[..., 3:4]
    bg = np.array(hexrgb(BG_HEX), np.float32)
    out = rgb * a + bg * (1 - a)              # Cycles writes PNG with straight alpha
    Image.fromarray((np.clip(out, 0, 1) * 255 + 0.5).astype(np.uint8)).save(path.replace(".png", "_comp.png"))
    # silhouette: the same camera with the floor hidden, alpha only (the white shoes are within a few
    # Delta E of the background, so thresholding the colour image loses their outline)
    floors = [o for o in sc.objects if o.name.startswith("FLOOR_")]
    keep = (sc.cycles.samples, sc.cycles.use_denoising)
    for o in floors:
        o.hide_render = True
    sc.cycles.samples, sc.cycles.use_denoising = 4, False
    mp = path.replace(".png", "_alpha.png")
    sc.render.filepath = mp
    bpy.ops.render.render(write_still=True)
    a = np.asarray(Image.open(mp))[..., 3] > 127
    Image.fromarray((a * 255).astype(np.uint8)).save(path.replace(".png", "_mask.png"))
    for o in floors:
        o.hide_render = False
    sc.cycles.samples, sc.cycles.use_denoising = keep
    sc.render.filepath = path


def main():
    args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else sys.argv[1:]
    opt = {}
    for k in ("--samples", "--save", "--views", "--offset_front", "--offset_side"):
        if k in args:
            i = args.index(k); opt[k] = args[i + 1]; del args[i:i + 2]
    src, prefix, lm_path, cf, cs = args
    lm = json.load(open(lm_path))
    bpy.ops.wm.open_mainfile(filepath=src)
    clean_scene()
    zmin, zmax = figure_bounds()
    lights()
    floor()
    setup_render(int(opt.get("--samples", 64)))
    views = opt.get("--views", "front,side").split(",")
    cams = {
        "front": camera("CAM_FRONT", "front", FRONT_SIZE, lm, zmin, zmax, float(opt.get("--offset_front", 0))),
        "side": camera("CAM_SIDE", "side", SIDE_SIZE, lm, zmin, zmax, float(opt.get("--offset_side", 0))),
    }
    background_image(cams["front"], cf)
    background_image(cams["side"], cs)
    h = zmax - zmin
    cams["back"] = other_camera("CAM_BACK", (0, 4, h / 2), (0, 0, h / 2), h * 1.1)
    cams["top"] = other_camera("CAM_TOP", (0, -0.0001, 4), (0, 0, 0), 0.9, (800, 800))
    cams["three_quarter"] = other_camera("CAM_THREE_QUARTER", (2.6, -2.8, 1.3), (0, 0, h / 2), h * 1.1)
    cams["three_quarter_back"] = other_camera("CAM_THREE_QUARTER_BACK", (-2.6, 2.8, 1.3), (0, 0, h / 2), h * 1.1)
    print("figure z", round(zmin, 4), round(zmax, 4))
    if "--save" in opt:
        bpy.context.scene.camera = cams["front"]
        bpy.ops.wm.save_as_mainfile(filepath=opt["--save"])
    for v in views:
        render(cams[v], f"{prefix}_{v}.png")


if __name__ == "__main__":
    main()
