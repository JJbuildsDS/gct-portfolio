"""Builds a founder from scratch, straight from the approved concept sheet.

The body's shape comes from the sheet's outlines (sheet_shape.py) and its look
from the sheet itself, laid on as one image texture (sheet_texture.py). The
eyes are modelled, placed and sized on the sheet's eyes. The founder keeps the
shared 22-bone Mixamo-named skeleton and clip set, with joints placed on the
sheet's proportions, and the rooster's sunglasses as a separate node.

Usage:
  python sheet_founder.py <founder1|founder2|founder3> <sheet stem> <out.glb> [--no-clips] [--size 2048]

<sheet stem> is the private crop path without the view suffix, for example
/mnt/project-files/phase-2b/inputs/jasraaj (reads -front, -side and -back .png).
"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import bpy  # noqa: E402  (bpy first: it makes bmesh importable)
import bmesh  # noqa: E402
import numpy as np  # noqa: E402
from scipy import ndimage  # noqa: E402
from skimage import measure  # noqa: E402

import eyewear  # noqa: E402
import founder_anims  # noqa: E402
import founder_base as fb  # noqa: E402
import founder_styles  # noqa: E402
import rig  # noqa: E402
import sheet_paint  # noqa: E402
import sheet_shape  # noqa: E402
import sheet_texture  # noqa: E402

ROUGHNESS = {"Skin": 0.6, "Hair": 0.7, "Top": 0.95, "Bottom": 0.9, "Shoes": 0.6, "Face": 0.25}


# ---------------------------------------------------------------- geometry

def body_mesh(shape, tris):
    """The body as (verts, faces, normals) in unit space, smooth and even."""
    v, f, _, _ = measure.marching_cubes(shape.vol, 0.0, spacing=(shape.cell,) * 3)
    v = v + shape.lo
    obj = rig.make_mesh_object("_body", v, f[:, ::-1], None, target_tris=tris)
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    bmesh.ops.triangulate(bm, faces=bm.faces)
    bmesh.ops.beautify_fill(bm, faces=bm.faces, edges=bm.edges)
    for _ in range(2):
        bmesh.ops.smooth_vert(bm, verts=bm.verts, factor=0.5, use_axis_x=True, use_axis_y=True, use_axis_z=True)
    bm.to_mesh(obj.data)
    bm.free()
    pts = rig.vertex_positions(obj)
    obj.data.calc_loop_triangles()
    tri = np.empty(len(obj.data.loop_triangles) * 3, dtype=np.int64)
    obj.data.loop_triangles.foreach_get("vertices", tri)
    bpy.data.objects.remove(obj)
    for _ in range(3):           # back onto the surface
        pts = pts - rig.sdf_gradient(shape, pts, 1e-3) * shape(pts)[:, None]
    nrm = rig.sdf_gradient(shape, pts, 1e-3)
    return pts, tri.reshape(-1, 3), nrm


def front_surface(shape, x, z):
    """y of the body's front surface at (x, z), marching in from the front."""
    ys = np.arange(-0.25, 0.2, 0.0005)
    p = np.stack([np.full_like(ys, x), ys, np.full_like(ys, z)], axis=1)
    inside = np.where(shape(p) < 0)[0]
    return float(ys[inside[0]])


def sphere(centre, r, rings=18, segs=28):
    """A UV sphere, poles on the y axis so the front pole looks forward."""
    th = np.linspace(0, np.pi, rings + 1)
    ph = np.linspace(0, 2 * np.pi, segs, endpoint=False)
    T, P = np.meshgrid(th[1:-1], ph, indexing="ij")
    pts = np.stack([np.sin(T) * np.cos(P), -np.cos(T), np.sin(T) * np.sin(P)], axis=-1).reshape(-1, 3)
    pts = np.concatenate([[[0, -1, 0]], pts, [[0, 1, 0]]])
    faces = []
    n_r = rings - 1
    idx = lambda i, j: 1 + i * segs + (j % segs)
    for j in range(segs):
        faces.append((0, idx(0, j + 1), idx(0, j)))
        last = len(pts) - 1
        faces.append((last, idx(n_r - 1, j), idx(n_r - 1, j + 1)))
    for i in range(n_r - 1):
        for j in range(segs):
            a, b, c, d = idx(i, j), idx(i, j + 1), idx(i + 1, j), idx(i + 1, j + 1)
            faces += [(a, b, d), (a, d, c)]
    nrm = pts.copy()
    return centre + pts * r, np.array(faces), nrm


