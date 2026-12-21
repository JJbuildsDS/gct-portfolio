"""Curly hair as one sculpted surface: the hair base plus a few hundred helical
ringlets, all as signed distances, melted together and meshed once.

Laying curls as separate tubes reads as noodles stuck on a cap. Fusing them into
the base with a small smooth blend gives the sculpted, clumpy look of the sheet:
curls bulge out of the mass and the crevices between them stay dark.
"""
import math

import numpy as np
from skimage import measure

import head_sdf as H


def helix_points(p, n, rng, gravity=np.array([0, 0, -1.0])):
    z = p[2]
    top = z > 1.15
    tan = gravity - n * (gravity @ n)
    if np.linalg.norm(tan) < 0.2:
        tan = np.cross(n, rng.normal(0, 1, 3))
    tan /= np.linalg.norm(tan)
    side = np.cross(n, tan)
    turn = rng.normal(0, 1.0)
    axis = tan * math.cos(turn) + side * math.sin(turn) + n * rng.uniform(0.2, 0.7)
    if p[1] < -0.08 and z > 1.12:
        axis = axis + np.array([0, -0.5, 0.1])        # the fringe leans forward, not down over the forehead
    axis /= np.linalg.norm(axis)
    up = np.array([0, 0, 1.0]) if abs(axis[2]) < 0.9 else np.array([1.0, 0, 0])
    u = np.cross(axis, up); u /= np.linalg.norm(u)
    v = np.cross(axis, u)
    rc = rng.uniform(0.0105, 0.0120) if top else rng.uniform(0.0088, 0.0100)
    rt = rng.uniform(0.0068, 0.0076) if top else rng.uniform(0.0058, 0.0064)
    turns = rng.uniform(1.5, 2.1)
    pitch = rng.uniform(0.0120, 0.0140)
    n_pts = max(12, int(turns * 12))
    phase = rng.uniform(0, 2 * math.pi)
    hand = 1 if rng.random() < 0.5 else -1
    start = p + n * 0.003 - axis * pitch * turns * 0.35
    t = np.linspace(0, 1, n_pts)
    ang = phase + hand * 2 * math.pi * turns * t
    r = rc * (0.8 + 0.2 * np.minimum(1.0, t * 3))
    pts = start + np.outer(t * pitch * turns, axis) + np.outer(r * np.cos(ang), u) + np.outer(r * np.sin(ang), v)
    rad = rt * (1.0 - 0.45 * t ** 2)
    return pts, rad


def polyline_sdf(q, pts, rad):
    a, b = pts[:-1], pts[1:]
    ab = b - a
    ap = q[:, None, :] - a[None, :, :]
    t = np.clip((ap * ab[None]).sum(-1) / (ab * ab).sum(-1)[None], 0, 1)
    c = a[None] + t[..., None] * ab[None]
    d = np.linalg.norm(q[:, None, :] - c, axis=-1) - (rad[:-1][None] + (rad[1:] - rad[:-1])[None] * t)
    return d.min(axis=1)


def pick_roots(verts, normals, rng, region, spacing_fn):
    keep = np.nonzero(region(verts))[0]
    order = rng.permutation(keep)
    picked = []
    cell = 0.01
    grid = {}
    for i in order:
        p = verts[i]
        sp = spacing_fn(p)
        k = tuple((p // cell).astype(int))
        bad = False
        for dx in (-2, -1, 0, 1, 2):
            for dy in (-2, -1, 0, 1, 2):
                for dz in (-2, -1, 0, 1, 2):
                    for j in grid.get((k[0] + dx, k[1] + dy, k[2] + dz), ()):
                        if np.linalg.norm(verts[j] - p) < sp:
                            bad = True; break
                    if bad: break
                if bad: break
            if bad: break
        if not bad:
            picked.append(i)
            grid.setdefault(k, []).append(i)
    return picked


def build(base_verts, base_normals, seed=11, cell=0.0011,
          lo=(-0.185, -0.225, 0.95), hi=(0.185, 0.195, 1.31), blend=0.0055, base_fn=None, trim_fn=None):
    base_fn = base_fn or H.hair_base
    rng = np.random.default_rng(seed)
    region = lambda v: ((v[:, 2] > 1.095) & ~((v[:, 1] < -0.06) & (v[:, 2] < 1.168))) | ((v[:, 2] > 1.062) & (np.abs(v[:, 0]) > 0.075) & (v[:, 1] > -0.07) & (v[:, 1] < 0.05)) | ((v[:, 2] > 1.015) & (v[:, 1] > 0.04))
    spacing = lambda p: 0.0270 if p[2] > 1.15 else 0.0230
    roots = pick_roots(base_verts, base_normals, rng, region, spacing)
    lo, hi = np.array(lo), np.array(hi)
    n = np.ceil((hi - lo) / cell).astype(int) + 1
    curls = np.full(n, 1.0, dtype=np.float32)
    count = 0
    for layer in (0, 1):
        for i in (roots if layer == 0 else roots[::2]):
            p = base_verts[i]
            nn = base_normals[i] / (np.linalg.norm(base_normals[i]) + 1e-9)
            if layer == 1:
                if p[2] < 1.14:
                    continue
                p = p + nn * 0.010
            pts, rad = helix_points(p, nn, rng)
            bmin = np.maximum(((pts.min(0) - 0.008 - lo) / cell).astype(int), 0)
            bmax = np.minimum(((pts.max(0) + 0.008 - lo) / cell).astype(int) + 1, n)
            ax = [lo[k] + np.arange(bmin[k], bmax[k]) * cell for k in range(3)]
            g = np.stack(np.meshgrid(*ax, indexing="ij"), -1).reshape(-1, 3)
            d = polyline_sdf(g, pts, rad).reshape(bmax - bmin).astype(np.float32)
            sl = tuple(slice(bmin[k], bmax[k]) for k in range(3))
            curls[sl] = np.minimum(curls[sl], d)
            count += 1
    vals = np.empty(n, dtype=np.float32)
    ys = lo[1] + np.arange(n[1]) * cell
    zs = lo[2] + np.arange(n[2]) * cell
    Y, Z = np.meshgrid(ys, zs, indexing="ij")
    for ix in range(n[0]):
        x = lo[0] + ix * cell
        q = np.stack([np.full_like(Y, x), Y, Z], -1)
        base = base_fn(q)
        c = curls[ix].astype(np.float64)
        # curls never poke into the face: keep them off the skin
        hh = np.clip(0.5 + 0.5 * (c - base) / blend, 0, 1)
        un = c + (base - c) * hh - blend * hh * (1 - hh)
        skin = H.head(q)
        un = np.maximum(un, -(skin - 0.0003))
        if trim_fn is not None:
            t = trim_fn(q)
            ht = np.clip(0.5 - 0.5 * (un - t) / 0.003, 0, 1)
            un = un + (t - un) * ht + 0.003 * ht * (1 - ht)       # smooth cut to the outline hull
        vals[ix] = un
    v, f, _, _ = measure.marching_cubes(vals, 0.0, spacing=(cell, cell, cell))
    return v + lo, f[:, ::-1].astype(np.int32), count
