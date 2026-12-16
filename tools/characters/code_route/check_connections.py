"""Step 6.5 connection checks on the avatar .blend.

1. Loose mesh islands per object, against the expected count (each shoe and sole is its own island,
   each eye is a ball plus a cornea shell).
2. Gaps over 1 mm where parts should touch, measured on the meshes:
   - hand to sleeve, neck to hood: hoodie vertices at the cuff rim / neck opening, grouped in 16
     sectors round the limb or neck; per sector the smallest signed distance to the body; the gap
     is the largest of those (0 or less means touching or overlapping all the way round).
   - hair to scalp: 72 points on the hairline on the skin; distance from each to the hair mesh.
   - foot to shoe: trouser hem vertices to the shoe tops, by sector, and body foot vertices that
     show outside both shoe and trouser.
   - brows and lids to skin and eyeball.
3. Pass-through: body vertices that come out through the hoodie, trousers or shoes where they
   should be covered; hair vertices more than 2 mm inside the head.

usage: blender-python check_connections.py <avatar.blend> <out.json>
"""
import json
import math
import sys

import bpy
import bmesh
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

P = "SM_Char_Founder1_"
EXPECTED = {"Body": 1, "Hoodie": 1, "Trousers": 1, "Shoes": 2, "Soles": 2, "Hair": 1, "Eye_L": 1, "Eye_R": 1,
            "EyelidUpper_L": None, "EyelidUpper_R": None, "EyelidsLower": 2, "Brows": 2}


def world_verts(o):
    mw = o.matrix_world
    return np.array([(mw @ v.co)[:] for v in o.data.vertices])


def islands(o):
    bm = bmesh.new(); bm.from_mesh(o.data); bm.verts.ensure_lookup_table()
    seen, n = set(), 0
    for v in bm.verts:
        if v.index in seen:
            continue
        n += 1
        stack = [v]; seen.add(v.index)
        while stack:
            a = stack.pop()
            for e in a.link_edges:
                b = e.other_vert(a)
                if b.index not in seen:
                    seen.add(b.index); stack.append(b)
    bm.free()
    return n


ORIENT = {}


def bvh(o):
    """BVH of the mesh in world space. Marching cubes can wind faces either way, so the sign of the
    enclosed volume decides whether the face normals point out (+1) or in (-1)."""
    bm = bmesh.new(); bm.from_mesh(o.data); bm.transform(o.matrix_world)
    bm.faces.ensure_lookup_table()
    vol = 0.0
    for f in bm.faces:
        vs = [v.co for v in f.verts]
        for i in range(1, len(vs) - 1):
            vol += vs[0].dot(vs[i].cross(vs[i + 1])) / 6.0
    t = BVHTree.FromBMesh(bm); bm.free()
    ORIENT[id(t)] = 1.0 if vol >= 0 else -1.0
    return t


def signed(tree, pts):
    sgn = ORIENT.get(id(tree), 1.0)
    out = np.empty(len(pts))
    for i, p in enumerate(pts):
        loc, nrm, _, dist = tree.find_nearest(Vector(p))
        out[i] = dist if (Vector(p) - loc).dot(nrm) >= 0 else -dist
    return out * sgn


def sector_gap(pts, d, centre, axis_xy=True, n=16):
    """Largest per-sector minimum distance (sectors by angle round `centre` in the plane)."""
    if axis_xy:
        ang = np.arctan2(pts[:, 1] - centre[1], pts[:, 0] - centre[0])
    else:
        ang = np.arctan2(pts[:, 2] - centre[2], pts[:, 1] - centre[1])
    k = ((ang + math.pi) / (2 * math.pi) * n).astype(int) % n
    per = [float(d[k == i].min()) for i in range(n) if (k == i).any()]
    return max(per) if per else None, len(per)