def eye_pieces(fig, shape):
    """Two modelled eyes where the sheet's eyes are: shallow domes whose front
    outline is the drawn eye (white and iris), standing a little proud of the face."""
    f = fig.views["front"]
    out = []
    for c in (fig.eye_l, fig.eye_r):
        hull, (y0, x0) = sheet_paint.eye_region(f, c)
        ys, xs = np.where(hull)
        cx, cy = x0 + (xs.min() + xs.max()) / 2, y0 + (ys.min() + ys.max()) / 2
        ax = ((xs.max() - xs.min()) / 2 + 2.0) / f.scale
        az = ((ys.max() - ys.min()) / 2 + 2.0) / f.scale
        ay = 0.55 * ax
        x = float(fig.x_of("front", cx))
        z = float(fig.z_of("front", cy))
        # the face curves forward towards the nose: sit the eye on the most forward point under it
        y = min(front_surface(shape, x + dx, z + dz) for dx in (-ax, -0.5 * ax, 0, 0.5 * ax, ax) for dz in (-0.5 * az, 0, 0.5 * az))
        v, fc, n = sphere(np.zeros(3), 1.0)
        v = v * np.array([ax, ay, az]) + np.array([x, y + 0.55 * ay, z])
        n = n / np.array([ax, ay, az])
        n /= np.linalg.norm(n, axis=1, keepdims=True)
        out.append((v, fc, n))
    return out


# ---------------------------------------------------------------- rig

def joints_for(fig, shape):
    """Joint positions (unit space) read from the sheet's proportions."""
    f = fig.views["front"]
    X = lambda c: float(fig.x_of("front", c))

    def runs_at(z):
        return sheet_shape.runs(f.soft[int(round(fig.row_of("front", z)))], min_len=4)

    def side_mid(z):
        r = int(round(fig.row_of("side", z)))
        return float(fig.y_of_side((shape.side_front_face[r] + shape.side_back[r]) / 2))

    def outer_run(z):
        """The left-most-on-screen run's centre: the character's right arm or leg."""
        rs = runs_at(z)
        return rs, (X(rs[-1][0]) + X(rs[-1][1] + 1)) / 2           # +x: the character's left

    J = {}
    z_hips = shape.z_crotch + 0.065
    z_head = shape.z_chin - 0.012
    J["Hips"] = (0.0, side_mid(z_hips), z_hips)
    J["Spine"] = (0.0, side_mid(z_hips + 0.05), z_hips + 0.05)
    J["Spine1"] = (0.0, side_mid(z_hips + 0.12), z_hips + 0.12)
    J["Spine2"] = (0.0, side_mid(z_hips + 0.19), z_hips + 0.19)
    J["Neck"] = (0.0, side_mid(z_head - 0.05), z_head - 0.05)
    J["Head"] = (0.0, side_mid(z_head), z_head)
    J["HeadTop"] = (0.0, side_mid(z_head), 1.0)
    z_sh = shape.z_chin - 0.085
    x_sh = 0.80 * shape.torso_x[1]
    y_arm = side_mid(z_sh)

    def arm_at(z):
        """The left arm's cross-section (centre x, half width, centre y) at height z."""
        parts = [q for q in shape.slice_parts(z) if q[0] in ("arm", "hand") and q[1] > 0]
        if not parts:
            return None
        q = max(parts, key=lambda q: q[2])
        return q[1], q[2], q[4], q[3]
    # The sleeve is pushed up, so the cuff is not the wrist: the wrist is the
    # narrowest point of the bare forearm, between the cuff and the fingertips.
    zs = np.arange(shape.z_hand_end + 0.05, shape.z_wrist - 0.015, 0.005)
    found = [(arm_at(z), z) for z in zs]
    found = [(a, z) for a, z in found if a is not None]
    z_wr = min(found, key=lambda az: az[0][1])[1] if found else shape.z_wrist - 0.05
    z_el = (z_sh + z_wr) / 2
    sec_w, sec_e, sec_t = arm_at(z_wr), arm_at(z_el), arm_at(shape.z_hand_end + 0.02)
    x_w = sec_w[0] if sec_w else x_sh + 0.08
    x_e = sec_e[0] - 0.006 if sec_e else (x_sh + x_w) / 2
    x_t = sec_t[0] if sec_t else x_w
    y_w = sec_w[3] if sec_w else y_arm
    y_t = sec_t[3] if sec_t else y_w
    J["LeftShoulder"] = (0.03, y_arm, z_sh)
    J["LeftArm"] = (x_sh, y_arm, z_sh)
    J["LeftForeArm"] = (x_e, y_arm + 0.012, z_el)
    J["LeftHand"] = (x_w, y_w, z_wr)
    J["LeftHandEnd"] = (x_t, y_t, shape.z_hand_end + 0.01)
    _, x_hip = outer_run(shape.z_crotch - 0.02)
    _, x_ank = outer_run(0.11)
    z_up = shape.z_crotch + 0.04
    z_ank = 0.065
    z_knee = (z_up + z_ank) / 2
    J["LeftUpLeg"] = (x_hip, side_mid(z_up), z_up)
    J["LeftLeg"] = ((x_hip + x_ank) / 2, side_mid(z_knee), z_knee)
    J["LeftFoot"] = (x_ank, side_mid(z_ank) + 0.01, z_ank)
    r = int(round(fig.row_of("side", 0.03)))
    toe_y = float(fig.y_of_side(shape.side_front[r]))
    J["LeftToeBase"] = (x_ank + 0.005, (J["LeftFoot"][1] + toe_y) / 2, 0.02)
    J["LeftToeEnd"] = (x_ank + 0.008, toe_y, 0.02)
    return {k: np.array(v, dtype=np.float64) for k, v in J.items()}


