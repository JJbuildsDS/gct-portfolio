"""Lays a founder's concept sheet onto a mesh as an image texture.

Every texel of the texture is placed back on the body, and its colour is read
from the sheet views that can see it: the front view for parts that face
forward, the back view for the back, the side view (mirrored for the other
side) for the flanks. A view only counts where nothing stands between it and
the texel, so a hand in front of a thigh does not end up painted on the thigh.

Everything here works in the unit space of sheet_shape (soles to hair top is
one unit, left on +x, facing -y).
"""
import numpy as np
from scipy import ndimage

import sheet_shape


def raster(tri2d, depth, width, height):
    """Rasterise triangles (T, 3, 2 pixel coords) with a depth test.

    Returns the winning triangle per pixel (-1 where empty) and the
    barycentric weights (H, W, 3). Smaller depth wins.
    """
    T = len(tri2d)
    zbuf = np.full(width * height, np.inf)
    lo = np.floor(tri2d.min(axis=1)).astype(int)
    hi = np.ceil(tri2d.max(axis=1)).astype(int)
    lo = np.clip(lo, 0, [width - 1, height - 1])
    hi = np.clip(hi, 0, [width - 1, height - 1])
    size = (hi - lo + 1)
    order = np.argsort(size.max(axis=1))
    side = size.max(axis=1)[order].astype(np.int64)
    hits = []           # (pixel index, triangle, b0, b1, b2, depth)
    start = 0
    budget = 4e5        # candidate pixels per chunk
    while start < T:
        cost = np.arange(1, T - start + 1) * side[start:] ** 2
        n = max(1, int(np.searchsorted(cost, budget, side="right")))
        idx = order[start:start + n]
        s = int(size[idx].max())
        oy, ox = np.mgrid[0:s, 0:s]
        px = lo[idx, 0][:, None, None] + ox[None]
        py = lo[idx, 1][:, None, None] + oy[None]
        a, b, c = tri2d[idx, 0], tri2d[idx, 1], tri2d[idx, 2]
        v0, v1 = b - a, c - a
        den = v0[:, 0] * v1[:, 1] - v1[:, 0] * v0[:, 1]
        ok_t = np.abs(den) > 1e-12
        den = np.where(ok_t, den, 1.0)
        qx = px + 0.5 - a[:, 0][:, None, None]
        qy = py + 0.5 - a[:, 1][:, None, None]
        l1 = (qx * v1[:, 1][:, None, None] - v1[:, 0][:, None, None] * qy) / den[:, None, None]
        l2 = (v0[:, 0][:, None, None] * qy - qx * v0[:, 1][:, None, None]) / den[:, None, None]
        l0 = 1 - l1 - l2
        eps = -1e-4
        inside = (l0 >= eps) & (l1 >= eps) & (l2 >= eps) & ok_t[:, None, None]
        inside &= (px <= hi[idx, 0][:, None, None]) & (py <= hi[idx, 1][:, None, None])
        ti, yy, xx = np.nonzero(inside)
        if len(ti):
            d = depth[idx[ti]]
            dz = l0[ti, yy, xx] * d[:, 0] + l1[ti, yy, xx] * d[:, 1] + l2[ti, yy, xx] * d[:, 2]
            pix = py[ti, yy, xx] * width + px[ti, yy, xx]
            hits.append((pix, idx[ti], l0[ti, yy, xx], l1[ti, yy, xx], l2[ti, yy, xx], dz))
        start += n
    pix = np.concatenate([h[0] for h in hits])
    tri = np.concatenate([h[1] for h in hits])
    bary = np.stack([np.concatenate([h[k] for h in hits]) for k in (2, 3, 4)], axis=1)
    dz = np.concatenate([h[5] for h in hits])
    np.minimum.at(zbuf, pix, dz)
    win = dz <= zbuf[pix] + 1e-12
    out_tri = np.full(width * height, -1, dtype=np.int64)
    out_bary = np.zeros((width * height, 3))
    out_tri[pix[win]] = tri[win]
    out_bary[pix[win]] = bary[win]
    zbuf[np.isinf(zbuf)] = np.nan
    return out_tri.reshape(height, width), out_bary.reshape(height, width, 3), zbuf.reshape(height, width)


