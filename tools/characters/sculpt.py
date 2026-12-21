"""Mesh pieces for the hand-built characters.

A character is put together from pieces. A piece is a plain bundle of arrays
(points, triangles, normals, optional colours and bone weights) in the
figure's own one-unit-tall space. Pieces come from three sources:

  solid()   a shape written as a distance function, meshed and then pulled
            back onto the shape so the shading is as smooth as the maths
  tube()    a round strand along a path, for strings, lash lines and smiles
  fan()     rings of points laid on another surface, for eyes

`assemble()` joins pieces into one skinned Blender object.
"""
import bmesh
import bpy
import numpy as np

import rig
import sdf


class Piece:
    def __init__(self, verts, faces, normals, colours=None):
        self.verts = np.asarray(verts, dtype=np.float64)
        self.faces = np.asarray(faces, dtype=np.int64).reshape(-1, 3)
        self.normals = np.asarray(normals, dtype=np.float64)
        self.colours = colours
        self.weights = None

    def paint(self, colour):
        """One colour (hex or linear rgb) or one row per point."""
        if isinstance(colour, str):
            colour = rig.linear(colour)
        colour = np.asarray(colour, dtype=np.float32)
        self.colours = np.tile(colour, (len(self.verts), 1)) if colour.ndim == 1 else colour
        return self

    def weigh(self, weights):
        """weights: dict of bone name to per-point array, or a function of the points."""
        self.weights = weights(self.verts) if callable(weights) else weights
        return self

    def mirrored(self):
        """The same piece on the other side of the body."""
        verts = self.verts * np.array([-1.0, 1.0, 1.0])
        normals = self.normals * np.array([-1.0, 1.0, 1.0])
        out = Piece(verts, self.faces[:, ::-1], normals, None if self.colours is None else self.colours.copy())
        if self.weights is not None:
            swap = lambda n: n.replace("Left", "\0").replace("Right", "Left").replace("\0", "Right")
            out.weights = {swap(name): values for name, values in self.weights.items()}
        return out


def gradient(fn, points, eps=5e-4):
    return rig.sdf_gradient(fn, points, eps)


def even_out(mesh, fn, longest, relax=3, rounds=3):
    """Even out triangle sizes and shapes on a part that will bend.

    Thinning a mesh leaves long thin triangles on flat stretches such as a
    trouser leg. They look fine at rest and crease badly when a joint bends
    under them. Each round cuts the long edges, flips edges to fatten thin
    triangles, lets the points spread out (relax, which also softens fine
    detail, so parts with pockets and bands use 0), and puts them back on
    the shape.
    """
    for _ in range(rounds):
        bm = bmesh.new()
        bm.from_mesh(mesh)
        long_edges = [e for e in bm.edges if e.calc_length() > longest]
        if long_edges:
            bmesh.ops.subdivide_edges(bm, edges=long_edges, cuts=1)
            bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 3])
        # only flip edges on smooth ground: a flip across a fold would blur the fold
        gentle = [e for e in bm.edges if e.calc_face_angle(3.0) < 0.26]
        bmesh.ops.beautify_fill(bm, faces=bm.faces, edges=gentle)
        for _ in range(relax):
            bmesh.ops.smooth_vert(bm, verts=bm.verts, factor=0.5, use_axis_x=True, use_axis_y=True, use_axis_z=True)
        bm.to_mesh(mesh)
        bm.free()
        points = np.empty(len(mesh.vertices) * 3, dtype=np.float64)
        mesh.vertices.foreach_get("co", points)
        points = points.reshape(-1, 3)
        for _ in range(2):
            points = points - gradient(fn, points) * fn(points)[:, None]
        mesh.vertices.foreach_set("co", points.ravel())
        mesh.update()


def solid(fn, lo, hi, cell, tris=None, passes=3, longest=None, relax=3):
    """Mesh the shape fn(points) = 0 inside the box lo..hi."""
    verts, faces = sdf.mesh_from_sdf(fn, lo, hi, cell)
    obj = rig.make_mesh_object("_solid", verts, faces, None, target_tris=tris)
    mesh = obj.data
    if longest:
        even_out(mesh, fn, longest, relax)
    points = rig.vertex_positions(obj)
    mesh.calc_loop_triangles()
    tri = np.empty(len(mesh.loop_triangles) * 3, dtype=np.int32)
    mesh.loop_triangles.foreach_get("vertices", tri)
    bpy.data.objects.remove(obj)
    bpy.data.meshes.remove(mesh)
    for _ in range(passes):
        points = points - gradient(fn, points) * fn(points)[:, None]
    tri = tri.reshape(-1, 3)
    # drop triangles that collapsed to a line and any exact repeats
    distinct = (tri[:, 0] != tri[:, 1]) & (tri[:, 1] != tri[:, 2]) & (tri[:, 0] != tri[:, 2])
    tri = tri[distinct]
    _, first = np.unique(np.sort(tri, axis=1), axis=0, return_index=True)
    tri = tri[np.sort(first)]
    return Piece(points, tri, gradient(fn, points))


