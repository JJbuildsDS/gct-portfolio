"""Founder 1, built in Blender following the Blender skills plugin
(arjun988/blender-skills): blender-director -> character-artist -> sculpting
(voxel remesh) -> retopology (quad remesh + shrinkwrap) -> hair-groom
(stylized solid curls) -> uv-workflow -> materials / stylized-style ->
rigging -> animation -> export-pipeline.

No Blender MCP server is reachable from the cloud container, so the plugin's
"no MCP" route is used: Blender Python run headless (bpy module).

Units: metres. Z up, the character faces -Y, +X is the character's left.
Landmarks come from the written reference analysis (REFERENCE.md); the sheet
images themselves are only placed as reference planes, never projected.

Usage: python founder1.py out.glb [--no-clips] [--blend out.blend]
"""
import sys
import math
import random

import bpy
import bmesh
from mathutils import Vector, Matrix, Quaternion, Euler
from mathutils.bvhtree import BVHTree

NAME = "Founder1"
HEIGHT = 1.25

PALETTE = {                       # from the reference analysis (sheet samples, lit values eased toward albedo)
    "skin": "#F0AC86", "stubble": "#B88C76", "lip": "#C9735A",
    "hair": "#2B1D1A", "brow": "#2E201D",
    "eye_white": "#F3EEE7", "iris": "#5A2E1E", "pupil": "#120C0B",
    "hoodie": "#262021", "hoodie_rib": "#2E2728", "tee": "#A8907E", "cord": "#1E1A1A",
    "trouser": "#BE9E80", "shoe": "#F4ECE2", "sole": "#EFE6DB", "lace": "#EDE5DA",
    "shades": "#111111",
}


# ------------------------------------------------------------------ helpers

def hex_rgba(h):
    h = h.lstrip("#")
    srgb = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    lin = [c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in srgb]
    return (*lin, 1.0)


def collection(name, parent=None):
    col = bpy.data.collections.new(name)
    (parent or bpy.context.scene.collection).children.link(col)
    return col


def link(obj, col):
    for c in obj.users_collection:
        c.objects.unlink(obj)
    col.objects.link(obj)
    return obj


def active(obj):
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj


def ellipsoid(center, radii, rot=(0, 0, 0), segs=32, rings=20):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=segs, ring_count=rings, radius=1.0)
    o = bpy.context.object
    o.scale = radii
    o.rotation_euler = Euler(rot)
    o.location = center
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    return o


def capsule(a, b, ra, rb, segs=24):
    """A tapered capsule from point a (radius ra) to point b (radius rb)."""
    a, b = Vector(a), Vector(b)
    d = b - a
    bpy.ops.mesh.primitive_cone_add(vertices=segs, radius1=ra, radius2=rb, depth=d.length)
    body = bpy.context.object
    body.rotation_mode = "QUATERNION"
    body.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(d.normalized())
    body.location = (a + b) / 2
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    ends = [ellipsoid(a, (ra, ra, ra), segs=segs, rings=12), ellipsoid(b, (rb, rb, rb), segs=segs, rings=12)]
    return join([body] + ends)


def torus(center, major, minor, rot=(0, 0, 0), scale=(1, 1, 1)):
    bpy.ops.mesh.primitive_torus_add(major_radius=major, minor_radius=minor, major_segments=32, minor_segments=12)
    o = bpy.context.object
    o.scale = scale
    o.rotation_euler = Euler(rot)
    o.location = center
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    return o


def box(center, size, bevel=0.01, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1.0)
    o = bpy.context.object
    o.scale = size
    o.rotation_euler = Euler(rot)
    o.location = center
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    if bevel:
        m = o.modifiers.new("bevel", "BEVEL")
        m.width = bevel
        m.segments = 4
        active(o)
        bpy.ops.object.modifier_apply(modifier=m.name)
    return o


def join(objs):
    objs = [o for o in objs if o is not None]
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.join()
    return bpy.context.object


def boolean(target, cutter, op="DIFFERENCE"):
    m = target.modifiers.new("bool", "BOOLEAN")
    m.operation = op
    m.object = cutter
    m.solver = "MANIFOLD" if "MANIFOLD" in [i.identifier for i in m.bl_rna.properties["solver"].enum_items] else "EXACT"
    active(target)
    bpy.ops.object.modifier_apply(modifier=m.name)
    bpy.data.objects.remove(cutter)


def mirror_x(obj):
    """Mirror modifier across X, applied (character-artist: build one side, mirror)."""
    m = obj.modifiers.new("mirror", "MIRROR")
    m.use_axis = (True, False, False)
    m.use_bisect_axis = (False, False, False)
    m.use_clip = False
    active(obj)
    bpy.ops.object.modifier_apply(modifier=m.name)
    return obj