class Projector:
    """Reads colours for points on the body from the sheet views."""

    # view name, image, sign used to mirror x, the axis it looks along and which way
    CAMERAS = {
        "front": ("front", 1.0, 1, 1.0),       # depth = y (nearer is smaller y)
        "back": ("back", 1.0, 1, -1.0),        # depth = -y
        "right": ("side", 1.0, 0, 1.0),        # the side view shows the right side: depth = x
        "left": ("side", -1.0, 0, -1.0),       # the same view mirrored for the left: depth = -x
    }

    def __init__(self, fig, verts, faces, erode=3):
        self.fig = fig
        self.depth = {}
        for cam, (view, mirror, axis, sign) in self.CAMERAS.items():
            v = fig.views[view]
            p = verts * np.array([mirror, 1.0, 1.0])
            col, row = self.pixel(cam, p)
            tri2d = np.stack([col[faces], row[faces]], axis=-1)
            dep = (sign * verts[:, axis])[faces]
            _, _, zbuf = raster(tri2d, dep, v.w, v.h)
            # a texel near an outline can fall just outside it: widen the depth map by a pixel
            filled = np.where(np.isnan(zbuf), np.inf, zbuf)
            grown = ndimage.grey_erosion(filled, size=3)
            zbuf = np.where(np.isnan(zbuf), grown, zbuf)
            self.depth[cam] = zbuf
        # sample only well inside the figure, so an outline pixel never brings in backdrop
        self.inner = {k: ndimage.binary_erosion(v.mask, iterations=erode) for k, v in fig.views.items()}
        self.deep = {k: ndimage.binary_erosion(v.mask, iterations=14) for k, v in fig.views.items()}

    def pixel(self, cam, p):
        view = self.CAMERAS[cam][0]
        if cam == "left":
            p = p * np.array([-1.0, 1.0, 1.0])
        col = self.fig.col_of(view, p)
        row = self.fig.row_of(view, p[..., 2])
        return col, row

    def hair_mask(self):
        """The front view's hair: the largest dark patch (brows and beard are separate)."""
        if getattr(self, "_hair", None) is None:
            v = self.fig.views["front"]
            dark = (v.img.max(axis=2) < 110) & v.mask
            dark[int(round(self.fig.row_of("front", self.fig.z_eye - 0.07))):] = False   # not the hoodie
            lab, n = ndimage.label(dark)
            sizes = ndimage.sum(dark, lab, range(1, n + 1)) if n else []
            self._hair = (lab == 1 + int(np.argmax(sizes))) if n else dark
        return self._hair

    def colours(self, points, normals, power=8.0, tol=0.005, head_z=None, only=None, hair_z=None):
        """Colour (sRGB 0..255 floats), how well seen (0..1) and whether any
        view sees the point at all, for each point."""
        n = len(points)
        total = np.zeros((n, 3))
        wsum = np.zeros(n)
        best_w = np.zeros(n)
        best_c = np.zeros((n, 3))
        facing = {
            "front": np.clip(-normals[:, 1], 0, None), "back": np.clip(normals[:, 1], 0, None),
            "right": np.clip(-normals[:, 0], 0, None), "left": np.clip(normals[:, 0], 0, None),
        }
        for cam, (view, mirror, axis, sign) in self.CAMERAS.items():
            if only is not None and cam not in only:
                continue
            v = self.fig.views[view]
            col, row = self.pixel(cam, points)
            w = facing[cam] ** power
            if head_z is not None and cam == "front":
                # the face reads best from the front view: let it reach further round the head
                w = w * np.where(points[:, 2] > head_z, 4.0, 1.0)
            ci = np.clip(np.round(col).astype(int), 0, v.w - 1)
            ri = np.clip(np.round(row).astype(int), 0, v.h - 1)
            d = sign * points[:, axis]
            zb = self.depth[cam][ri, ci]
            seen = np.isfinite(zb) & (d <= zb + tol)
            # A view that only grazes a point (the top of the head) would read the
            # very edge of the drawing, where highlights and backdrop are. Read such
            # points from deeper inside the figure.
            grazing = facing[cam] < 0.35
            for key, mask, pick in ((f"inner{cam}", self.inner[view], ~grazing), (f"deep{cam}", self.deep[view], grazing)):
                near = v.nearest(key, mask)
                outside = ~mask[ri, ci] & pick
                col = np.where(outside, near[1][ri, ci], col)
                row = np.where(outside, near[0][ri, ci], row)
            c = v.sample(col, row)
            if cam == "front":
                front_c, front_ok = c, seen & (facing[cam] > 0.45)
                front_hair = self.hair_mask()[np.clip(np.round(row).astype(int), 0, v.h - 1),
                                              np.clip(np.round(col).astype(int), 0, v.w - 1)]
            take = w * seen
            total += c * take[:, None]
            wsum += take
            # the fallback: the best view that sees the point at all, however grazing
            score = (facing[cam] + 1e-3) * seen
            better = score > best_w
            best_w = np.where(better, score, best_w)
            best_c = np.where(better[:, None], c, best_c)
        out = np.where(wsum[:, None] > 1e-4, total / np.maximum(wsum, 1e-9)[:, None], best_c)
        if hair_z is not None and (only is None or "front" in only):
            # Where the front view shows hair at the temples, the side view shows
            # skin there (the sideburn sits further back in that drawing). The
            # front view's hair wins, so the temples do not come out as bare wedges.
            hair = front_ok & (points[:, 2] > hair_z) & front_hair
            out[hair] = front_c[hair]
        return out, np.clip(wsum, 0, 1), best_w > 0


