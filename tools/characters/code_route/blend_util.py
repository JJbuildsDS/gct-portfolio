"""Shared Blender helpers for the code route: meshes from SDFs, materials, studio renders."""
import math
import os
import sys

import bpy
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from sdf import mesh_from_sdf  # noqa: E402

S = 1.25 / 1225.0      # metres per sheet pixel


def hexcol(h, a=1.0):
    h = h.lstrip("#")
    c = [int(h[i:i + 2], 16) / 255.0 for i in (0, 2, 4)]
    return tuple(((x + 0.055) / 1.055) ** 2.4 if x > 0.04045 else x / 12.92 for x in c) + (a,)


def mesh_object(name, verts, faces, coll=None):
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts.tolist(), [], faces.tolist())
    me.update()
    ob = bpy.data.objects.new(name, me)
    (coll or bpy.context.scene.collection).objects.link(ob)
    for p in me.polygons:
        p.use_smooth = True
    return ob


def sdf_object(name, fn, lo, hi, cell, coll=None, smooth=0, decimate=None):
    v, f = mesh_from_sdf(fn, lo, hi, cell)
    ob = mesh_object(name, v, f, coll)
    if smooth:
        mod = ob.modifiers.new("smooth", "SMOOTH")
        mod.iterations = smooth
        mod.factor = 0.5
        apply(ob, mod)
    if decimate:
        mod = ob.modifiers.new("dec", "DECIMATE")
        mod.ratio = min(1.0, decimate / max(1, len(ob.data.polygons)))
        apply(ob, mod)
    return ob


def apply(ob, mod):
    bpy.context.view_layer.objects.active = ob
    bpy.ops.object.modifier_apply(modifier=mod.name)


def principled(name, colour, rough=0.5, sss=0.0, sss_radius=(1.0, 0.4, 0.25), coat=0.0, sheen=0.0, image=None):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = hexcol(colour) if isinstance(colour, str) else colour
    b.inputs["Roughness"].default_value = rough
    if sss:
        b.inputs["Subsurface Weight"].default_value = sss
        b.inputs["Subsurface Radius"].default_value = sss_radius
        b.inputs["Subsurface Scale"].default_value = 0.012
    if coat:
        b.inputs["Coat Weight"].default_value = coat
        b.inputs["Coat Roughness"].default_value = 0.03
    if sheen:
        b.inputs["Sheen Weight"].default_value = sheen
    if image is not None:
        t = m.node_tree.nodes.new("ShaderNodeTexImage")
        t.image = image
        m.node_tree.links.new(t.outputs["Color"], b.inputs["Base Color"])
    return m


def assign(ob, *mats):
    ob.data.materials.clear()
    for m in mats:
        ob.data.materials.append(m)


def studio(backdrop="#f8eedf", power=0.2):
    """Soft studio light like the sheet: big key from the front left, fill, rim, warm backdrop."""
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.device = "CPU"
    sc.cycles.samples = 48
    sc.cycles.use_denoising = True
    sc.view_settings.view_transform = "Standard"
    sc.view_settings.look = "None"
    w = bpy.data.worlds.new("W")
    w.use_nodes = True
    w.node_tree.nodes["Background"].inputs["Color"].default_value = hexcol(backdrop)
    w.node_tree.nodes["Background"].inputs["Strength"].default_value = 0.35
    sc.world = w
    def area(name, loc, rot, size, energy, col=(1, 1, 1)):
        l = bpy.data.lights.new(name, "AREA")
        l.shape = "DISK"
        l.size = size
        l.energy = energy * power
        l.color = col
        o = bpy.data.objects.new(name, l)
        sc.collection.objects.link(o)
        o.location = loc
        o.rotation_euler = [math.radians(a) for a in rot]
        return o
    area("key", (-0.7, -2.3, 1.7), (68, 0, -17), 1.6, 300, (1.0, 0.96, 0.9))
    area("fill", (1.6, -1.8, 1.3), (75, 0, 40), 2.5, 120, (0.95, 0.97, 1.0))
    area("rim", (0.4, 1.8, 1.8), (-60, 0, 10), 1.2, 140)


def ortho_camera(name, centre, view, width, res):
    """Orthographic camera matched to a sheet crop: 'front', 'side' (face to the right) or 'back'."""
    sc = bpy.context.scene
    cd = bpy.data.cameras.new(name)
    cd.type = "ORTHO"
    cd.ortho_scale = width
    co = bpy.data.objects.new(name, cd)
    sc.collection.objects.link(co)
    x, y, z = centre
    if view == "front":
        co.location = (x, -3.0, z); co.rotation_euler = (math.radians(90), 0, 0)
    elif view == "side":       # camera on the character's right (-x): the face points right, as on the sheet
        co.location = (-3.0, y, z); co.rotation_euler = (math.radians(90), 0, math.radians(-90))
    elif view == "back":
        co.location = (x, 3.0, z); co.rotation_euler = (math.radians(90), 0, math.radians(180))
    co["res"] = list(res)
    return co


def render(cam, path, samples=None):
    sc = bpy.context.scene
    sc.camera = cam
    sc.render.resolution_x, sc.render.resolution_y = cam["res"]
    if samples:
        sc.cycles.samples = samples
    sc.render.filepath = path
    bpy.ops.render.render(write_still=True)