def clean(obj):
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
    # drop closed voids left inside the solid (a fused ring can trap one) and specks
    islands, seen = [], set()
    for v in bm.verts:
        if v.index in seen:
            continue
        stack, comp = [v], []
        seen.add(v.index)
        while stack:
            a = stack.pop()
            comp.append(a)
            for e in a.link_edges:
                b = e.other_vert(a)
                if b.index not in seen:
                    seen.add(b.index)
                    stack.append(b)
        islands.append(comp)
    if len(islands) > 1:
        def box(c):
            xs = [p.co for p in c]
            return Vector([min(q[i] for q in xs) for i in range(3)]), Vector([max(q[i] for q in xs) for i in range(3)])
        boxes = [box(c) for c in islands]
        drop = []
        for i, c in enumerate(islands):
            lo, hi = boxes[i]
            inside = any(j != i and all(boxes[j][0][k] <= lo[k] and hi[k] <= boxes[j][1][k] for k in range(3))
                         and len(islands[j]) > len(c) for j in range(len(islands)))
            if inside or len(c) < 50:
                drop += c
        if drop:
            bmesh.ops.delete(bm, geom=drop, context="VERTS")
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(obj.data)
    bm.free()


def fuse(obj, voxel=0.003, smooth=6, smooth_factor=0.5):
    """sculpting skill: voxel remesh to fuse the blockout into one surface, then relax."""
    m = obj.modifiers.new("remesh", "REMESH")
    m.mode = "VOXEL"
    m.voxel_size = voxel
    m.adaptivity = 0.0
    active(obj)
    bpy.ops.object.modifier_apply(modifier=m.name)
    if smooth:
        s = obj.modifiers.new("smooth", "SMOOTH")
        s.iterations = smooth
        s.factor = smooth_factor
        bpy.ops.object.modifier_apply(modifier=s.name)
    clean(obj)
    return obj


def retopo(obj, faces, symmetric=True):
    """retopology skill: quad remesh (QuadriFlow) of the fused high-poly, then
    shrinkwrap back onto it so the silhouette is kept."""
    high = obj.copy()
    high.data = obj.data.copy()
    bpy.context.scene.collection.objects.link(high)
    active(obj)
    res = set()
    for attempt, (sym, seed) in enumerate(((symmetric, 3), (False, 5), (False, 11))):
        if attempt:
            # QuadriFlow wants a clean manifold: re-fuse without relaxing and try again
            m = obj.modifiers.new("remesh", "REMESH")
            m.mode = "VOXEL"
            m.voxel_size = 0.0025
            bpy.ops.object.modifier_apply(modifier=m.name)
            clean(obj)
        res = bpy.ops.object.quadriflow_remesh(target_faces=faces, use_mesh_symmetry=sym,
                                               use_preserve_sharp=False, use_preserve_boundary=False, seed=seed)
        if "FINISHED" in res:
            break
    if "FINISHED" not in res:
        # retopology skill's quick path: a voxel quad remesh sized for the target face count
        area = sum(p.area for p in high.data.polygons)
        m = obj.modifiers.new("remesh", "REMESH")
        m.mode = "VOXEL"
        m.voxel_size = math.sqrt(area / faces)
        bpy.ops.object.modifier_apply(modifier=m.name)
        clean(obj)
        print(f"{obj.name}: QuadriFlow refused, voxel quad remesh used ({len(obj.data.polygons)} faces)")
    sw = obj.modifiers.new("shrinkwrap", "SHRINKWRAP")
    sw.target = high
    sw.wrap_method = "NEAREST_SURFACEPOINT"
    bpy.ops.object.modifier_apply(modifier=sw.name)
    cs = obj.modifiers.new("relax", "CORRECTIVE_SMOOTH")
    cs.iterations = 3
    cs.use_only_smooth = True
    bpy.ops.object.modifier_apply(modifier=cs.name)
    sw = obj.modifiers.new("shrinkwrap", "SHRINKWRAP")
    sw.target = high
    sw.wrap_method = "NEAREST_SURFACEPOINT"
    bpy.ops.object.modifier_apply(modifier=sw.name)
    bpy.data.objects.remove(high)
    clean(obj)
    for p in obj.data.polygons:
        p.use_smooth = True
    return obj


def material(name, colour, roughness=0.8, vertex_colours=False):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = hex_rgba(colour)
    bsdf.inputs["Roughness"].default_value = roughness
    if "Specular IOR Level" in bsdf.inputs:
        bsdf.inputs["Specular IOR Level"].default_value = 0.3
    if vertex_colours:
        attr = mat.node_tree.nodes.new("ShaderNodeVertexColor")
        attr.layer_name = "Col"
        mat.node_tree.links.new(attr.outputs["Color"], bsdf.inputs["Base Color"])
    return mat


def assign(obj, mat):
    obj.data.materials.clear()
    obj.data.materials.append(mat)


def finish(obj, name, col):
    obj.name = name
    obj.data.name = name
    link(obj, col)
    for p in obj.data.polygons:
        p.use_smooth = True
    return obj


def surface_y(bvh, x, z, y_from=-0.6):
    """Front-most surface point of a mesh at (x, z), looking along +Y."""
    hit = bvh.ray_cast(Vector((x, y_from, z)), Vector((0, 1, 0)))
    return hit[0].y if hit[0] is not None else None


