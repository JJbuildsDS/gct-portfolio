"""Models and renders the hero props with Blender (Cycles), as two transparent images.

    kitchen  a steel tiffin carrier, a pressure cooker, two glasses of chai, a lemon and chillies
    studio   a softbox on a stand, a clapperboard, a stack of brand books and a megaphone

Everything is built from simple shapes here. No downloaded models, no brand marks.
Units: the rooster is 1.0 tall. The camera is orthographic and tilted like the rooster's ground.

Usage: python tools/site/render_set.py OUT_DIR [kitchen|studio] [samples]   (needs the bpy module)
"""
import math
import sys
import bpy
from mathutils import Vector

RED, RED7, CREAM, BLACK = "#C40042", "#8F0030", "#FAF1E0", "#141212"
GHEE, CHUTNEY = "#F2B705", "#1F7A4D"
TEA, CREAM3 = "#A8562A", "#E8D9BC"
SPAN = 1.5  # world units across the square frame
SIZE = 1100


def rgb(code):
    c = [int(code[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return [v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4 for v in c] + [1]


def mat(name, color, rough=0.75, metal=0.0, emit=0.0):
    m = bpy.data.materials.get(name)
    if m:
        return m
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = rgb(color)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    if emit:
        b.inputs["Emission Color"].default_value = rgb(color)
        b.inputs["Emission Strength"].default_value = emit
    return m


def steel():
    return mat("steel", "#D9D6D0", 0.3, 0.85)


def finish(o, m, bevel=0.0, smooth=True, parent=None):
    o.data.materials.clear()
    o.data.materials.append(m)
    if bevel:
        b = o.modifiers.new("b", "BEVEL")
        b.width, b.segments, b.limit_method = bevel, 5, "ANGLE"
    if smooth:
        for p in o.data.polygons:
            p.use_smooth = True
        o.modifiers.new("n", "WEIGHTED_NORMAL")
    if parent:
        o.parent = parent
    return o


def empty(x, y, z=0, rot=(0, 0, 0), s=1.0):
    e = bpy.data.objects.new("e", None)
    bpy.context.collection.objects.link(e)
    e.location, e.rotation_euler, e.scale = (x, y, z), [math.radians(r) for r in rot], (s, s, s)
    return e


def box(size, at, m, bevel=0.012, rot=(0, 0, 0), parent=None):
    bpy.ops.mesh.primitive_cube_add(size=1, location=at, rotation=[math.radians(r) for r in rot])
    o = bpy.context.object
    o.scale = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    return finish(o, m, bevel, parent=parent)


def lathe(profile, m, at=(0, 0, 0), rot=(0, 0, 0), parent=None, steps=96, soft=0.0):
    verts, faces = [], []
    n = len(profile)
    for i in range(steps):
        a = 2 * math.pi * i / steps
        verts += [(r * math.cos(a), r * math.sin(a), z) for r, z in profile]
    for i in range(steps):
        j = (i + 1) % steps
        faces += [(i * n + k, j * n + k, j * n + k + 1, i * n + k + 1) for k in range(n - 1)]
    me = bpy.data.meshes.new("lathe")
    me.from_pydata(verts, [], faces)
    me.validate()
    o = bpy.data.objects.new("lathe", me)
    bpy.context.collection.objects.link(o)
    o.location, o.rotation_euler = at, [math.radians(r) for r in rot]
    w = o.modifiers.new("w", "WELD")
    w.merge_threshold = 0.0005
    return finish(o, m, soft, parent=parent)


def tube(points, radius, m, parent=None, radii=None, cyclic=False):
    cu = bpy.data.curves.new("tube", "CURVE")
    cu.dimensions, cu.bevel_depth, cu.bevel_resolution, cu.use_fill_caps = "3D", radius, 8, True
    sp = cu.splines.new("NURBS")
    sp.points.add(len(points) - 1)
    for i, p in enumerate(points):
        sp.points[i].co = (*p, 1)
        sp.points[i].radius = radii[i] if radii else 1
    sp.use_endpoint_u, sp.order_u, sp.use_cyclic_u, sp.resolution_u = True, 3, cyclic, 16
    o = bpy.data.objects.new("tube", cu)
    bpy.context.collection.objects.link(o)
    cu.materials.append(m)
    if parent:
        o.parent = parent
    return o


def ball(r, at, m, scale=(1, 1, 1), rot=(0, 0, 0), parent=None):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=64, ring_count=32, radius=r, location=at, rotation=[math.radians(v) for v in rot])
    o = bpy.context.object
    o.scale = scale
    return finish(o, m, parent=parent)


# ---------------------------------------------------------------- kitchen

def tiffin(x, y, s):
    g = empty(x, y, 0, (0, 0, 24), s)
    st, bk = steel(), mat("black", BLACK, 0.5)
    r, h = 0.2, 0.17
    for i in range(4):
        z = 0.015 + i * (h + 0.006)
        lathe([(0, z), (r - 0.02, z), (r - 0.004, z + 0.012), (r, z + 0.03), (r, z + h - 0.026), (r + 0.011, z + h - 0.02),
               (r + 0.011, z + h - 0.004), (r, z + h), (0, z + h)], st, parent=g)
    top = 0.015 + 4 * (h + 0.006)
    lathe([(0, top + 0.05), (r * 0.55, top + 0.046), (r * 0.93, top + 0.022), (r + 0.006, top)], st, parent=g)
    for side in (-1, 1):
        box((0.018, 0.05, top + 0.06), (side * (r + 0.026), 0, (top + 0.06) / 2 + 0.01), st, 0.006, parent=g)
        box((0.03, 0.064, 0.05), (side * (r + 0.03), 0, top * 0.55), bk, 0.01, parent=g)
    tube([(-r - 0.026, 0, top + 0.04), (-r - 0.026, 0, top + 0.15), (-0.12, 0, top + 0.18), (0.12, 0, top + 0.18), (r + 0.026, 0, top + 0.15), (r + 0.026, 0, top + 0.04)], 0.014, st, parent=g)
    tube([(-0.12, 0, top + 0.176), (0, 0, top + 0.178), (0.12, 0, top + 0.176)], 0.026, bk, parent=g)


def cooker(x, y, s):
    g = empty(x, y, 0, (0, 0, -34), s)
    cr, bk, st = mat("enamel", CREAM, 0.42), mat("black", BLACK, 0.5), steel()
    lathe([(0, 0.01), (0.2, 0.01), (0.235, 0.03), (0.25, 0.07), (0.25, 0.27), (0.262, 0.28), (0.262, 0.31), (0.25, 0.32), (0, 0.32)], cr, parent=g)
    lathe([(0.255, 0.32), (0.258, 0.342), (0.235, 0.362), (0.12, 0.392), (0, 0.4)], st, parent=g)
    box((0.3, 0.058, 0.052), (0.4, 0, 0.335), bk, 0.02, parent=g)
    box((0.1, 0.07, 0.045), (-0.29, 0, 0.3), bk, 0.018, parent=g)
    lathe([(0, 0.39), (0.018, 0.39), (0.018, 0.43), (0.04, 0.434), (0.042, 0.5), (0.03, 0.512), (0, 0.512)], bk, parent=g)
    ball(0.02, (0.1, 0.06, 0.4), mat("red", RED, 0.5), (1, 1, 0.8), parent=g)


def chai(x, y, s):
    g = empty(x, y, 0, (0, 0, 0), s)
    glass = mat("glass", "#FFFFFF", 0.04)
    b = glass.node_tree.nodes["Principled BSDF"]
    b.inputs["Transmission Weight"].default_value, b.inputs["IOR"].default_value = 1.0, 1.2
    lathe([(0, 0.0), (0.058, 0.0), (0.063, 0.01), (0.068, 0.08), (0.082, 0.19), (0.077, 0.19), (0.063, 0.08), (0.056, 0.024), (0, 0.024)], glass, parent=g)
    lathe([(0, 0.027), (0.0545, 0.027), (0.0615, 0.08), (0.0705, 0.145), (0, 0.145)], mat("tea", TEA, 0.35), parent=g)
    lathe([(0, 0.1465), (0.058, 0.1465), (0.0705, 0.149), (0.066, 0.153), (0, 0.15)], mat("froth", "#D79A63", 0.7), parent=g)


def lemon(x, y, rot, s=1.0):
    g = empty(x, y, 0.068 * s, (0, 0, rot), s)
    m = mat("lemon", GHEE, 0.5)
    lathe([(0, -0.1), (0.012, -0.098), (0.02, -0.085), (0.044, -0.066), (0.062, -0.035), (0.068, 0), (0.062, 0.035), (0.044, 0.066), (0.021, 0.085), (0.013, 0.1), (0, 0.103)],
          m, rot=(0, 90, 0), parent=g)


def chilli(x, y, rot, m, s=1.0):
    g = empty(x, y, 0.03 * s, (0, 0, rot), s)
    pts = [(-0.15, 0.0, 0), (-0.08, 0.022, 0), (0, 0.03, 0), (0.08, 0.018, 0), (0.15, -0.02, 0.004), (0.2, -0.062, 0.01)]
    tube(pts, 0.03, m, parent=g, radii=[0.75, 1.05, 1.0, 0.8, 0.5, 0.08])
    tube([(-0.146, 0, 0), (-0.175, -0.008, 0.006), (-0.21, -0.004, 0.022)], 0.008, mat("stalk", "#5B7A2E", 0.7), parent=g)


def kitchen():
    tiffin(-0.23, 0.2, 1.02)
    cooker(0.22, 0.24, 0.98)
    chai(0.02, -0.16, 1.05)
    chai(0.2, -0.22, 1.05)
    lemon(-0.36, -0.22, 28, 1.05)
    g = mat("chilli", CHUTNEY, 0.4)
    chilli(-0.13, -0.3, 8, g)
    chilli(-0.12, -0.22, -18, g)
    chilli(0.42, -0.2, 36, g)


# ---------------------------------------------------------------- studio

def softbox(x, y):
    g = empty(x, y, 0, (0, 0, -20))
    bk, cr = mat("black", BLACK, 0.55), mat("panel", "#FFF0D2", 0.85, emit=0.12)
    for a in (90, 210, 330):
        c, s = math.cos(math.radians(a)), math.sin(math.radians(a))
        tube([(0.0, 0, 0.3), (0.1 * c, 0.1 * s, 0.17), (0.24 * c, 0.24 * s, 0.012)], 0.013, bk, parent=g)
        ball(0.02, (0.24 * c, 0.24 * s, 0.014), bk, parent=g)
    tube([(0, 0, 0.1), (0, 0, 0.5), (0, 0, 0.84)], 0.015, bk, parent=g)
    lathe([(0, 0.44), (0.026, 0.44), (0.026, 0.5), (0, 0.5)], bk, parent=g)
    h = empty(0, 0, 0.93, (12, 0, 0))
    h.parent = g
    # Square bank: a shallow pyramid with a lit cream front.
    w, d, k = 0.27, 0.17, 0.08
    v = [(-w, -d, -w), (w, -d, -w), (w, -d, w), (-w, -d, w), (-k, 0.1, -k), (k, 0.1, -k), (k, 0.1, k), (-k, 0.1, k)]
    me = bpy.data.meshes.new("bank")
    me.from_pydata(v, [], [(0, 1, 2, 3), (4, 7, 6, 5), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)])
    o = bpy.data.objects.new("bank", me)
    bpy.context.collection.objects.link(o)
    finish(o, bk, 0.016, parent=h)
    box((w * 2 - 0.035, 0.02, w * 2 - 0.035), (0, -d - 0.004, 0), cr, 0.012, parent=h)
    box((0.11, 0.14, 0.11), (0, 0.15, 0), bk, 0.02, parent=h)


def clapper(x, y):
    g = empty(x, y, 0, (-15, 0, 14))
    bk, cr, rd = mat("black", BLACK, 0.55), mat("cream", CREAM, 0.75), mat("red7", RED7, 0.6)
    box((0.42, 0.028, 0.27), (0, 0, 0.14), bk, 0.012, parent=g)
    for z in (0.09, 0.17):
        box((0.36, 0.006, 0.006), (0, -0.015, z), cr, 0.001, parent=g)
    box((0.006, 0.006, 0.08), (0.02, -0.015, 0.05), cr, 0.001, parent=g)

    def stick(parent, z):
        box((0.42, 0.034, 0.052), (0.21, 0, z), cr, 0.006, parent=parent)
        for i in range(4):
            q = 0.05 + i * 0.105
            me = bpy.data.meshes.new("stripe")
            h, w, t = 0.0262, 0.024, 0.0176
            pts = [(q - w - 0.013, -h), (q + w - 0.013, -h), (q + w + 0.013, h), (q - w + 0.013, h)]
            me.from_pydata([(a, -t, z + b) for a, b in pts] + [(a, t, z + b) for a, b in pts], [],
                           [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)])
            o = bpy.data.objects.new("stripe", me)
            bpy.context.collection.objects.link(o)
            finish(o, bk, 0, False, parent)

    base = empty(-0.21, 0, 0.304)
    base.parent = g
    stick(base, 0)
    arm = empty(-0.21, 0, 0.334, (0, -20, 0))
    arm.parent = g
    stick(arm, 0.028)


