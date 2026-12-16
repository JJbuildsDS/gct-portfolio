"""Step 5 colour calibration under AgX.

Render the FRONT view, sample the palette patches, and move each material's base colour so the
patch lands on the concept's colour. The correction is done in scene-linear light, not on screen
values: both the measured and the target screen colours are taken back through the inverse of
Blender's AgX view (OpenColorIO, Blender's own config), and the base colour is scaled by the ratio.
White materials cannot go above 1, so the film exposure is raised instead and every other material
scaled down to match. A few rounds converge. The concept's colours are only read from the palette
patches; nothing is projected onto the model.

usage: blender-python calibrate.py <in.blend> <out.blend> <work_dir> [--rounds 3] [--samples 24]
"""
import json
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

import bpy  # noqa: E402
import numpy as np  # noqa: E402
from skimage import color  # noqa: E402
import PyOpenColorIO as OCIO  # noqa: E402

import render_views as RV  # noqa: E402

CONTROL = {   # patch -> material name
    "skin_lit": "MAT_Skin", "hair_lit": "MAT_Hair", "hoodie_lit": "MAT_Fabric_Hoodie",
    "chinos_lit": "MAT_Fabric_Chinos", "sneaker_upper_lit": "MAT_Leather_Sneaker", "sole": "MAT_Rubber_Sole",
    "brows": "MAT_Brows",
}
MAX_ALBEDO = 1.0     # white sneaker may go up to this before the exposure moves (v13: 0.92 moved it every build)


def agx_inverse(look="None"):
    cfg = OCIO.Config.CreateFromFile(os.path.join(bpy.utils.resource_path("LOCAL"), "datafiles", "colormanagement", "config.ocio"))
    fwd = OCIO.GroupTransform()
    if look and look != "None":
        fwd.appendTransform(OCIO.LookTransform(src="Linear Rec.709", dst="Linear Rec.709", looks=look))
    fwd.appendTransform(OCIO.DisplayViewTransform(src="Linear Rec.709", display="sRGB", view="AgX"))
    proc = cfg.getProcessor(fwd, OCIO.TRANSFORM_DIR_INVERSE).getDefaultCPUProcessor()

    def inv(lab):
        rgb = np.clip(color.lab2rgb(np.asarray(lab, float).reshape(1, 1, 3)).reshape(3), 0.0, 0.995).astype(np.float32)
        proc.applyRGB(rgb)
        return np.maximum(rgb.astype(float), 1e-5)
    return inv


def control_socket(mat):
    nt = mat.node_tree
    b = nt.nodes["Principled BSDF"]
    tex = [n for n in nt.nodes if n.type == "TEX_IMAGE"]
    if not tex:
        return b.inputs["Base Color"]
    mix = nt.nodes.get("CAL_Tint")
    if mix is None:
        mix = nt.nodes.new("ShaderNodeMix"); mix.name = "CAL_Tint"
        mix.data_type = "RGBA"; mix.blend_type = "MULTIPLY"
        mix.inputs["Factor"].default_value = 1.0
        nt.links.new(tex[0].outputs["Color"], mix.inputs["A"])
        nt.links.new(mix.outputs["Result"], b.inputs["Base Color"])
        mix.inputs["B"].default_value = (1, 1, 1, 1)
    return mix.inputs["B"]


def set_eye_texture(tex, iris_srgb, work):
    """Repaint the eye texture with a new iris colour: write a PNG, point the image at it, pack it."""
    import build_avatar as BA
    from PIL import Image
    path = os.path.join(work, "eye_texture_cal.png")
    Image.fromarray((BA.eye_texture(iris_srgb) * 255).astype(np.uint8)).save(path)
    if tex.packed_file:
        tex.unpack(method="REMOVE")
    tex.source = "FILE"
    tex.filepath = path
    tex.reload()
    tex.pack()


def orient_meshes():
    """The marching-cubes meshes came out with inward normals (negative signed volume). Cycles
    shades them anyway, but the web export and the connection checks need outward normals."""
    import bmesh
    flipped = []
    for o in bpy.data.objects:
        if o.type != "MESH":
            continue
        me = o.data
        me.calc_loop_triangles()
        v = np.array([x.co[:] for x in me.vertices])
        t = np.array([tr.vertices[:] for tr in me.loop_triangles])
        if not len(t):
            continue
        vol = np.einsum("ij,ij->i", v[t[:, 0]], np.cross(v[t[:, 1]], v[t[:, 2]])).sum() / 6
        if vol < 0:
            bm = bmesh.new(); bm.from_mesh(me)
            bmesh.ops.reverse_faces(bm, faces=bm.faces[:])
            bm.to_mesh(me); bm.free(); me.update()
            flipped.append(o.name)
    print("normals flipped outward:", flipped, flush=True)