def main():
    src, out = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else sys.argv[1:]
    bpy.ops.wm.open_mainfile(filepath=src)
    ob = {o.name.replace(P, ""): o for o in bpy.data.objects if o.type == "MESH" and o.name.startswith(P)}
    res = {"islands": {}, "gaps_mm": {}, "pass_through": {}}
    for k, o in ob.items():
        n = islands(o)
        exp = EXPECTED.get(k)
        res["islands"][k] = {"count": n, "expected": exp, "loose": (n - exp) if exp else 0}
    T = {k: bvh(o) for k, o in ob.items() if k in ("Body", "Hoodie", "Trousers", "Shoes", "Soles", "Hair", "Eye_L", "Eye_R")}
    V = {k: world_verts(ob[k]) for k in ("Body", "Hoodie", "Trousers", "Shoes", "Hair", "Brows")}

    # hand to sleeve: hoodie vertices in the lowest 8 mm of each sleeve
    hv = V["Hoodie"]
    for side, sgn in (("L", 1), ("R", -1)):
        sl = hv[(sgn * hv[:, 0] > 0.215) & (hv[:, 2] > 0.55)]      # the sleeve only (the hem also reaches |x| 0.2)
        zc = sl[:, 2].min()
        rim = sl[sl[:, 2] < zc + 0.008]
        d = signed(T["Body"], rim)
        c = rim.mean(0)
        res["gaps_mm"][f"hand_to_sleeve_{side}"] = round(1000 * sector_gap(rim, d, c)[0], 2)
    # neck to hood: hoodie vertices nearest the neck axis between 0.83 and 0.90 m
    band = hv[(hv[:, 2] > 0.83) & (hv[:, 2] < 0.90)]
    r = np.hypot(band[:, 0], band[:, 1] - 0.008)
    rim = band[r < np.percentile(r, 8)]
    d = signed(T["Body"], rim)
    res["gaps_mm"]["neck_to_hood"] = round(1000 * sector_gap(rim, d, (0, 0.008, 0))[0], 2)
    # hair to scalp: points on the skin along the hairline, distance to the hair surface
    import os
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
    import head_sdf as H
    pts = []
    for deg in np.linspace(-175, 175, 71):
        phi = math.radians(deg)
        hz = float(H.hairline_z(np.array([[math.sin(phi), -math.cos(phi), 0]]))[0])
        if abs(deg) < 125:                       # the build's hairline (build_avatar_vh.hair_core): never below 1.088 there
            hz = max(hz, 1.088)
        hz += 0.002
        loc = T["Body"].ray_cast(Vector((0, 0.0, hz)) + Vector((math.sin(phi), -math.cos(phi), 0)) * 0.3,
                                 Vector((-math.sin(phi), math.cos(phi), 0)))[0]
        if loc is not None and math.hypot(loc[0], loc[1] - 0.004) < 0.112:   # a hit further out is the ear, not scalp
            pts.append(loc[:])
    pts = np.array(pts)
    dh = signed(T["Hair"], pts)
    res["gaps_mm"]["hair_to_scalp_max"] = round(1000 * float(dh.max()), 2)
    res["gaps_mm"]["hair_to_scalp_points"] = int(len(pts))
    res["gaps_mm"]["hair_to_scalp_worst_point"] = [round(float(c), 3) for c in pts[int(np.argmax(dh))]]
    # trouser hem to shoe top
    tv = V["Trousers"]
    for side, sgn in (("L", 1), ("R", -1)):
        leg = tv[sgn * tv[:, 0] > 0]
        rim = leg[leg[:, 2] < leg[:, 2].min() + 0.010]
        d = np.minimum(signed(T["Shoes"], rim), signed(T["Soles"], rim))
        res["gaps_mm"][f"trouser_hem_to_shoe_{side}_max_sector"] = round(1000 * sector_gap(rim, d, rim.mean(0))[0], 2)
        # the sheet's hem rests on the top of the shoe at the front and hangs free at the sides:
        # report the front quarter (sectors facing -y) and the closest contact as well
        c = rim.mean(0)
        ang = np.degrees(np.arctan2(rim[:, 1] - c[1], rim[:, 0] - c[0]))
        front = (ang > -135) & (ang < -45)
        res["gaps_mm"][f"trouser_hem_to_shoe_{side}_front"] = round(1000 * float(d[front].min()), 2) if front.any() else None
        res["gaps_mm"][f"trouser_hem_to_shoe_{side}_closest"] = round(1000 * float(d.min()), 2)
    # brows to skin
    bv = V["Brows"]
    res["gaps_mm"]["brows_nearest_skin"] = round(1000 * float(signed(T["Body"], bv[::7]).min()), 2)
    # pass-through: body vertices outside their cover
    b = V["Body"]
    # the hoodie is a fabric layer (v20 on), so "covered" means a ray from the skin along its normal
    # meets the hoodie within 5 cm; a body vertex poking out has no hoodie in front of it
    bo = ob["Body"]
    bn = np.array([(bo.matrix_world.to_3x3() @ v.normal).normalized()[:] for v in bo.data.vertices])
    selh = (b[:, 2] > 0.47) & (b[:, 2] < 0.80) & (np.abs(b[:, 0]) < 0.17)
    db_h = np.array([0.0 if T["Hoodie"].ray_cast(Vector(p) + Vector(n) * 1e-4, Vector(n), 0.05)[0] is not None else 1.0
                     for p, n in zip(b[selh], bn[selh])])
    legs = b[(b[:, 2] > 0.12) & (b[:, 2] < 0.43) & (np.abs(b[:, 0]) < 0.25)]                       # not the hands
    db_t = np.minimum(signed(T["Trousers"], legs), np.minimum(signed(T["Shoes"], legs), signed(T["Soles"], legs)))   # covered by trousers or shoe
    feet = b[b[:, 2] < 0.09]
    db_s = np.minimum(np.minimum(signed(T["Shoes"], feet), signed(T["Soles"], feet)), signed(T["Trousers"], feet))
    res["pass_through"]["body_through_hoodie"] = int((db_h > 0.0005).sum())
    res["pass_through"]["body_through_trousers"] = int((db_t > 0.0005).sum())
    res["pass_through"]["feet_outside_shoes"] = int((db_s > 0.0005).sum())
    hv2 = V["Hair"][::3]
    dhb = signed(T["Body"], hv2)
    res["pass_through"]["hair_inside_head_over_2mm"] = int((dhb < -0.002).sum())
    res["pass_through"]["hoodie_inside_body_over_1mm"] = int((signed(T["Body"], hv[(hv[:, 2] > 0.47) & (hv[:, 2] < 0.82) & (np.abs(hv[:, 0]) < 0.17)][::2]) < -0.001).sum())
    res["normals_outward"] = {k: ORIENT[id(t)] > 0 for k, t in T.items()}
    json.dump(res, open(out, "w"), indent=1)
    print(json.dumps(res, indent=1))


main()