def bvh_of(obj):
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    bm.transform(obj.matrix_world)
    t = BVHTree.FromBMesh(bm)
    bm.free()
    return t


def tube(points, radius, name, bevel_res=4, cap=True):
    """A curve with a round bevel, converted to mesh (cords, brows, mouth)."""
    cu = bpy.data.curves.new(name, "CURVE")
    cu.dimensions = "3D"
    cu.bevel_depth = radius
    cu.bevel_resolution = bevel_res
    cu.use_fill_caps = cap
    sp = cu.splines.new("NURBS")
    sp.points.add(len(points) - 1)
    for p, q in zip(sp.points, points):
        r = q[3] if len(q) > 3 else 1.0
        p.co = (q[0], q[1], q[2], 1.0)
        p.radius = r
    sp.use_endpoint_u = True
    sp.order_u = min(4, len(points))
    sp.resolution_u = 8
    o = bpy.data.objects.new(name, cu)
    bpy.context.scene.collection.objects.link(o)
    active(o)
    bpy.ops.object.convert(target="MESH")
    return bpy.context.object


# ------------------------------------------------------------------ the parts

def build_head(cols):
    """character-artist: head blockout (cranium, face, jaw, chin, nose, ears, neck),
    eye sockets carved, fused, quad retopo."""
    parts = [
        ellipsoid((0, -0.026, 1.075), (0.110, 0.118, 0.128)),         # cranium
        ellipsoid((0, -0.050, 0.998), (0.098, 0.082, 0.080)),         # cheeks and jaw: full but tapering to the chin
        ellipsoid((0, -0.100, 0.945), (0.046, 0.040, 0.036)),         # chin
        ellipsoid((0, -0.148, 1.012), (0.027, 0.024, 0.022)),         # nose ball, compact
        ellipsoid((0, -0.136, 1.031), (0.014, 0.016, 0.028)),         # nose bridge
        ellipsoid((0.019, -0.136, 1.004), (0.012, 0.013, 0.011)),     # nose wing
        ellipsoid((-0.019, -0.136, 1.004), (0.012, 0.013, 0.011)),
        ellipsoid((0.114, 0.024, 1.026), (0.014, 0.024, 0.036), rot=(0, 0, math.radians(-8))),   # ears, tucked in
        ellipsoid((-0.114, 0.024, 1.026), (0.014, 0.024, 0.036), rot=(0, 0, math.radians(8))),
        capsule((0, 0.002, 0.83), (0, -0.005, 0.95), 0.062, 0.062),   # neck
    ]
    head = join(parts)
    for x in (-0.045, 0.045):                                         # eye sockets
        boolean(head, ellipsoid((x, -0.102, 1.051), (0.033, 0.033, 0.033)))
    fuse(head, voxel=0.0025, smooth=8)
    retopo(head, 7000)
    return finish(head, f"SM_Char_{NAME}_Head", cols["body"])


def build_eyes(cols):
    """Eyeballs in the sockets: white ball, iris, pupil and catch-light, split by material."""
    mats = [material("MAT_Eye_White", PALETTE["eye_white"], 0.25),
            material("MAT_Eye_Iris", PALETTE["iris"], 0.2),
            material("MAT_Eye_Pupil", PALETTE["pupil"], 0.15)]
    eyes = []
    for x in (-0.045, 0.045):
        c = Vector((x, -0.102, 1.051))
        e = ellipsoid(c, (0.0295, 0.0295, 0.0295), segs=72, rings=48)
        for m in mats:
            e.data.materials.append(m)
        look = Vector((0.0, -1.0, 0.0))
        for p in e.data.polygons:
            n = (p.center - c).normalized()
            ang = math.degrees(n.angle(look))
            p.material_index = 2 if ang < 23 else (1 if ang < 52 else 0)   # the sheet's big brown irises
        eyes.append(e)
        hl = ellipsoid(c + Vector((-0.009, -0.0275, 0.010)), (0.0045, 0.002, 0.0045), segs=12, rings=8)
        hl.data.materials.append(mats[0])
        eyes.append(hl)
    obj = join(eyes)
    return finish(obj, f"SM_Char_{NAME}_Eyes", cols["body"])