def frame(direction, hint=(0.0, -1.0, 0.0)):
    """3x3 matrix whose columns are two side axes and the given direction."""
    d = np.asarray(direction, dtype=np.float64)
    d = d / np.linalg.norm(d)
    u = np.cross(np.asarray(hint, dtype=np.float64), d)
    if np.linalg.norm(u) < 1e-6:
        u = np.cross((1.0, 0.0, 0.0), d)
    u = u / np.linalg.norm(u)
    v = np.cross(d, u)
    return np.stack([u, v, d], axis=1)


def tube(points, radii, sides=10, flat=1.0, flat_axis=None):
    """A round strand through the points, closed with a rounded tip at each end.

    flat squeezes the strand along flat_axis (one row per point) to make a
    band that lies on a surface instead of a round rope.
    """
    points = np.asarray(points, dtype=np.float64)
    radii = np.broadcast_to(np.asarray(radii, dtype=np.float64), (len(points),))
    tangents = np.gradient(points, axis=0)
    tangents /= np.linalg.norm(tangents, axis=1, keepdims=True)
    side = np.cross(tangents[0], (0.0, 0.0, 1.0))
    if np.linalg.norm(side) < 1e-6:
        side = np.cross(tangents[0], (1.0, 0.0, 0.0))
    verts, normals = [], []
    angles = np.linspace(0.0, 2.0 * np.pi, sides, endpoint=False)
    for i, (point, tangent, radius) in enumerate(zip(points, tangents, radii)):
        side = side - tangent * (side @ tangent)       # carry the side axis along
        side /= np.linalg.norm(side)
        up = np.cross(tangent, side)
        ring = np.cos(angles)[:, None] * side + np.sin(angles)[:, None] * up
        offset = ring * radius
        normal = ring.copy()
        if flat_axis is not None and flat != 1.0:
            axis = np.asarray(flat_axis[i], dtype=np.float64)
            axis = axis / np.linalg.norm(axis)
            offset = offset - (1.0 - flat) * (offset @ axis)[:, None] * axis
            normal = normal - (1.0 - 1.0 / flat) * (normal @ axis)[:, None] * axis
            normal /= np.linalg.norm(normal, axis=1, keepdims=True)
        verts.append(point + offset)
        normals.append(normal)
    verts = np.concatenate(verts)
    normals = np.concatenate(normals)
    faces = []
    for i in range(len(points) - 1):
        for j in range(sides):
            a, b = i * sides + j, i * sides + (j + 1) % sides
            c, d = a + sides, b + sides
            faces += [(a, b, d), (a, d, c)]
    start, end = len(verts), len(verts) + 1
    verts = np.vstack([verts, points[0] - tangents[0] * radii[0] * 0.7, points[-1] + tangents[-1] * radii[-1] * 0.7])
    normals = np.vstack([normals, -tangents[0], tangents[-1]])
    last = (len(points) - 1) * sides
    for j in range(sides):
        faces.append((start, (j + 1) % sides, j))
        faces.append((end, last + j, last + (j + 1) % sides))
    return orient(Piece(verts, faces, normals))


def orient(piece):
    """Turn every triangle to face the way its normals point."""
    v, f = piece.verts, piece.faces
    geometric = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]])
    wanted = piece.normals[f].sum(axis=1)
    flip = (geometric * wanted).sum(axis=1) < 0
    f[flip] = f[flip][:, ::-1]
    return piece


def drop(fn, outside, inside, steps=36):
    """Where the line from each outside point to its inside point crosses the surface."""
    lo = np.zeros(outside.shape[:-1])
    hi = np.ones(outside.shape[:-1])
    for _ in range(steps):
        mid = 0.5 * (lo + hi)
        within = fn(outside + (inside - outside) * mid[..., None]) < 0
        hi = np.where(within, mid, hi)
        lo = np.where(within, lo, mid)
    return outside + (inside - outside) * (0.5 * (lo + hi))[..., None]