def books(x, y):
    g = empty(x, y, 0, (0, 0, -8))
    page = mat("page", "#FFFCF5", 0.9)
    z = 0
    for w, d, h, color, rot in ((0.46, 0.33, 0.07, BLACK, 0), (0.42, 0.31, 0.055, GHEE, 9), (0.44, 0.31, 0.08, CREAM3, -6)):
        b = empty(0, 0, z, (0, 0, rot))
        b.parent = g
        m = mat("cover" + color, color, 0.7)
        box((w, d, 0.01), (0, 0, 0.005), m, 0.004, parent=b)
        box((w, d, 0.01), (0, 0, h - 0.005), m, 0.004, parent=b)
        box((w, 0.012, h), (0, -d / 2 + 0.004, h / 2), m, 0.005, parent=b)
        box((w - 0.03, d - 0.03, h - 0.018), (0, 0.004, h / 2), page, 0.002, parent=b)
        z += h + 0.001
    return z


def megaphone(x, y, z):
    g = empty(x, y, z + 0.137, (0, 0, -28))
    cr, bk, gh = mat("cream", CREAM, 0.6), mat("black", BLACK, 0.5), mat("ghee", GHEE, 0.6)
    horn = [(0.03, 0.0), (0.05, 0.02), (0.056, 0.12), (0.075, 0.2), (0.105, 0.27), (0.136, 0.32), (0.132, 0.322), (0.1, 0.272), (0.068, 0.2), (0.03, 0.12), (0, 0.11)]
    lathe(horn, cr, at=(0.17, 0, 0), rot=(0, -90, 0), parent=g)
    lathe([(0.129, 0.315), (0.14, 0.315), (0.144, 0.326), (0.14, 0.337), (0.129, 0.337), (0.126, 0.326), (0.129, 0.315)], bk, at=(0.17, 0, 0), rot=(0, -90, 0), parent=g)
    lathe([(0, -0.05), (0.042, -0.05), (0.046, -0.04), (0.046, 0.012), (0, 0.012)], bk, at=(0.17, 0, 0), rot=(0, -90, 0), parent=g)
    lathe([(0.0565, 0.03), (0.06, 0.032), (0.063, 0.07), (0.0565, 0.072)], gh, at=(0.17, 0, 0), rot=(0, -90, 0), parent=g)
    tube([(0.08, 0, -0.05), (0.085, 0, -0.1), (0.1, 0, -0.132)], 0.02, bk, parent=g)