def build_face_details(head, cols):
    """Brows (stylized solid shapes) and the smile line, laid onto the face."""
    bvh = bvh_of(head)
    out = []
    for side in (-1, 1):
        pts = []
        for x, z, r in ((0.016, 1.080, 0.8), (0.035, 1.093, 1.0), (0.058, 1.097, 1.0), (0.080, 1.090, 0.9), (0.095, 1.076, 0.6)):
            y = surface_y(bvh, side * x, z)
            pts.append((side * x, y - 0.004, z, r))
        brow = tube(pts, 0.012, "brow")
        active(brow)
        bpy.ops.object.origin_set(type="ORIGIN_GEOMETRY", center="BOUNDS")
        brow.scale = (1, 0.55, 1)
        bpy.ops.object.transform_apply(location=True, scale=True)
        # flatten against the face: pull the brow back so it reads as painted-on thickness
        out.append(brow)
    brows = join(out)
    assign(brows, material("MAT_Hair_Brow", PALETTE["brow"], 0.8))
    finish(brows, f"SM_Char_{NAME}_Brows", cols["body"])
    pts = []
    for x, z, r in ((-0.054, 0.989, 0.6), (-0.030, 0.977, 1.0), (0.0, 0.973, 1.1), (0.030, 0.977, 1.0), (0.054, 0.989, 0.6)):
        pts.append((x, surface_y(bvh, x, z) - 0.001, z, r))
    mouth = tube(pts, 0.0042, "mouth")
    assign(mouth, material("MAT_Skin_Lip", PALETTE["lip"], 0.5))
    finish(mouth, f"SM_Char_{NAME}_Mouth", cols["body"])
    return brows, mouth


def paint_stubble(head):
    """hand-painted-style: stubble and cheek warmth painted as vertex colour on the skin."""
    me = head.data
    if not me.color_attributes.get("Col"):
        me.color_attributes.new("Col", "BYTE_COLOR", "CORNER")
    attr = me.color_attributes["Col"]
    skin = Vector(hex_rgba(PALETTE["skin"])[:3])
    stub = Vector(hex_rgba(PALETTE["stubble"])[:3])
    for poly in me.polygons:
        for li in poly.loop_indices:
            v = me.vertices[me.loops[li].vertex_index].co
            # below the nose, in front of the ears: jaw, chin and upper lip
            band = max(0.0, min(1.0, (0.996 - v.z) / 0.02)) * max(0.0, min(1.0, (-v.y - 0.02) / 0.04))
            band *= max(0.0, min(1.0, (0.93 - v.z) / -0.012 + 1.0)) if v.z < 0.93 else 1.0
            lip_gap = math.exp(-((v.z - 0.975) / 0.006) ** 2) * math.exp(-(v.x / 0.05) ** 2)
            k = 0.75 * band * (1.0 - 0.7 * lip_gap)
            c = skin.lerp(stub, k)
            attr.data[li].color = (c.x, c.y, c.z, 1.0)


def build_hands(cols):
    """Forearm (sleeve pushed up) and a relaxed hand, palm toward the thigh. Left side, mirrored."""
    parts = [
        capsule((0.280, 0.025, 0.585), (0.302, 0.008, 0.498), 0.031, 0.027),        # forearm
        ellipsoid((0.308, -0.004, 0.455), (0.028, 0.044, 0.050)),                     # palm
    ]
    for i, y in enumerate((-0.034, -0.012, 0.010, 0.030)):                            # fingers, curled forward
        top = Vector((0.309, y, 0.418))
        mid = Vector((0.305, y - 0.012, 0.386))
        tip = Vector((0.299, y - 0.030, 0.372 + 0.006 * (i in (0, 3))))     # curled forward
        r = 0.0125 if i in (1, 2) else 0.0115
        parts += [capsule(top, mid, r, r * 0.95, segs=12), capsule(mid, tip, r * 0.95, r * 0.85, segs=12)]
    parts.append(capsule((0.295, -0.040, 0.470), (0.293, -0.055, 0.425), 0.013, 0.011, segs=12))   # thumb
    hand = join(parts)
    hand.data.transform(Matrix.Translation((0.308, 0.0, 0.45)) @ Matrix.Scale(1.15, 4) @ Matrix.Translation((-0.308, 0.0, -0.45)))
    hand.data.transform(Matrix.Translation((0.004, 0.0, -0.012)))
    fuse(hand, voxel=0.0018, smooth=3)
    mirror_x(hand)
    retopo(hand, 3000)
    return finish(hand, f"SM_Char_{NAME}_Hands", cols["body"])