def eye_setup(work):
    """Eyes as in the sheet: matte-glossy ball with no clear coat (the coat mirrored the world as a
    grey veil), a dark matte lash line, both irises turned so they sit where the sheet has them,
    and the eye lights' strengths stored on the scene for render_views."""
    sc = bpy.context.scene
    if os.environ.get("FLOOR_FILL"):
        sc["gct_floor_fill"] = float(os.environ["FLOOR_FILL"])
    if os.environ.get("EXPOSURE0"):
        sc["gct_exposure"] = float(os.environ["EXPOSURE0"])
    sc["gct_eye_fill"] = float(os.environ.get("EYE_FILL", sc.get("gct_eye_fill", 40.0)))
    sc["gct_eye_light"] = float(os.environ.get("EYE_CATCH", sc.get("gct_eye_light", 20.0)))
    if "MAT_Eye" in bpy.data.materials:
        em = bpy.data.materials["MAT_Eye"]
        b = em.node_tree.nodes["Principled BSDF"]
        b.inputs["Coat Weight"].default_value = 0.0
        b.inputs["Roughness"].default_value = 0.06
        b.inputs["Specular IOR Level"].default_value = 0.5
        if os.environ.get("EYE_RESET"):
            em["iris_srgb"] = [0.42, 0.21, 0.13]
            tex = [n for n in em.node_tree.nodes if n.type == "TEX_IMAGE"][0].image
            set_eye_texture(tex, np.array(em["iris_srgb"]), work)
            t = em.node_tree.nodes.get("CAL_Tint")
            if t is not None:
                t.inputs[7].default_value = (0.9, 0.9, 0.9, 1)
    if "MAT_Lash" in bpy.data.materials:
        b = bpy.data.materials["MAT_Lash"].node_tree.nodes["Principled BSDF"]
        b.inputs["Specular IOR Level"].default_value = 0.05
        b.inputs["Roughness"].default_value = 0.7
    ob = bpy.data.objects.get("SM_Char_Founder1_Eye_R")
    if ob is not None:
        ob.rotation_euler[2] = math.radians(float(os.environ.get("EYE_R_YAW", -30.0)))


def base_socket(name):
    return bpy.data.materials[name].node_tree.nodes["Principled BSDF"].inputs["Base Color"]