def bake(proj, verts, normals, faces, uvs, size=2048, pad=6, head_z=None, only=None, face_labels=None, refs=None,
         strict_below=None, keep=None, hair_z=None):
    """Fill a size x size texture. uvs: (T, 3, 2) per face corner in 0..1.

    face_labels (one part name per face) and refs (part name -> sRGB) let the
    bake drop colours that belong to another part: where the sheet's hand
    hangs in front of the hip, the hip must not come out skin coloured."""
    tri2d = np.stack([uvs[..., 0] * size, (1.0 - uvs[..., 1]) * size], axis=-1)
    tri, bary, _ = raster(tri2d, np.zeros((len(faces), 3)), size, size)
    have = tri >= 0
    t = tri[have]
    b = bary[have]
    corners = faces[t]
    p = (verts[corners] * b[..., None]).sum(axis=1)
    nrm = (normals[corners] * b[..., None]).sum(axis=1)
    nrm /= np.linalg.norm(nrm, axis=1, keepdims=True) + 1e-12
    img = np.zeros((size, size, 3))
    seen = np.zeros((size, size))
    rgb, w, known = proj.colours(p, nrm, head_z=head_z, only=only, hair_z=hair_z)
    # nothing on the sheet shows a surface that faces the floor (soles, under the chin)
    known &= nrm[:, 2] > -0.6
    if face_labels is not None:
        from sheet_paint import to_lab
        names = list(refs)
        ref_lab = to_lab(np.array([refs[k] for k in names], dtype=np.float64))
        lab = to_lab(rgb)
        d = np.stack([np.sqrt((((lab - r) * np.array([0.6, 1.0, 1.0])) ** 2).sum(axis=1)) for r in ref_lab], axis=1)
        nearest = np.array(names)[np.argmin(d, axis=1)]
        mine = face_labels[t]
        # clothes and shoes keep their own colours; skin and hair may carry brows, lips, stubble
        strict = np.isin(mine, ["bottom", "shoes"])
        if strict_below is not None:
            strict |= (mine == "top") & (p[:, 2] < strict_below)
        # backdrop and floor shadow are never part of the figure
        bg = np.median([v.bg for v in proj.fig.views.values()], axis=0)
        bg_lab = to_lab(np.array([bg, bg * 0.86]))
        d_bg = np.min([np.sqrt((((lab - r) * np.array([0.6, 1.0, 1.0])) ** 2).sum(axis=1)) for r in bg_lab], axis=0)
        backdrop = d_bg < d.min(axis=1)
        known &= ~(strict & ((nearest != mine) | backdrop | (sheet_shape.skin_mask(rgb) & (mine != "skin"))))
        # a grazing view can still land just outside the drawn outline: the
        # backdrop's cream never belongs on skin, hair or clothes
        known &= ~(backdrop & (mine != "shoes"))
    if keep is not None:
        # a caller's own rule for colours to replace (for example eyeball texels outside the drawn eye)
        rgb = keep(p, nrm, rgb)
    img[have] = rgb
    seen[have] = w
    # Points no view can see (under the chin, inside the elbow) take the colour
    # of the nearest seen points of the same part on the surface itself. (The
    # nearest texel in the texture can sit on another island, far away on the body.)
    from scipy.spatial import cKDTree
    labels_t = face_labels[t] if face_labels is not None else np.zeros(len(t), int)
    flat = img[have]
    for name in np.unique(labels_t):
        mine = labels_t == name
        good = mine & known
        bad = mine & ~known
        if not bad.any():
            continue
        if not good.any():
            flat[bad] = refs[name] if refs is not None else flat[good].mean(axis=0)
            continue
        gi = np.nonzero(good)[0]
        if len(gi) > 200000:
            gi = gi[:: len(gi) // 200000 + 1]
        dist, nb = cKDTree(p[gi]).query(p[bad], k=6)
        wgt = 1.0 / (dist + 1e-3)
        flat[bad] = (flat[gi][nb] * wgt[..., None]).sum(axis=1) / wgt.sum(axis=1, keepdims=True)
    img[have] = flat
    # bleed colour past island edges so filtering never picks up black
    _, idx = ndimage.distance_transform_edt(~have, return_indices=True)
    grow = ndimage.binary_dilation(have, iterations=pad)
    img[grow & ~have] = img[idx[0][grow & ~have], idx[1][grow & ~have]]
    return np.clip(img, 0, 255).astype(np.uint8), have, seen


def label_faces(proj, verts, normals, faces, refs, allowed):
    """Pick a part (hair, skin, top...) for each face from the sheet colour
    at its centre. refs: name -> sRGB. allowed(points) -> name -> bool mask."""
    centre = verts[faces].mean(axis=1)
    nrm = normals[faces].mean(axis=1)
    nrm /= np.linalg.norm(nrm, axis=1, keepdims=True) + 1e-12
    rgb, _, _ = proj.colours(centre, nrm)
    from sheet_paint import to_lab
    lab = to_lab(rgb)
    names = list(refs)
    ref_lab = to_lab(np.array([refs[k] for k in names], dtype=np.float64))
    d = np.stack([np.sqrt((((lab - r) * np.array([0.6, 1.0, 1.0])) ** 2).sum(axis=1)) for r in ref_lab], axis=1)
    ok = allowed(centre)
    for i, name in enumerate(names):
        d[~ok[name], i] = np.inf
    return np.array(names)[np.argmin(d, axis=1)], rgb


def smooth_labels(labels, faces, rounds=4):
    """Majority vote over neighbouring faces, to clean up speckles."""
    n = len(faces)
    edges = {}
    for f, tri in enumerate(faces):
        for a, b in ((tri[0], tri[1]), (tri[1], tri[2]), (tri[2], tri[0])):
            key = (min(a, b), max(a, b))
            edges.setdefault(key, []).append(f)
    nbr = [[] for _ in range(n)]
    for fs in edges.values():
        if len(fs) == 2:
            nbr[fs[0]].append(fs[1])
            nbr[fs[1]].append(fs[0])
    labels = labels.copy()
    for _ in range(rounds):
        new = labels.copy()
        for f in range(n):
            if not nbr[f]:
                continue
            vals, counts = np.unique(labels[nbr[f]], return_counts=True)
            if counts.max() >= 2 and vals[np.argmax(counts)] != labels[f]:
                new[f] = vals[np.argmax(counts)]
        labels = new
    return labels