def build_hoodie(cols):
    """character-artist clothing: the hoodie as its own mesh. Chunky body, puffy
    sleeves pushed up into bunched rolls, hood around the neck, ribbed hem."""
    parts = [
        ellipsoid((0, 0.010, 0.730), (0.186, 0.130, 0.160)),          # chest and back
        ellipsoid((0, 0.004, 0.600), (0.205, 0.140, 0.140)),          # belly
        ellipsoid((0, 0.004, 0.530), (0.202, 0.140, 0.070)),          # down to the hem
        ellipsoid((0.160, 0.012, 0.808), (0.070, 0.080, 0.065)),      # shoulders
        ellipsoid((-0.160, 0.012, 0.808), (0.070, 0.080, 0.065)),
        torus((0, 0.004, 0.478), 0.162, 0.024, scale=(1.13, 0.84, 1.0)),   # hem band
        torus((0, 0.018, 0.836), 0.088, 0.036, rot=(math.radians(-30), 0, 0), scale=(1.15, 1.05, 1.0)),  # hood around the neck
        ellipsoid((0.100, 0.030, 0.882), (0.050, 0.070, 0.060)),      # the hood bunched at the sides of the neck
        ellipsoid((-0.100, 0.030, 0.882), (0.050, 0.070, 0.060)),
        ellipsoid((0, 0.135, 0.868), (0.115, 0.054, 0.095)),          # hood lying on the back
    ]
    for side in (1, -1):
        sh = Vector((side * 0.188, 0.02, 0.815))
        el = Vector((side * 0.262, 0.035, 0.665))
        parts.append(capsule(sh, el, 0.062, 0.064))                   # upper sleeve
        for i, z in enumerate((0.680, 0.650, 0.620, 0.592, 0.568)):  # bunched, pushed-up sleeve, widest at the elbow
            t = (0.680 - z) / 0.112
            c = Vector((side * (0.256 + 0.016 * t), 0.035 - 0.01 * t, z))
            parts.append(torus(c, 0.052 - 0.012 * t + 0.012 * math.sin(math.pi * t), 0.026, rot=(0, side * math.radians(12), 0)))
    hoodie = join(parts)
    # open the neck so the head and neck come through
    boolean(hoodie, capsule((0, -0.005, 0.80), (0, -0.01, 1.0), 0.064, 0.066))
    boolean(hoodie, box((0, -0.125, 0.912), (0.10, 0.11, 0.10), bevel=0.004, rot=(0, math.radians(45), 0)))   # the V where the hood crosses
    fuse(hoodie, voxel=0.003, smooth=6)
    retopo(hoodie, 9000)
    return finish(hoodie, f"SM_Char_{NAME}_Cloth_Hoodie", cols["cloth"])


def build_hoodie_details(hoodie, cols):
    """Kangaroo pocket, drawstrings with tips, and the grey tee at the V of the hood."""
    bvh = bvh_of(hoodie)
    # pocket: a grid laid on the belly, solidified
    bpy.ops.mesh.primitive_grid_add(x_subdivisions=24, y_subdivisions=12, size=1.0)
    pk = bpy.context.object
    for v in pk.data.vertices:
        u, w = v.co.x + 0.5, v.co.y + 0.5              # 0..1 across, 0..1 up
        z = 0.478 + w * 0.150
        half = 0.112 + 0.030 * w                      # wider at the top
        x = (u - 0.5) * 2 * half
        y = surface_y(bvh, x, z)
        v.co = Vector((x, (y if y is not None else -0.15) - 0.003, z))
    so = pk.modifiers.new("solid", "SOLIDIFY")
    so.thickness = 0.006
    so.offset = -1
    active(pk)
    bpy.ops.object.modifier_apply(modifier=so.name)
    bv = pk.modifiers.new("bevel", "BEVEL")
    bv.width = 0.002
    bv.segments = 2
    bpy.ops.object.modifier_apply(modifier=bv.name)
    assign(pk, material("MAT_Fabric_Hoodie_Pocket", PALETTE["hoodie_rib"], 0.95))
    finish(pk, f"SM_Char_{NAME}_Cloth_HoodiePocket", cols["cloth"])

    cords = []
    for side in (-1, 1):
        x0 = side * 0.040
        pts = []
        for z in (0.850, 0.820, 0.780, 0.740, 0.712):
            y = surface_y(bvh, x0 - side * 0.004 * (0.85 - z) / 0.14, z)
            pts.append((x0, (y if y is not None else -0.13) - 0.007, z, 1.0))
        cords.append(tube(pts, 0.0055, "cord"))
        tip = capsule((x0, pts[-1][1] - 0.001, 0.716), (x0, pts[-1][1] - 0.002, 0.690), 0.0075, 0.0075, segs=12)
        cords.append(tip)
    cord = join(cords)
    assign(cord, material("MAT_Fabric_Cord", PALETTE["cord"], 0.85))
    finish(cord, f"SM_Char_{NAME}_Cloth_HoodieCords", cols["cloth"])

    tee = ellipsoid((0, -0.066, 0.842), (0.026, 0.010, 0.016))
    assign(tee, material("MAT_Fabric_Tee", PALETTE["tee"], 0.9))
    finish(tee, f"SM_Char_{NAME}_Cloth_Tee", cols["cloth"])


def build_trousers(cols):
    """Wide, straight khaki trousers that break over the shoes."""
    parts = [ellipsoid((0, 0.0, 0.445), (0.178, 0.130, 0.075))]       # seat, under the hoodie hem
    for side in (1, -1):
        hip = Vector((side * 0.088, 0.005, 0.420))
        knee = Vector((side * 0.104, -0.002, 0.255))
        foot = Vector((side * 0.150, 0.000, 0.085))
        for a, b, ra, rb in ((hip, knee, 0.090, 0.084), (knee, foot, 0.084, 0.080)):
            seg = capsule(a, b, ra, rb, segs=28)
            # trousers are deeper than wide (side view): stretch along Y about the leg line
            for v in seg.data.vertices:
                v.co.y = (v.co.y - a.y) * 1.18 + a.y
            parts.append(seg)
    tr = join(parts)
    # cut the hems flat just above the floor
    boolean(tr, box((0, 0, -0.5 + 0.072), (1.0, 1.0, 1.0), bevel=0))
    fuse(tr, voxel=0.003, smooth=5)
    retopo(tr, 6000)
    return finish(tr, f"SM_Char_{NAME}_Cloth_Trousers", cols["cloth"])