def drop_on(fn, x, z, y_out=-0.30, y_in=0.0):
    """Front-facing surface point of a shape for each (x, z)."""
    x, z = np.broadcast_arrays(np.asarray(x, dtype=np.float64), np.asarray(z, dtype=np.float64))
    return drop(fn, np.stack([x, np.full(x.shape, y_out), z], axis=-1), np.stack([x, np.full(x.shape, y_in), z], axis=-1))


def lay_on(fn, x, z, lift=0.0):
    """Points on the front of a shape, raised along its normal by lift."""
    points = drop_on(fn, x, z)
    return points + gradient(fn, points) * np.asarray(lift)[..., None]


def fan(surface, rings, segments=28, centre=None):
    """Rings of points joined into a disc or a band.

    surface(x, z) gives the 3D point; rings is a list of functions of the
    angle giving (x, z). With a centre the first ring is closed to a point.
    """
    angles = np.linspace(0.0, 2.0 * np.pi, segments, endpoint=False)
    flat = [np.stack(ring(angles), axis=-1) for ring in rings]
    if centre is not None:
        flat = [np.asarray(centre, dtype=np.float64)[None, :]] + flat
    xz = np.concatenate(flat)
    eps = 4e-4
    verts = surface(xz[:, 0], xz[:, 1])
    du = surface(xz[:, 0] + eps, xz[:, 1]) - surface(xz[:, 0] - eps, xz[:, 1])
    dv = surface(xz[:, 0], xz[:, 1] + eps) - surface(xz[:, 0], xz[:, 1] - eps)
    normals = np.cross(dv, du)
    normals /= np.linalg.norm(normals, axis=1, keepdims=True)
    faces = []
    base = 0
    if centre is not None:
        for j in range(segments):
            faces.append((0, 1 + j, 1 + (j + 1) % segments))
        base = 1
    for i in range(len(rings) - 1):
        for j in range(segments):
            a, b = base + i * segments + j, base + i * segments + (j + 1) % segments
            c, d = a + segments, b + segments
            faces += [(a, b, d), (a, d, c)]
    piece = orient(Piece(verts, faces, normals))
    piece.ring_of = np.concatenate([[0] * (1 if centre is not None else 0)] + [[i] * segments for i in range(len(rings))]).astype(int)
    return piece


def shell(base, thickness, region, edge=0.003):
    """A raised panel: the base shape grown by thickness, kept inside region.

    base and region are distances (arrays). Used for pockets, beards, collars
    and anything else that sits on top of another form and follows it.
    """
    return sdf.smax(base - thickness, region, edge)


def box2(a, b, half_a, half_b, radius=0.0):
    """Distance to a rounded rectangle in two coordinates."""
    qa = np.abs(a) - (half_a - radius)
    qb = np.abs(b) - (half_b - radius)
    outside = np.sqrt(np.maximum(qa, 0.0) ** 2 + np.maximum(qb, 0.0) ** 2)
    return outside + np.minimum(np.maximum(qa, qb), 0.0) - radius


def assemble(name, pieces, material, arm, scale):
    """Join pieces into one object, scaled to the character's height and skinned."""
    pieces = [p for p in pieces if p is not None]
    verts, faces, normals, colours = [], [], [], []
    start = 0
    names = []
    for piece in pieces:
        verts.append(piece.verts * scale)
        faces.append(piece.faces + start)
        normals.append(piece.normals)
        if piece.colours is not None:
            colours.append(piece.colours)
        for bone in piece.weights:
            if bone not in names:
                names.append(bone)
        start += len(piece.verts)
    if colours and len(colours) != len(pieces):
        raise ValueError(f"{name}: some pieces are painted and some are not")
    obj = rig.mesh_from_arrays(name, np.concatenate(verts), np.concatenate(faces), material,
                               normals=np.concatenate(normals), colours=np.concatenate(colours) if colours else None)
    if obj.data.validate():
        raise ValueError(f"{name}: the mesh had faults that Blender had to repair")
    weights = {}
    for bone in names:
        column = []
        for piece in pieces:
            value = piece.weights.get(bone)
            column.append(np.zeros(len(piece.verts)) if value is None else np.broadcast_to(value, (len(piece.verts),)))
        weights[bone] = np.concatenate(column)
    rig.skin(obj, arm, weights)
    return obj
