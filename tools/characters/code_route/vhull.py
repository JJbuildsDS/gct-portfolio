"""Rounded two-view hull: the solid whose front and side outlines are the concept's outlines.

The front outline, as a 2D distance field in x and z, is pushed straight back along y; the side
outline, as a 2D distance field in y and z, is pushed straight across along x. Their intersection
(the "visual hull") shows exactly the concept's front outline from the front camera and exactly its
side outline from the side camera. A plain intersection has box corners, so the two fields are joined
with a smooth maximum whose radius follows the local thickness of the part (wide for the torso,
small for fingers), which rounds the corners without moving the outline seen from either camera.

Each garment is then this hull cut by its own sculpt grown by a margin, so the sculpt decides the
depth and roundness of the limbs and which garment owns which region, and the hull decides the
outline. Only outlines are read from the concept, never its colours or pixels as a texture.
"""
import numpy as np
from PIL import Image
from scipy import ndimage

H_M = 1.25


VBLUR = 6.0


def _sdf2d(mask, smooth=1.0):
    inside = ndimage.distance_transform_edt(mask)
    outside = ndimage.distance_transform_edt(~mask)
    d = np.where(mask, -(inside - 0.5), outside - 0.5).astype(np.float32)
    if smooth:
        d = ndimage.gaussian_filter(d, smooth)
    return d


def _sdf_rows(mask, cap=100.0):
    """Signed distance along each row only (pixels), capped. Used for the rounding so that it never
    pulls the top of the hair or the soles inward: it acts within each horizontal slice."""
    big = 1e6
    inside = ndimage.distance_transform_edt(mask, sampling=(big, 1.0))
    outside = ndimage.distance_transform_edt(~mask, sampling=(big, 1.0))
    d = np.where(mask, -(inside - 0.5), outside - 0.5)
    return np.clip(d, -cap, cap).astype(np.float32)


def _run_halfwidth(mask):
    """For every pixel inside the mask, half the length of its horizontal run; outside pixels take
    the value of the nearest inside pixel."""
    hw = np.zeros(mask.shape, np.float32)
    for r in range(mask.shape[0]):
        xs = np.nonzero(mask[r])[0]
        if not len(xs):
            continue
        parts = np.split(xs, np.nonzero(np.diff(xs) > 1)[0] + 1)
        for p in parts:
            hw[r, p[0]:p[-1] + 1] = (p[-1] - p[0] + 1) / 2.0
    if mask.any():
        _, (ir, ic) = ndimage.distance_transform_edt(~mask, return_indices=True)
        hw = hw[ir, ic]
    return ndimage.gaussian_filter(hw, 2.0)


class View:
    def __init__(self, mask, lm, kind, side_y0=-0.014):
        self.kind = kind
        self.r0, self.r1 = lm["figure_px"][0], lm["figure_px"][1]
        self.s = H_M / (self.r1 - self.r0)
        self.cx = lm["head_centre_col"]
        self.y0 = side_y0
        self.d = _sdf2d(mask) * self.s
        # the row distances and run half-widths are also blurred down the image (VBLUR px): row-to-row
        # jumps in them made horizontal stripes on the sleeves and trousers up to v12
        self.dr = ndimage.gaussian_filter(_sdf_rows(mask), (VBLUR, 1.0)) * self.s
        self.t = ndimage.gaussian_filter(_run_halfwidth(mask), (VBLUR, 0.0)) * self.s

    def rc(self, p):
        z = p[..., 2]
        row = self.r1 - z / self.s
        if self.kind == "front":
            col = self.cx + p[..., 0] / self.s
        else:
            col = self.cx - (p[..., 1] - self.y0) / self.s
        return row, col

    def sample(self, arr, p):
        row, col = self.rc(p)
        coords = np.stack([row.ravel(), col.ravel()])
        out = ndimage.map_coordinates(arr, coords, order=1, mode="nearest")
        # beyond the image the outline is far away: grow the distance with the overshoot
        h, w = arr.shape
        over = np.maximum(np.maximum(-coords[0], coords[0] - (h - 1)), 0) + np.maximum(np.maximum(-coords[1], coords[1] - (w - 1)), 0)
        return out.reshape(row.shape), over.reshape(row.shape) * self.s


class VisualHull:
    def __init__(self, front_mask, side_mask, lm_front, lm_side, side_y0=-0.014, kmax=0.07, kfrac=0.85):
        self.f = View(front_mask, lm_front, "front", side_y0)
        self.sd = View(side_mask, lm_side, "side", side_y0)
        self.kmax, self.kfrac = kmax, kfrac

    def __call__(self, p):
        a, oa = self.f.sample(self.f.d, p)
        b, ob = self.sd.sample(self.sd.d, p)
        a = a + oa; b = b + ob
        ar, _ = self.f.sample(self.f.dr, p)
        br, _ = self.sd.sample(self.sd.dr, p)
        ta, _ = self.f.sample(self.f.t, p)
        tb, _ = self.sd.sample(self.sd.t, p)
        k = np.clip(self.kfrac * np.minimum(ta, tb), 0.003, self.kmax)
        # corners rounded within each horizontal slice (polynomial smooth max of the row distances,
        # per-point radius), then held exactly inside both 2D outlines
        h = np.clip(0.5 - 0.5 * (br - ar) / k, 0.0, 1.0)
        rnd = br + (ar - br) * h + k * h * (1 - h)
        return np.maximum(np.maximum(rnd, a), b).astype(np.float32)


def load(concept_dir, mask_fn, lm_front, lm_side, side_y0=-0.014):
    fm = mask_fn(np.asarray(Image.open(f"{concept_dir}/concept_front.png").convert("RGB")))
    sm = mask_fn(np.asarray(Image.open(f"{concept_dir}/concept_side.png").convert("RGB")))
    return VisualHull(fm, sm, lm_front, lm_side, side_y0)


def torso_halfwidth(front_mask, lm, zs):
    """Half width of the central run (the torso) of the front outline at each height, for cutting
    the sleeves off the torso below the armpit."""
    r0, r1 = lm["figure_px"][0], lm["figure_px"][1]
    s = H_M / (r1 - r0); cx = lm["head_centre_col"]
    out = []
    for z in zs:
        r = int(round(r1 - z / s))
        row = front_mask[r]
        c = int(round(cx))
        if not row[c]:
            out.append(np.nan); continue
        a = c
        while a > 0 and row[a - 1]:
            a -= 1
        b = c
        while b < len(row) - 1 and row[b + 1]:
            b += 1
        out.append(max(cx - a, b - cx) * s)
    return np.array(out)


def outer_extent(front_mask, lm, zs):
    """Outermost figure column on each side of the front outline at each height, as |x| in metres
    (the mean of the two sides). Used for the sleeve tubes."""
    r0, r1 = lm["figure_px"][0], lm["figure_px"][1]
    s = H_M / (r1 - r0); cx = lm["head_centre_col"]
    out = []
    for z in zs:
        r = int(round(r1 - z / s))
        xs = np.nonzero(front_mask[r])[0]
        out.append(np.nan if not len(xs) else 0.5 * ((cx - xs.min()) + (xs.max() - cx)) * s)
    return np.array(out)