def build_shoes(cols):
    """prop-artist: white trainers, toes turned out, with a sole and laces."""
    uppers, soles, laces = [], [], []
    for side in (1, -1):
        yaw = side * math.radians(14)
        at = Vector((side * 0.168, -0.028, 0.0))
        rot = Matrix.Rotation(yaw, 4, "Z")
        place = lambda o: (o.data.transform(Matrix.Translation(at) @ rot), o)[1]
        up = join([
            ellipsoid((0, -0.012, 0.060), (0.058, 0.138, 0.052)),
            ellipsoid((0, -0.092, 0.042), (0.056, 0.066, 0.038)),     # toe box
            ellipsoid((0, 0.078, 0.070), (0.052, 0.062, 0.054)),      # heel and collar
        ])
        boolean(up, box((0, 0, -0.5 + 0.022), (1, 1, 1), bevel=0))
        fuse(up, voxel=0.0025, smooth=4)
        place(up)
        uppers.append(up)
        so = box((0, -0.008, 0.013), (0.110, 0.298, 0.026), bevel=0.012)
        place(so)
        soles.append(so)
        for i in range(4):
            y = -0.065 + i * 0.026
            lc = capsule((-0.026, y, 0.096 - i * 0.002), (0.026, y + 0.004, 0.096 - i * 0.002), 0.0045, 0.0045, segs=8)
            place(lc)
            laces.append(lc)
    shoes = join(uppers)
    retopo(shoes, 2400)
    assign(shoes, material("MAT_Leather_Shoe_White", PALETTE["shoe"], 0.55))
    finish(shoes, f"SM_Char_{NAME}_Shoes", cols["cloth"])
    sole = join(soles)
    assign(sole, material("MAT_Rubber_Sole", PALETTE["sole"], 0.7))
    finish(sole, f"SM_Char_{NAME}_ShoeSoles", cols["cloth"])
    lace = join(laces)
    assign(lace, material("MAT_Fabric_Lace", PALETTE["lace"], 0.8))
    finish(lace, f"SM_Char_{NAME}_ShoeLaces", cols["cloth"])
    return shoes


def build_hair(head, cols):
    """hair-groom, stylized path: a solid hair mass (flow regions: top, sides,
    back, sideburns) covered in solid curl clumps on the top and crown, short at
    the sides and nape as on the sheet."""
    cap = join([
        ellipsoid((0, -0.004, 1.155), (0.136, 0.138, 0.078)),         # top mass, wider than the face
        ellipsoid((0, 0.020, 1.080), (0.114, 0.114, 0.118)),          # back and sides, short
        ellipsoid((0.104, -0.030, 1.080), (0.012, 0.034, 0.042)),     # sideburns, flush at the temples
        ellipsoid((-0.104, -0.030, 1.080), (0.012, 0.034, 0.042)),
    ])
    # keep the face clear: nothing in front of the hairline below the top mass
    boolean(cap, ellipsoid((0, -0.215, 1.028), (0.095, 0.170, 0.108)))   # forehead: a rounded hairline, lower at the temples
    boolean(cap, ellipsoid((0, -0.150, 0.960), (0.150, 0.110, 0.100)))   # face and cheeks stay clear
    fuse(cap, voxel=0.003, smooth=4)
    bvh = bvh_of(cap)
    rng = random.Random(7)
    curls = []
    # sample the top and crown, in rings, as clumps of ringlets
    tries = 0
    pts = []
    while len(pts) < 300 and tries < 30000:
        tries += 1
        u = rng.uniform(-1, 1)
        th = rng.uniform(0, 2 * math.pi)
        d = Vector((math.sqrt(1 - u * u) * math.cos(th), math.sqrt(1 - u * u) * math.sin(th), u))
        if d.z < -0.05:
            continue
        origin = Vector((0, -0.005, 1.10)) + d * 0.4
        hit = bvh.ray_cast(origin, -d)
        if hit[0] is None:
            continue
        p, n = hit[0], hit[1]
        if p.y < -0.07:
            floor = 1.135                               # curls stay above a clean hairline, the forehead stays clear
        elif p.y < 0.03:
            floor = 1.085 if abs(p.x) > 0.075 else 1.14  # curls down the sides to the temples
        else:
            floor = 1.045                               # crown and back; the nape stays short
        if p.z < floor:
            continue
        if any((p - q).length < 0.019 for q in pts):
            continue
        pts.append(p.copy())
        r = rng.uniform(0.010, 0.0145)
        c = p + n * r * 0.55
        tor = torus(c, r, r * 0.62, rot=(rng.uniform(0, 6.28), rng.uniform(0, 6.28), rng.uniform(0, 6.28)))
        curls.append(tor)
    hair = join([cap] + curls)
    fuse(hair, voxel=0.0022, smooth=1, smooth_factor=0.3)
    dec = hair.modifiers.new("decimate", "DECIMATE")
    dec.ratio = min(1.0, 11000 / max(1, len(hair.data.polygons)))
    active(hair)
    bpy.ops.object.modifier_apply(modifier=dec.name)
    assign(hair, material("MAT_Hair_Curly", PALETTE["hair"], 0.75))
    return finish(hair, f"SM_Char_{NAME}_Hair", cols["hair"]), len(curls)