def armature(name, J, h):
    spec = []
    for bone, head, tail, parent in fb.BONES:
        spec.append({"name": bone, "head": tuple(J[head] * h), "tail": tuple(J[tail] * h), "parent": parent})
    for bone, head, tail, parent in fb.BONES:
        if bone.startswith("Left"):
            m = np.array([-1.0, 1.0, 1.0])
            spec.append({"name": bone.replace("Left", "Right"), "head": tuple(J[head] * m * h),
                         "tail": tuple(J[tail] * m * h), "parent": parent.replace("Left", "Right") if parent else None})
    return rig.make_armature(name, spec)


class Weights:
    """Skin weights for the whole figure, from the sheet's joints and the
    slices the body was built from. Weights depend on position only, so the
    part meshes cut from one surface share them along every seam."""

    def __init__(self, J, shape):
        self.J, self.shape = J, shape

    def spine(self, z):
        names = ["Hips", "Spine", "Spine1", "Spine2", "Neck", "Head"]
        edges = [self.J[n][2] for n in names[1:]]
        blends = [0.04, 0.04, 0.04, 0.025, 0.025]
        steps = [rig.smoothstep(e - b, e + b, z) for e, b in zip(edges, blends)]
        out, prev = {}, np.ones_like(z)
        for name, step in zip(names, steps + [np.zeros_like(z)]):
            out[name] = prev * (1.0 - step)
            prev = prev * step
        return out

    def arms(self, p, w, share):
        for side, mask in (("Left", p[:, 0] > 0), ("Right", p[:, 0] <= 0)):
            s = share * mask
            q = p if side == "Left" else p * np.array([-1.0, 1.0, 1.0])
            cols = fb.chain_weights(q, [self.J["LeftArm"], self.J["LeftForeArm"], self.J["LeftHand"], self.J["LeftHandEnd"]],
                                    [0.045, 0.035, 0.02])
            fb.add(w, "Spine2", cols[0] * s)
            fb.add(w, side + "Arm", cols[1] * s)
            fb.add(w, side + "ForeArm", cols[2] * s)
            fb.add(w, side + "Hand", cols[3] * s)

    def legs(self, p, w, share):
        left = rig.smoothstep(-0.02, 0.02, p[:, 0])
        for side, s in (("Left", left), ("Right", 1.0 - left)):
            q = p if side == "Left" else p * np.array([-1.0, 1.0, 1.0])
            cols = fb.chain_weights(q, [self.J["LeftUpLeg"], self.J["LeftLeg"], self.J["LeftFoot"], self.J["LeftToeBase"]],
                                    [0.05, 0.035, 0.02])
            fb.add(w, "Hips", cols[0] * s * share)
            fb.add(w, side + "UpLeg", cols[1] * s * share)
            fb.add(w, side + "Leg", cols[2] * s * share)
            fb.add(w, side + "Foot", cols[3] * s * share)

    def __call__(self, p, head_only=None):
        """Weights for points p (unit space). head_only marks points that follow
        the spine alone (eyes)."""
        z = p[:, 2]
        arm = self.shape.arm_share(p)
        if head_only is not None:
            arm = np.where(head_only, 0.0, arm)
        legs = (1.0 - rig.smoothstep(self.shape.z_crotch + 0.01, self.shape.z_crotch + 0.07, z)) * (1.0 - arm)
        body = np.clip(1.0 - arm - legs, 0.0, 1.0)
        w = {}
        for k, v in self.spine(z).items():
            fb.add(w, k, v * body)
        self.arms(p, w, arm)
        self.legs(p, w, legs)
        return w


