import bpy, bmesh, json, sys
bpy.ops.wm.open_mainfile(filepath=sys.argv[-1])
rep = {}
allz = []
for o in bpy.data.objects:
    if o.type != "MESH":
        continue
    me = o.data
    bm = bmesh.new(); bm.from_mesh(me)
    quads = sum(1 for f in bm.faces if len(f.verts) == 4)
    ngons = sum(1 for f in bm.faces if len(f.verts) > 4)
    loose_v = sum(1 for v in bm.verts if not v.link_edges)
    loose_e = sum(1 for e in bm.edges if not e.link_faces)
    nonman = sum(1 for e in bm.edges if not e.is_manifold)
    islands = None
    tris = sum(len(f.verts) - 2 for f in bm.faces)
    used = {p.material_index for p in me.polygons}
    unused = [m.name for i, m in enumerate(me.materials) if i not in used]
    allz += [(o.matrix_world @ v.co).z for v in me.vertices]
    rep[o.name] = dict(tris=tris, quad_pct=round(100 * quads / max(1, len(bm.faces)), 1), ngons=ngons,
                       loose_verts=loose_v, loose_edges=loose_e, non_manifold_edges=nonman,
                       scale=tuple(round(s, 4) for s in o.scale), rot=tuple(round(r, 4) for r in o.rotation_euler),
                       materials=[m.name for m in me.materials], unused_slots=unused,
                       uv_layers=len(me.uv_layers), groups=len(o.vertex_groups))
    bm.free()
mats = sorted({m.name for m in bpy.data.materials if m.users})
arm = [o for o in bpy.data.objects if o.type == "ARMATURE"][0]
print(json.dumps(dict(meshes=rep, materials=mats, n_materials=len(mats), height_m=round(max(allz) - min(allz), 4),
    min_z=round(min(allz), 4), armature=arm.name, bones=[b.name for b in arm.data.bones],
    actions=[a.name for a in bpy.data.actions], collections=[c.name for c in bpy.data.collections],
    total_tris=sum(r["tris"] for r in rep.values())), indent=1))