def build_shades(cols):
    """prop-artist: the rooster's flat-top black shades, a separate prop, hidden by the site on load."""
    lens = []
    for side in (-1, 1):
        bpy.ops.mesh.primitive_circle_add(vertices=40, radius=1.0, fill_type="NGON")
        o = bpy.context.object
        for v in o.data.vertices:
            x, z = v.co.x, v.co.y
            z = min(z, 0.62)                           # flat top
            v.co = Vector((x * 0.040, 0.0, z * 0.030))
        o.location = (side * 0.047, -0.150, 1.050)
        o.rotation_euler = (0, 0, side * math.radians(-6))
        bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
        so = o.modifiers.new("solid", "SOLIDIFY")
        so.thickness = 0.005
        active(o)
        bpy.ops.object.modifier_apply(modifier=so.name)
        lens.append(o)
    bar = box((0, -0.153, 1.0665), (0.19, 0.006, 0.007), bevel=0.002)
    arms = [box((s * 0.104, -0.085, 1.064), (0.005, 0.135, 0.006), bevel=0.0015, rot=(0, 0, s * math.radians(-4))) for s in (-1, 1)]
    shades = join(lens + [bar] + arms)
    assign(shades, material("MAT_Plastic_Shades", PALETTE["shades"], 0.25))
    return finish(shades, f"SM_Char_{NAME}_Sunglasses", cols["props"])


# ------------------------------------------------------------------ rig (rigging skill)

BONES = [  # name, head, tail, parent  (plugin humanoid rig: root, spine_01..03, neck, head, clavicle, arm, leg)
    ("root", (0, 0, 0), (0, 0.10, 0), None),
    ("pelvis", (0, 0.0, 0.43), (0, 0.0, 0.50), "root"),
    ("spine_01", (0, 0.0, 0.50), (0, 0.004, 0.60), "pelvis"),
    ("spine_02", (0, 0.004, 0.60), (0, 0.010, 0.70), "spine_01"),
    ("spine_03", (0, 0.010, 0.70), (0, 0.010, 0.84), "spine_02"),
    ("neck", (0, 0.010, 0.84), (0, -0.002, 0.93), "spine_03"),
    ("head", (0, -0.002, 0.93), (0, -0.002, 1.20), "neck"),
    ("L_clavicle", (0.03, 0.010, 0.80), (0.175, 0.020, 0.815), "spine_03"),
    ("L_arm_upper", (0.175, 0.020, 0.815), (0.255, 0.040, 0.655), "L_clavicle"),
    ("L_arm_lower", (0.255, 0.040, 0.655), (0.302, 0.006, 0.495), "L_arm_upper"),
    ("L_hand", (0.302, 0.006, 0.495), (0.304, -0.010, 0.380), "L_arm_lower"),
    ("L_leg_upper", (0.088, 0.0, 0.415), (0.104, 0.0, 0.245), "pelvis"),
    ("L_leg_lower", (0.104, 0.0, 0.245), (0.120, 0.012, 0.070), "L_leg_upper"),
    ("L_foot", (0.120, 0.012, 0.070), (0.150, -0.090, 0.025), "L_leg_lower"),
    ("L_toe", (0.150, -0.090, 0.025), (0.165, -0.150, 0.025), "L_foot"),
]


def build_rig(cols):
    arm_data = bpy.data.armatures.new(f"ARM_{NAME}")
    arm = bpy.data.objects.new(f"ARM_{NAME}", arm_data)
    cols["rig"].objects.link(arm)
    active(arm)
    bpy.ops.object.mode_set(mode="EDIT")
    eb = arm_data.edit_bones
    spec = list(BONES)
    for name, h, t, parent in BONES:
        if name.startswith("L_"):
            m = lambda p: (-p[0], p[1], p[2])
            spec.append((name.replace("L_", "R_"), m(h), m(t), parent.replace("L_", "R_") if parent.startswith("L_") else parent))
    for name, h, t, parent in spec:
        b = eb.new(name)
        b.head, b.tail = Vector(h), Vector(t)
        b.roll = 0.0
        if parent:
            b.parent = eb[parent]
            b.use_connect = (Vector(eb[parent].tail) - b.head).length < 1e-5 and parent not in ("root",)
        b.use_deform = name != "root"
    bpy.ops.object.mode_set(mode="OBJECT")
    return arm


