"""Signed distance helpers for building soft, clay-like character meshes.

Shapes are described as smooth unions of simple primitives, sampled on a grid
and turned into a triangle mesh with marching cubes. All points are numpy
arrays of shape (..., 3). Axes follow Blender: x right, y back (the character
faces -y), z up.
"""
import numpy as np
from skimage import measure


def rot_matrix(rx=0.0, ry=0.0, rz=0.0):
    """Rotation matrix from XYZ euler angles in degrees."""
    rx, ry, rz = np.radians([rx, ry, rz])
    cx, sx, cy, sy, cz, sz = np.cos(rx), np.sin(rx), np.cos(ry), np.sin(ry), np.cos(rz), np.sin(rz)
    mx = np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]])
    my = np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]])
    mz = np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]])
    return mz @ my @ mx


def _local(p, c, rot):
    q = p - np.asarray(c, dtype=np.float64)
    if rot is not None:
        q = q @ rot  # same as rot.T applied to each point
    return q


def ellipsoid(p, c, r, rot=None):
    q = _local(p, c, rot)
    r = np.asarray(r, dtype=np.float64)
    k0 = np.linalg.norm(q / r, axis=-1)
    k1 = np.linalg.norm(q / (r * r), axis=-1)
    return np.where(k1 > 1e-9, k0 * (k0 - 1.0) / np.maximum(k1, 1e-9), -r.min())


def sphere(p, c, r):
    return np.linalg.norm(p - np.asarray(c, dtype=np.float64), axis=-1) - r


def round_cone(p, a, b, r1, r2):
    """Capsule from a (radius r1) to b (radius r2), radius blended linearly."""
    a = np.asarray(a, dtype=np.float64)
    b = np.asarray(b, dtype=np.float64)
    ab = b - a
    t = np.clip(((p - a) @ ab) / (ab @ ab), 0.0, 1.0)
    closest = a + t[..., None] * ab
    return np.linalg.norm(p - closest, axis=-1) - (r1 + (r2 - r1) * t)


def capsule(p, a, b, r):
    return round_cone(p, a, b, r, r)


def round_box(p, c, half, radius, rot=None):
    q = np.abs(_local(p, c, rot)) - (np.asarray(half, dtype=np.float64) - radius)
    outside = np.linalg.norm(np.maximum(q, 0.0), axis=-1)
    inside = np.minimum(np.max(q, axis=-1), 0.0)
    return outside + inside - radius


def octahedron(p, c, r, rot=None, rounding=0.0):
    """Diamond shape with half sizes r along each axis."""
    q = np.abs(_local(p, c, rot)) / np.asarray(r, dtype=np.float64)
    scale = float(np.min(r)) / np.sqrt(3.0)
    return (q.sum(axis=-1) - 1.0) * scale - rounding


def smin(a, b, k):
    """Smooth union. k is the blend width in scene units; k = 0 is a hard union."""
    if k <= 0:
        return np.minimum(a, b)
    h = np.clip(0.5 + 0.5 * (b - a) / k, 0.0, 1.0)
    return b + (a - b) * h - k * h * (1.0 - h)


def smax(a, b, k):
    return -smin(-a, -b, k)


def smin_all(ds, k):
    out = ds[0]
    for d in ds[1:]:
        out = smin(out, d, k)
    return out


def mesh_from_sdf(fn, bounds_min, bounds_max, cell):
    """Sample fn on a grid and return (vertices, triangles)."""
    bounds_min = np.asarray(bounds_min, dtype=np.float64)
    bounds_max = np.asarray(bounds_max, dtype=np.float64)
    n = np.ceil((bounds_max - bounds_min) / cell).astype(int) + 1
    axes = [bounds_min[i] + np.arange(n[i]) * cell for i in range(3)]
    grid = np.stack(np.meshgrid(*axes, indexing="ij"), axis=-1)
    values = np.empty(grid.shape[:3], dtype=np.float32)
    for i in range(n[0]):  # slice by slice keeps memory low
        values[i] = fn(grid[i])
    verts, faces, _, _ = measure.marching_cubes(values, level=0.0, spacing=(cell, cell, cell))
    verts = verts + bounds_min
    return verts.astype(np.float64), faces[:, ::-1].astype(np.int32)
