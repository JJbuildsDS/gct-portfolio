"""Spiral ringlet curls laid over the hair base, as tube curves turned into one mesh.

The sheet's hair is a dense mop of small glossy ringlets: tall and loose on top,
leaning over the forehead at the front, tight and short on the sides and back.
Each curl here is a short helix (1.2 to 1.8 turns) rooted in the hair base and
pointing out from it, with its axis drooping more the lower it sits.
"""
import math

import bpy
import numpy as np
from mathutils import Vector


def poisson_pick(points, normals, spacing_fn, rng, tries=60000):
    order = rng.permutation(len(points))[:tries]
    picked = []
    grid = {}
    cell = 0.008
    for i in order:
        p = points[i]
        sp = spacing_fn(p)
        key = tuple((p // cell).astype(int))
        ok = True
        rr = int(math.ceil(sp / cell))
        for dx in range(-rr, rr + 1):
            for dy in range(-rr, rr + 1):
                for dz in range(-rr, rr + 1):
                    for j in grid.get((key[0] + dx, key[1] + dy, key[2] + dz), ()):
                        if np.linalg.norm(points[j] - p) < sp:
                            ok = False
                            break
                    if not ok:
                        break
                if not ok:
                    break
            if not ok:
                break
        if ok:
            picked.append(i)
            grid.setdefault(key, []).append(i)
    return picked


def frame(axis):
    axis = axis / np.linalg.norm(axis)
    up = np.array([0, 0, 1.0]) if abs(axis[2]) < 0.9 else np.array([1.0, 0, 0])
    u = np.cross(axis, up); u /= np.linalg.norm(u)
    v = np.cross(axis, u)
    return axis, u, v


def build(base_obj, name, coll=None, seed=7, region=None):
    rng = np.random.default_rng(seed)
    me = base_obj.data
    pts = np.array([v.co[:] for v in me.vertices])
    nrm = np.array([v.normal[:] for v in me.vertices])
    keep = np.ones(len(pts), bool) if region is None else region(pts)
    idx_all = np.nonzero(keep)[0]
    P, N = pts[idx_all], nrm[idx_all]

    def spacing(p):
        z = p[2]
        return 0.0190 if z > 1.15 else 0.0160

    picked = poisson_pick(P, N, spacing, rng)
    cu = bpy.data.curves.new(name, "CURVE")
    cu.dimensions = "3D"
    cu.bevel_depth = 1.0          # radius comes from each point
    cu.bevel_resolution = 1
    cu.resolution_u = 2
    cu.use_fill_caps = True
    count = 0
    gravity = np.array([0, 0, -1.0])
    for layer in (0, 1):
        for i in picked if layer == 0 else picked[::2]:
            p, n = P[i], N[i] / (np.linalg.norm(N[i]) + 1e-9)
            z = p[2]
            if layer == 1 and z < 1.12:
                continue
            top = z > 1.15
            # the ringlet lies along the surface, hanging down and out, turned at random
            tan = gravity - n * (gravity @ n)
            if np.linalg.norm(tan) < 0.2:          # on the crown gravity is along the normal: pick any direction
                tan = np.cross(n, rng.normal(0, 1, 3))
            tan = tan / np.linalg.norm(tan)
            side = np.cross(n, tan)
            turn = rng.normal(0, 0.9)
            axis = tan * math.cos(turn) + side * math.sin(turn) + n * rng.uniform(0.15, 0.55)
            if p[1] < -0.08 and z > 1.12:          # the fringe leans forward and down over the forehead
                axis = axis + np.array([0, -0.6, -0.5])
            a, u, v = frame(axis)
            rc = rng.uniform(0.0085, 0.0115) if top else rng.uniform(0.0070, 0.0095)
            rt = rng.uniform(0.0034, 0.0043) if top else rng.uniform(0.0030, 0.0037)
            turns = rng.uniform(1.4, 2.3)
            pitch = rng.uniform(0.0070, 0.0095)
            n_pts = max(10, int(turns * 9))
            phase = rng.uniform(0, 2 * math.pi)
            hand = 1 if rng.random() < 0.5 else -1
            start = p + n * (0.002 + 0.009 * layer) - a * pitch * turns * 0.4
            sp = cu.splines.new("NURBS")
            sp.points.add(n_pts - 1)
            for k in range(n_pts):
                t = k / (n_pts - 1)
                ang = phase + hand * 2 * math.pi * turns * t
                r = rc * (0.8 + 0.2 * min(1.0, t * 3))
                c = start + a * (pitch * turns * t) + u * (r * math.cos(ang)) + v * (r * math.sin(ang))
                sp.points[k].co = (c[0], c[1], c[2], 1.0)
                sp.points[k].radius = rt * (1.0 - 0.5 * t ** 2)
            sp.order_u = 3
            sp.use_endpoint_u = True
            count += 1
    ob = bpy.data.objects.new(name, cu)
    (coll or bpy.context.scene.collection).objects.link(ob)
    bpy.context.view_layer.objects.active = ob
    ob.select_set(True)
    bpy.ops.object.convert(target="MESH")
    ob = bpy.context.active_object
    for p in ob.data.polygons:
        p.use_smooth = True
    return ob, count