def studio():
    softbox(0.2, 0.3)
    top = books(-0.22, 0.05)
    megaphone(-0.2, 0.05, top)
    clapper(0.17, -0.22)


# ---------------------------------------------------------------- scene

def light(kind, at, target, energy, size):
    d = bpy.data.lights.new("l", "AREA")
    d.energy, d.size, d.color = energy, size, (1, 0.96, 0.9)
    o = bpy.data.objects.new("l", d)
    bpy.context.collection.objects.link(o)
    o.location = at
    o.rotation_euler = (Vector(target) - Vector(at)).to_track_quat("-Z", "Y").to_euler()


def render(name, out, samples):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    {"kitchen": kitchen, "studio": studio}[name]()

    bpy.ops.mesh.primitive_plane_add(size=12)
    floor = bpy.context.object
    floor.is_shadow_catcher = True

    light("AREA", (-2.4, -2.6, 3.6), (0, 0, 0.3), 170, 2.2)
    light("AREA", (2.8, -1.8, 2.0), (0, 0, 0.4), 45, 2.4)
    light("AREA", (0.5, 2.4, 2.8), (0, 0, 0.5), 60, 1.6)
    world = bpy.data.worlds.new("w")
    sc.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background") or world.node_tree.nodes.new("ShaderNodeBackground")
    bg.inputs[0].default_value = rgb("#F6D9CF")
    bg.inputs[1].default_value = 0.5

    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
    bpy.context.collection.objects.link(cam)
    cam.data.type, cam.data.ortho_scale = "ORTHO", SPAN
    tilt = 0.2
    look = Vector((0, 0, SPAN * 0.5 - 0.17))
    cam.location = look + Vector((0, -6 * math.cos(tilt), 6 * math.sin(tilt)))
    cam.rotation_euler = (math.pi / 2 - tilt, 0, 0)
    sc.camera = cam

    sc.render.engine = "CYCLES"
    sc.cycles.device, sc.cycles.samples, sc.cycles.use_denoising = "CPU", samples, True
    sc.cycles.film_transparent_glass = True
    sc.render.film_transparent = True
    sc.view_settings.view_transform = "Standard"
    sc.render.resolution_x = sc.render.resolution_y = SIZE if samples > 40 else SIZE // 2
    sc.render.image_settings.file_format, sc.render.image_settings.color_mode = "PNG", "RGBA"
    sc.render.filepath = f"{out}/{name}.png"
    bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    out = sys.argv[1]
    names = [sys.argv[2]] if len(sys.argv) > 2 and sys.argv[2] in ("kitchen", "studio") else ["kitchen", "studio"]
    samples = int(sys.argv[-1]) if sys.argv[-1].isdigit() else 160
    for name in names:
        render(name, out, samples)