def smooth_weights(w, faces, n, rounds=3):
    """Average each vertex's weights with its neighbours a few times, so no
    bend has a hard edge."""
    import scipy.sparse as sp
    e = np.concatenate([faces[:, [0, 1]], faces[:, [1, 2]], faces[:, [2, 0]]])
    e = np.concatenate([e, e[:, ::-1]])
    A = sp.coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), shape=(n, n)).tocsr()
    A.data[:] = 1.0
    A = A + sp.identity(n, format="csr")
    deg = np.asarray(A.sum(axis=1)).ravel()
    names = list(w)
    table = np.stack([np.broadcast_to(np.asarray(w[k], float), (n,)) for k in names], axis=1)
    for _ in range(rounds):
        table = (A @ table) / deg[:, None]
    return {k: table[:, i] for i, k in enumerate(names)}


# ---------------------------------------------------------------- build

def uv_unwrap(obj):
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(angle_limit=np.radians(60), island_margin=0.004, area_weight=0.0, scale_to_bounds=True)
    bpy.ops.object.mode_set(mode="OBJECT")
    mesh = obj.data
    uv = np.empty(len(mesh.loops) * 2)
    mesh.uv_layers.active.data.foreach_get("uv", uv)
    return uv.reshape(-1, 3, 2)          # triangles only: three loops per face, in face order


def image_material(name, image, roughness):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    bsdf = nodes.get("Principled BSDF")
    bsdf.inputs["Roughness"].default_value = roughness
    tex = nodes.new("ShaderNodeTexImage")
    tex.image = image
    mat.node_tree.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
    return mat


def make_part(name, verts, faces, uvs, normals, material):
    used, inv = np.unique(faces, return_inverse=True)
    f = inv.reshape(-1, 3)
    obj = rig.mesh_from_arrays(name, verts[used], f, material, normals=normals[used])
    layer = obj.data.uv_layers.new(name="UVMap")
    layer.data.foreach_set("uv", uvs.reshape(-1).astype(np.float32))
    return obj, used


