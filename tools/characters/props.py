"""Eyewear builders. Every pair is its own mesh so the site can show or hide it."""
import bpy
import bmesh
import numpy as np
from mathutils import Vector


def lens_outline(shape, width, height, points=40):
    """Closed outline in the x/z plane, centred on the lens, counter-clockwise."""
    hw, hh = width / 2.0, height / 2.0
    if shape == "round":
        angles = np.linspace(0, 2 * np.pi, points, endpoint=False)
        return [(hw * np.cos(a), hh * np.sin(a)) for a in angles]
    if shape == "half":  # flat top, rounded bottom
        corner = min(hw, hh) * 0.18
        pts = []
        angles = np.linspace(np.pi, 2 * np.pi, points)
        for a in angles:  # bottom arc, a superellipse so the sides stay full
            c, s = np.cos(a), np.sin(a)
            x = hw * np.sign(c) * abs(c) ** 0.9
            z = hh - (2 * hh) * abs(s)
            pts.append((x, z))
        pts.append((hw, hh - corner * 0.2))
        pts.append((hw - corner, hh))
        pts.append((-hw + corner, hh))
        pts.append((-hw, hh - corner * 0.2))
        return pts
    if shape == "soft_rect":  # rounded rectangle, a little narrower at the bottom
        pts = []
        angles = np.linspace(0, 2 * np.pi, points, endpoint=False)
        for a in angles:
            c, s = np.cos(a), np.sin(a)
            x = hw * np.sign(c) * abs(c) ** 0.45
            z = hh * np.sign(s) * abs(s) ** 0.5
            if z < 0:
                x *= 0.9
            pts.append((x, z))
        return pts
    raise ValueError(shape)


def _bend(co, radius):
    """Wrap a point around a vertical cylinder so eyewear follows the face."""
    if not radius:
        return co
    x, y, z = co
    r = radius - y
    angle = x / radius
    return Vector((r * np.sin(angle), radius - r * np.cos(angle), z))


def _slab(bm, outline, centre_x, y_front, thickness, inset=0.0):
    front, back = [], []
    cx = sum(p[0] for p in outline) / len(outline)
    cz = sum(p[1] for p in outline) / len(outline)
    for x, z in outline:
        if inset:
            dx, dz = x - cx, z - cz
            length = max((dx * dx + dz * dz) ** 0.5, 1e-9)
            x, z = x - dx / length * inset, z - dz / length * inset
        front.append(bm.verts.new((centre_x + x, y_front, z)))
        back.append(bm.verts.new((centre_x + x, y_front + thickness, z)))
    n = len(outline)
    bm.faces.new(front)
    bm.faces.new(list(reversed(back)))
    for i in range(n):
        j = (i + 1) % n
        bm.faces.new((front[j], front[i], back[i], back[j]))


def _ring(bm, outline, centre_x, y_front, thickness, rim):
    """A frame rim: the outline as a tube with a rectangular section."""
    cx = sum(p[0] for p in outline) / len(outline)
    cz = sum(p[1] for p in outline) / len(outline)
    loops = []
    for x, z in outline:
        dx, dz = x - cx, z - cz
        length = max((dx * dx + dz * dz) ** 0.5, 1e-9)
        ox, oz = x + dx / length * rim, z + dz / length * rim
        loops.append((
            bm.verts.new((centre_x + ox, y_front, oz)),
            bm.verts.new((centre_x + x, y_front, z)),
            bm.verts.new((centre_x + x, y_front + thickness, z)),
            bm.verts.new((centre_x + ox, y_front + thickness, oz)),
        ))
    n = len(loops)
    for i in range(n):
        a, b = loops[i], loops[(i + 1) % n]
        for k in range(4):
            m = (k + 1) % 4
            bm.faces.new((a[k], b[k], b[m], a[m]))


def _tube(bm, path, radius, sides=8, flatten=1.0):
    """Sweep a round section along a list of points. flatten squeezes it sideways."""
    rings = []
    count = len(path)
    for i, point in enumerate(path):
        p = Vector(point)
        ahead = Vector(path[min(i + 1, count - 1)]) - Vector(path[max(i - 1, 0)])
        ahead.normalize()
        side = ahead.cross(Vector((1, 0, 0)))
        if side.length < 1e-4:
            side = ahead.cross(Vector((0, 0, 1)))
        side.normalize()
        up = side.cross(ahead).normalized()
        ring = []
        for s in range(sides):
            a = 2 * np.pi * s / sides
            ring.append(bm.verts.new(p + side * np.cos(a) * radius + up * np.sin(a) * radius * flatten))
        rings.append(ring)
    for a, b in zip(rings[:-1], rings[1:]):
        for s in range(sides):
            t = (s + 1) % sides
            bm.faces.new((a[s], a[t], b[t], b[s]))
    bm.faces.new(list(reversed(rings[0])))
    bm.faces.new(rings[-1])