def main():
    args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else sys.argv[1:]
    rounds, samples = 3, 24
    if "--rounds" in args:
        i = args.index("--rounds"); rounds = int(args[i + 1]); del args[i:i + 2]
    if "--samples" in args:
        i = args.index("--samples"); samples = int(args[i + 1]); del args[i:i + 2]
    src, out, work = args
    sys.path.insert(0, work)
    import gatelib as G
    import palette as PAL
    look = os.environ.get("AGX_LOOK", "None")
    inv = agx_inverse(look)
    lm = {"front": json.load(open(f"{work}/lm_concept_front.json")), "side": json.load(open(f"{work}/lm_concept_side.json"))}
    concept = PAL.sample(G.load(f"{work}/concept_front.png"), lm["front"])
    bpy.ops.wm.open_mainfile(filepath=src)
    sc = bpy.context.scene
    sc["gct_look"] = look
    # low base specular: the sheet's darks are deep and its skin saturated, which a strong specular
    # layer (it does not follow the base colour) would wash out
    for mname, spec in (("MAT_Fabric_Hoodie", 0.03), ("MAT_Hair", 0.03), ("MAT_Brows", 0.03), ("MAT_Skin", 0.06),
                        ("MAT_Skin_Lids", 0.06), ("MAT_Fabric_Chinos", 0.15)):
        if mname in bpy.data.materials:
            b = bpy.data.materials[mname].node_tree.nodes["Principled BSDF"]
            b.inputs["Specular IOR Level"].default_value = spec
            if mname == "MAT_Hair":
                b.inputs["Coat Weight"].default_value = 0.0
                b.inputs["Sheen Weight"].default_value = 0.0
                b.inputs["Roughness"].default_value = 0.55
            if mname == "MAT_Fabric_Hoodie":
                b.inputs["Sheen Weight"].default_value = 0.03
    orient_meshes()
    eye_setup(work)
    lids0 = np.array(base_socket("MAT_Skin_Lids").default_value[:3]) if "MAT_Skin_Lids" in bpy.data.materials else None
    if os.environ.get("RESET_SMALL"):     # start the small dark parts dark, so their detectors find them
        base_socket("MAT_Brows").default_value = (0.004, 0.003, 0.0025, 1)
        bpy.data.materials["MAT_Eye"]["iris_srgb"] = [0.20, 0.11, 0.075]
        import build_avatar as BA
        em = bpy.data.materials["MAT_Eye"]
        tex = [n for n in em.node_tree.nodes if n.type == "TEX_IMAGE"][0].image
        set_eye_texture(tex, np.array(em["iris_srgb"]), work)
    RV.clean_scene()
    zmin, zmax = RV.figure_bounds()
    RV.lights(); RV.floor(); RV.setup_render(samples)
    cam = RV.camera("CAM_FRONT", "front", RV.FRONT_SIZE, lm, zmin, zmax)
    hist = []
    for k in range(rounds + 1):
        sc.view_settings.exposure = float(sc.get("gct_exposure", 0.0))
        path = f"{work}/cal{os.environ.get('CAL_TAG', '')}_{k}.png"
        RV.render(cam, path)
        meas = PAL.sample(G.load(path.replace(".png", "_comp.png")), lm["front"])
        de = {p: round(float(color.deltaE_ciede2000(concept[p][None], meas[p][None])[0]), 2) for p in concept if p in meas}
        hist.append({"exposure": round(float(sc.get("gct_exposure", 0.0)), 3), "deltaE": de})
        print("round", k, "exposure", hist[-1]["exposure"], de, flush=True)
        if k == rounds:
            break
        new = {}
        for patch, mname in CONTROL.items():
            if patch not in meas or mname not in bpy.data.materials:
                continue
            sock = control_socket(bpy.data.materials[mname])
            cur = np.array(sock.default_value[:3])
            ratio = inv(concept[patch]) / inv(meas[patch])
            new[mname] = (sock, cur * np.clip(ratio, 0.05, 20.0))
        # the white sneaker and sole are clipped at albedo 1 instead of moving the exposure: moving it
        # for them lifted every shadow patch above the sheet (v12 to v14)
        for n in ("MAT_Leather_Sneaker", "MAT_Rubber_Sole"):
            if n in new:
                new[n] = (new[n][0], new[n][1] * min(1.0, MAX_ALBEDO / float(new[n][1].max())))   # uniform, keeps the hue
        top = max(float(v.max()) for n, (_, v) in new.items() if n not in ("MAT_Skin", "MAT_Leather_Sneaker", "MAT_Rubber_Sole"))
        scale = 1.0
        if top > MAX_ALBEDO:                         # move the exposure only if a material would pass albedo 1
            scale = 0.93 / top
            sc["gct_exposure"] = float(sc.get("gct_exposure", 0.0)) - float(np.log2(scale))
            for m in bpy.data.materials:
                if m.name in new or not m.use_nodes or m.name in ("MAT_Eye", "MAT_Skin_Lids"):
                    continue
                b = m.node_tree.nodes.get("Principled BSDF")
                if b is not None and not b.inputs["Base Color"].is_linked:
                    b.inputs["Base Color"].default_value = (*(np.array(b.inputs["Base Color"].default_value[:3]) * scale), 1)
        for mname, (sock, v) in new.items():
            sock.default_value = (*np.clip(v * scale, 1e-4, 3.0), 1.0)
        if "iris" in meas and "MAT_Eye" in bpy.data.materials:   # repaint the iris colour in the eye texture
            em = bpy.data.materials["MAT_Eye"]
            cur = np.array(em.get("iris_srgb", [0.475, 0.251, 0.165]))
            lin = np.where(cur <= 0.04045, cur / 12.92, ((cur + 0.055) / 1.055) ** 2.4)
            lin = np.clip(lin * np.clip(inv(concept["iris"]) / inv(meas["iris"]), 0.2, 5.0), 1e-4, 1)
            srgb = np.where(lin <= 0.0031308, lin * 12.92, 1.055 * lin ** (1 / 2.4) - 0.055)
            em["iris_srgb"] = list(srgb)
            import build_avatar as BA
            tex = [n for n in em.node_tree.nodes if n.type == "TEX_IMAGE"][0].image
            set_eye_texture(tex, srgb, work)
        if lids0 is not None and "MAT_Skin" in new:  # lids follow the skin
            tint = np.array(control_socket(bpy.data.materials["MAT_Skin"]).default_value[:3])
            sk = np.array([int("e8a07a"[i:i + 2], 16) / 255 for i in (0, 2, 4)])      # skin base of the painted texture
            sk = np.where(sk <= 0.04045, sk / 12.92, ((sk + 0.055) / 1.055) ** 2.4)
            base_socket("MAT_Skin_Lids").default_value = (*np.clip(sk * tint, 1e-4, 1), 1)
        if "MAT_Eye" in bpy.data.materials and scale != 1.0:   # eyes keep their brightness on screen
            es = control_socket(bpy.data.materials["MAT_Eye"])
            es.default_value = (*(np.array(es.default_value[:3]) * scale), 1)
    for o in list(bpy.data.objects):
        if o.type in ("CAMERA", "LIGHT") or o.name.startswith("FLOOR_"):
            bpy.data.objects.remove(o)
    for img in bpy.data.images:                  # keep the painted textures inside the .blend
        if img.source in ("FILE", "GENERATED") and img.size[0] > 0:
            img.pack()
    bpy.ops.wm.save_as_mainfile(filepath=out)
    json.dump(hist, open(out.replace(".blend", "_calibration.json"), "w"), indent=1)


if __name__ == "__main__":
    main()