def build(who, stem, out_path, clips=True, size=2048, tris=70000, save_texture=None):
    cfg = founder_styles.FOUNDERS[who]
    h, name, c = cfg["height"], cfg["name"], cfg["colours"]
    import time, resource
    t0 = time.time()
    log = lambda m: print(f"[{time.time() - t0:6.1f}s {resource.getrusage(resource.RUSAGE_SELF).ru_maxrss // 1024} MB] {m}", flush=True)
    fig = sheet_shape.Figure(stem, c["skin"])
    shape = sheet_shape.Shape(fig)
    log("shape")
    rig.reset_scene()
    bv, bf, bn = body_mesh(shape, tris)
    log(f"body {len(bf)} tris")
    parts_v, parts_f, parts_n, parts_tag = [bv], [bf], [bn], [np.zeros(len(bf), int)]
    start = len(bv)
    for ev, ef, en in eye_pieces(fig, shape):
        parts_v.append(ev)
        parts_f.append(ef + start)
        parts_n.append(en)
        parts_tag.append(np.ones(len(ef), int))
        start += len(ev)
    verts, faces, normals = np.concatenate(parts_v), np.concatenate(parts_f), np.concatenate(parts_n)
    is_eye = np.concatenate(parts_tag).astype(bool)

    # one texture for the whole figure
    whole = rig.mesh_from_arrays("_whole", verts, faces)
    uvs = uv_unwrap(whole)
    bpy.data.objects.remove(whole)
    log("uv")
    np.savez("/tmp/dbg_mesh.npz", verts=verts, faces=faces, normals=normals, uvs=uvs)
    if os.environ.get("STOP_AT_UV"):
        sys.exit(0)
    proj = sheet_texture.Projector(fig, verts, faces)
    log("depth maps")
    head_z = shape.z_chin - 0.02
    # The eyeballs take the sheet's eyes. The face under them gets a copy of the
    # front view with the eyes painted out, so no second set of eye whites shows.
    import copy
    plain = copy.copy(fig)
    plain.views = dict(fig.views)
    front = copy.copy(fig.views["front"])
    front.img = fig.views["front"].img.copy()
    front._near = {}
    sheet_paint.hide_eyes(front, (fig.eye_l, fig.eye_r))
    plain.views["front"] = front
    side = copy.copy(fig.views["side"])
    side.img = fig.views["side"].img.copy()
    side._near = {}
    sheet_paint.hide_side_eye(side, fig.row_of("side", fig.z_eye))
    plain.views["side"] = side
    proj_plain = sheet_texture.Projector(plain, verts, faces)
    proj_plain.depth = proj.depth

    # parts first, so the bake can keep each part to its own colours
    refs = {k: sheet_paint.hex_rgb(c[k]) for k in ("skin", "hair", "top", "bottom", "shoes")}
    tl, tr = shape.torso_x

    zn = shape.z_chin - 0.04
    neck_parts = shape._neck(int(round(fig.row_of("front", zn))), int(round(fig.row_of("side", zn))))
    neck_half = neck_parts[0][2] if neck_parts else 0.05

    def allowed(p):
        z, ax = p[:, 2], np.abs(p[:, 0])
        hand = (z < shape.z_wrist + 0.01) & (z > shape.z_crotch - 0.06) & (ax > 0.5 * (tr - tl) - 0.01)
        # under the chin only the neck is skin, and the hood stays below the chin there
        neck = ax < neck_half + 0.012
        return {
            "shoes": z < 0.10,
            "bottom": (z > 0.05) & (z < shape.z_sep + 0.03) & ~hand,
            "top": (z > shape.z_crotch + 0.03) & (z < shape.z_chin + 0.02) & ~hand
                   & ~(neck & (z > shape.z_chin - 0.035)),
            "skin": (z > shape.z_chin - 0.01) | hand | (neck & (z > shape.z_chin - 0.12)),
            "hair": z > fig.z_eye - 0.12,
        }
    body_faces = faces[~is_eye]
    labels, _ = sheet_texture.label_faces(proj, verts, normals, body_faces, refs, allowed)
    labels = sheet_texture.smooth_labels(labels, body_faces, rounds=4)
    log("labels")

    tex, have_body, seen = sheet_texture.bake(proj_plain, verts, normals, body_faces, uvs[~is_eye], size=size,
                                              head_z=head_z, face_labels=labels, refs=refs,
                                              strict_below=shape.z_chin - 0.06, hair_z=fig.z_eye - 0.02)
    # Eyeballs: the drawn eye where the sheet has one, eye white everywhere else on the ball
    f = fig.views["front"]
    hulls = np.zeros(f.mask.shape, bool)
    whites = []
    for cen in (fig.eye_l, fig.eye_r):
        hull, (y0, x0) = sheet_paint.eye_region(f, cen)
        hh, ww = hull.shape
        hulls[y0:y0 + hh, x0:x0 + ww] |= ndimage.binary_dilation(hull, iterations=2)
        box = f.img[y0:y0 + hh, x0:x0 + ww][hull]
        bright = box[box.min(axis=1) > 150]
        if len(bright):
            whites.append(np.median(bright, axis=0))
    white = np.median(whites, axis=0) if whites else np.array([245.0, 240.0, 232.0])

    def eye_keep(p, nrm, rgb):
        col = np.round(fig.col_of("front", p)).astype(int)
        row = np.round(fig.row_of("front", p[:, 2])).astype(int)
        col = np.clip(col, 0, f.w - 1)
        row = np.clip(row, 0, f.h - 1)
        inside = hulls[row, col] & (nrm[:, 1] < -0.3)
        return np.where(inside[:, None], rgb, white)
    tex_eye, have_eye, _ = sheet_texture.bake(proj, verts, normals, faces[is_eye], uvs[is_eye], size=size,
                                              head_z=head_z, only=("front",), keep=eye_keep)
    eye_zone = ndimage.binary_dilation(have_eye, iterations=6) & ~have_body
    tex[eye_zone] = tex_eye[eye_zone]
    tex[have_eye] = tex_eye[have_eye]
    log("baked")
    if save_texture:
        from PIL import Image
        Image.fromarray(tex).save(save_texture)
    image = bpy.data.images.new(f"{name}_Texture", size, size, alpha=False)
    rgba = np.ones((size, size, 4), np.float32)
    rgba[..., :3] = tex[::-1] / 255.0
    image.pixels.foreach_set(rgba.ravel())
    image.file_format = "JPEG"
    image.pack()

    part_of = {"skin": "Skin", "hair": "Hair", "top": "Top", "bottom": "Bottom", "shoes": "Shoes"}

    J = joints_for(fig, shape)
    arm = armature(name, J, h)
    weights = Weights(J, shape)
    eye_v = np.arange(len(verts)) >= len(bv)
    w_all = weights(verts, head_only=eye_v)
    w_all = smooth_weights(w_all, body_faces, len(verts), rounds=3)
    log("weights")
    objects = {}
    body_uvs = uvs[~is_eye]

    def skin_part(obj, used):
        rig.skin(obj, arm, {k: v[used] for k, v in w_all.items()})
    for key, part in part_of.items():
        sel = labels == key
        if not sel.any():
            continue
        mat = image_material(f"{name}_{part}", image, ROUGHNESS[part])
        obj, used = make_part(f"{name}_{part}", verts * h, body_faces[sel], body_uvs[sel], normals, mat)
        skin_part(obj, used)
        objects[part] = obj
    mat = image_material(f"{name}_Face", image, ROUGHNESS["Face"])
    obj, used = make_part(f"{name}_Face", verts * h, faces[is_eye], uvs[is_eye], normals, mat)
    skin_part(obj, used)
    objects["Face"] = obj

    # the rooster's shades, sized so the lenses sit on the sheet's eyes
    ex = abs(float(fig.x_of("front", fig.eye_r[0])) - float(fig.x_of("front", fig.eye_l[0]))) / 2
    eye_front = min(ev[:, 1].min() for ev in parts_v[1:3])
    k = ex / 0.0505
    # bring the pair forward until no part of the face or eyes pokes through the curved lenses
    wrap = 0.16 * k
    reach = 0.0905 * k
    need = eye_front - 0.005
    for x in np.linspace(-reach, reach, 13):
        for dz in (-0.024 * k, 0.0, 0.024 * k):
            try:
                y = front_surface(shape, x, fig.z_eye + dz)
            except IndexError:
                continue
            need = min(need, y - x * x / (2 * wrap) - 0.005)
    centre = np.array([0.0, need, fig.z_eye + 0.004])
    for label, style in cfg.get("eyewear", []):
        if label != "Sunglasses":
            continue
        objects[label] = eyewear.add(f"{name}_{label}", style, arm, h * k, tuple(centre / k),
                                     face_wrap=0.16, arm_length=0.135, arm_spread=0.03)
    if clips:
        anim = rig.Animator(arm)
        founder_anims.add_clips(anim, h)
        anim.finish()
    rig.export_glb(out_path)
    return {k: len(o.data.polygons) for k, o in objects.items()}, float(seen.mean())


if __name__ == "__main__":
    args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else sys.argv[1:]
    clips = "--no-clips" not in args
    size = 2048
    if "--size" in args:
        size = int(args[args.index("--size") + 1])
        del args[args.index("--size"):args.index("--size") + 2]
    tex = None
    if "--texture" in args:
        tex = args[args.index("--texture") + 1]
        del args[args.index("--texture"):args.index("--texture") + 2]
    args = [a for a in args if not a.startswith("--")]
    counts, seen = build(args[0], args[1], args[2], clips=clips, size=size, save_texture=tex)
    print(counts, "total", sum(counts.values()))