def bind(mesh, arm, rigid=None):
    """rigging skill: automatic weights as a start, then normalise, smooth and limit to 4."""
    if rigid:
        for b in arm.data.bones:
            if b.use_deform:
                mesh.vertex_groups.new(name=b.name)
        g = mesh.vertex_groups[rigid]
        g.add(list(range(len(mesh.data.vertices))), 1.0, "REPLACE")
        mesh.parent = arm
        mod = mesh.modifiers.new("armature", "ARMATURE")
        mod.object = arm
        return
    bpy.ops.object.select_all(action="DESELECT")
    mesh.select_set(True)
    arm.select_set(True)
    bpy.context.view_layer.objects.active = arm
    bpy.ops.object.parent_set(type="ARMATURE_AUTO")
    active(mesh)
    bpy.ops.object.mode_set(mode="WEIGHT_PAINT")
    bpy.ops.object.vertex_group_smooth(group_select_mode="ALL", factor=0.5, repeat=2)
    bpy.ops.object.vertex_group_limit_total(group_select_mode="ALL", limit=4)
    bpy.ops.object.vertex_group_normalize_all(lock_active=False)
    bpy.ops.object.mode_set(mode="OBJECT")
    empty = [v.index for v in mesh.data.vertices if not v.groups or sum(g.weight for g in v.groups) < 1e-4]
    return len(empty)


# ------------------------------------------------------------------ build

def build(out, clips=True, blend=None):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.unit_settings.system = "METRIC"
    sc.render.fps = 30
    root = collection(f"COL_{NAME}")
    cols = {k: collection(f"COL_{NAME}_{v}", root) for k, v in
            (("body", "Body"), ("cloth", "Cloth"), ("hair", "Hair"), ("props", "Props"), ("rig", "Rig"))}
    log = {}
    head = build_head(cols)
    assign(head, material("MAT_Skin", PALETTE["skin"], 0.55, vertex_colours=True))
    paint_stubble(head)
    eyes = build_eyes(cols)
    brows, mouth = build_face_details(head, cols)
    hands = build_hands(cols)
    assign(hands, head.data.materials[0])
    me = hands.data
    me.color_attributes.new("Col", "BYTE_COLOR", "CORNER")
    for d in me.color_attributes["Col"].data:
        d.color = hex_rgba(PALETTE["skin"])
    hoodie = build_hoodie(cols)
    assign(hoodie, material("MAT_Fabric_Hoodie", PALETTE["hoodie"], 0.95))
    build_hoodie_details(hoodie, cols)
    trousers = build_trousers(cols)
    assign(trousers, material("MAT_Fabric_Trousers", PALETTE["trouser"], 0.9))
    build_shoes(cols)
    hair, n_curls = build_hair(head, cols)
    log["curls"] = n_curls
    shades = build_shades(cols)

    # uv-workflow: an unwrap per mesh so textures can be added later without rework
    for o in list(cols["body"].objects) + list(cols["cloth"].objects) + list(cols["hair"].objects):
        active(o)
        bpy.ops.object.mode_set(mode="EDIT")
        bpy.ops.mesh.select_all(action="SELECT")
        bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=0.01)
        bpy.ops.object.mode_set(mode="OBJECT")

    arm = build_rig(cols)
    rigid_head = (eyes, bpy.data.objects[f"SM_Char_{NAME}_Brows"], bpy.data.objects[f"SM_Char_{NAME}_Mouth"], hair, shades)
    for o in rigid_head:
        bind(o, arm, rigid="head")
    for o in list(cols["body"].objects) + list(cols["cloth"].objects):
        if o in rigid_head or o.parent == arm:
            continue
        missing = bind(o, arm)
        log[o.name] = f"auto weights, {missing} unweighted"
    if clips:
        import founder1_clips
        log["clips"] = founder1_clips.add_all(arm)
    tris = {}
    for o in bpy.data.objects:
        if o.type == "MESH":
            tris[o.name] = sum(len(p.vertices) - 2 for p in o.data.polygons)
    log["tris"] = tris
    log["total_tris"] = sum(tris.values())
    if blend:
        bpy.ops.wm.save_as_mainfile(filepath=blend)
    # export-pipeline: GLB, +Y up, modifiers applied, rig and actions
    bpy.ops.export_scene.gltf(filepath=out, export_format="GLB", export_yup=True, export_apply=True,
                              export_animations=clips, export_animation_mode="ACTIONS",
                              export_skins=True, export_morph=False, export_vertex_color="ACTIVE",
                              export_all_vertex_colors=False)
    return log


if __name__ == "__main__":
    args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else sys.argv[1:]
    sys.path.insert(0, __file__.rsplit("/", 1)[0])
    blend = None
    if "--blend" in args:
        blend = args[args.index("--blend") + 1]
        del args[args.index("--blend"):args.index("--blend") + 2]
    clips = "--no-clips" not in args
    args = [a for a in args if not a.startswith("--")]
    import json
    print(json.dumps(build(args[0], clips=clips, blend=blend), indent=1))