def make_glasses(name, *, shape, lens_width, lens_height, gap, centre, wrap_radius,
                 lens_material, frame_material, lens_thickness=0.01, rim=0.0,
                 bar=None, arm_length=0.2, arm_radius=0.008, arm_drop=0.05,
                 arm_spread=0.0, bevel=0.0025, uv_scale=8.0):
    """Build one pair of glasses facing -y.

    centre is the point between the lenses on their front face. Lenses sit at
    x = +/-(gap + lens_width) / 2. rim > 0 adds a frame ring round each lens,
    bar = (height, thickness) adds a straight brow bar, as on flat-top shades.
    Returns (frame_object_or_None, lens_object_or_None).
    """
    outline = lens_outline(shape, lens_width, lens_height)
    offset = (gap + lens_width) / 2.0
    hw, hh = lens_width / 2.0, lens_height / 2.0
    objects = []

    def finish(bm, suffix, material):
        for v in bm.verts:
            v.co = _bend(v.co, wrap_radius) + Vector(centre)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        uv = bm.loops.layers.uv.new("UVMap")  # flat projection, enough for a small pattern
        for face in bm.faces:
            for loop in face.loops:
                co = loop.vert.co
                loop[uv].uv = ((co.x + co.y * 0.7) * uv_scale, co.z * uv_scale)
        mesh = bpy.data.meshes.new(name + suffix)
        bm.to_mesh(mesh)
        bm.free()
        obj = bpy.data.objects.new(name + suffix, mesh)
        bpy.context.scene.collection.objects.link(obj)
        if bevel:
            mod = obj.modifiers.new("bevel", "BEVEL")
            mod.width = bevel
            mod.segments = 2
            mod.limit_method = "ANGLE"
            mod.angle_limit = np.radians(50)
            bpy.context.view_layer.objects.active = obj
            bpy.ops.object.modifier_apply(modifier=mod.name)
        for poly in obj.data.polygons:
            poly.use_smooth = True
        obj.data.materials.append(material)
        return obj

    lens_obj = None
    if lens_material is not None:
        lens_bm = bmesh.new()
        for side in (-1, 1):
            mirrored = outline if side > 0 else [(-x, z) for x, z in reversed(outline)]
            _slab(lens_bm, mirrored, side * offset, 0.0 if not rim else lens_thickness * 0.25,
                  lens_thickness if not rim else lens_thickness * 0.5)
        lens_obj = finish(lens_bm, "_Lenses", lens_material)

    frame_bm = bmesh.new()
    if rim:
        for side in (-1, 1):
            mirrored = outline if side > 0 else [(-x, z) for x, z in reversed(outline)]
            _ring(frame_bm, mirrored, side * offset, 0.0, lens_thickness, rim)
        bridge_z = hh * 0.35
        _tube(frame_bm, [(-gap / 2 - rim * 0.5, lens_thickness / 2, bridge_z),
                         (0, lens_thickness / 2 - gap * 0.08, bridge_z + gap * 0.12),
                         (gap / 2 + rim * 0.5, lens_thickness / 2, bridge_z)], max(rim * 0.55, arm_radius), sides=6)
    if bar:
        bar_height, bar_thickness = bar
        span = offset + hw
        z0, z1 = hh - bar_height, hh
        steps = 24  # points along the bar so it bends smoothly as one piece
        xs = [-span + 2 * span * i / steps for i in range(steps + 1)]
        outline_bar = [(x, z0) for x in xs] + [(x, z1) for x in reversed(xs)]
        _slab(frame_bm, outline_bar, 0.0, -bar_thickness * 0.15, bar_thickness)
    hinge_x = offset + hw + rim * 0.5
    hinge_z = hh * 0.55
    for side in (-1, 1):
        path = []
        steps = 10
        for i in range(steps + 1):
            t = i / steps
            y = lens_thickness * 0.5 + arm_length * t
            x = side * (hinge_x + arm_spread * t ** 0.7)
            drop = arm_drop * max(0.0, (t - 0.72) / 0.28) ** 1.6
            path.append((x, y, hinge_z - drop))
        # the arms are not bent with the front, so bend only their first point
        bent = []
        for i, p in enumerate(path):
            front = _bend(Vector((p[0], 0.0, p[2])), wrap_radius)
            bent.append((front.x, front.y + p[1], p[2]))
        _tube_unbent(frame_bm, bent, arm_radius, wrap_radius)
    frame_obj = finish(frame_bm, "_Frame", frame_material) if frame_bm.verts else None
    return frame_obj, lens_obj


def _tube_unbent(bm, path, radius, wrap_radius):
    """Add an arm whose points are already in bent space."""
    inverse = []
    for x, y, z in path:
        if not wrap_radius:
            inverse.append((x, y, z))
            continue
        # undo _bend so finish() can bend every vertex the same way
        r = ((x) ** 2 + (wrap_radius - y) ** 2) ** 0.5
        angle = np.arctan2(x, wrap_radius - y)
        inverse.append((angle * wrap_radius, wrap_radius - r, z))
    _tube(bm, inverse, radius, sides=8, flatten=1.6)
