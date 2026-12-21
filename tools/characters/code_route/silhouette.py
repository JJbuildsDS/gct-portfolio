"""Outline fitting: rounded hulls built from the concept's front and side outlines.

For each height and each garment, the front view gives the left and right edge and the side view
gives the front and back edge. The hull at that height is the ellipse that touches all four edges,
so a solid cut to it shows exactly the concept's outline from the front and from the side, while
staying round in between (no box corners in a three-quarter view).

The sculpted garment keeps its own relief (folds, pocket, rolls, rib) inside a thin band under the
hull: final = (sculpt united with the hull shrunk by `band`) cut by the hull.

Only outlines are read from the concept, never its colours or pixels as a texture.
"""
import numpy as np
from PIL import Image
from skimage import color as skcolor

H_M = 1.25          # figure height in metres, sole to hair top


class Outline:
    def __init__(self, front_png, side_png, lm_front, lm_side, mask_fn, side_y_of_centre=-0.014):
        self.views = {}
        for view, png, lm in (("front", front_png, lm_front), ("side", side_png, lm_side)):
            img = np.asarray(Image.open(png).convert("RGB"))
            L = skcolor.rgb2lab(img.astype(np.float32) / 255.0)
            m = mask_fn(img)
            r0, r1 = lm["figure_px"][0], lm["figure_px"][1]
            s = H_M / (r1 - r0)
            cx = lm["head_centre_col"]
            l, a, b = L[..., 0], L[..., 1], L[..., 2]
            cls = {
                "figure": m,
                "dark": m & (l < 36),
                "beige": m & (l > 38) & (l < 80) & (a < 12) & (b > 11),
                "skin": m & (a > 11) & (l > 38),
            }
            self.views[view] = dict(m=m, cls=cls, r0=r0, r1=r1, s=s, cx=cx, w=img.shape[1])
        self.side_y0 = side_y_of_centre

    # pixel <-> metres
    def row_of(self, view, z):
        v = self.views[view]
        return v["r1"] - z / v["s"]

    def x_of_col(self, c):
        v = self.views["front"]
        return (c - v["cx"]) * v["s"]

    def y_of_col(self, c):
        v = self.views["side"]
        return -(c - v["cx"]) * v["s"] + self.side_y0

    def runs(self, view, cls, row):
        v = self.views[view]
        row = int(round(row))
        if row < 0 or row >= v["m"].shape[0]:
            return []
        xs = np.nonzero(v["cls"][cls][row])[0]
        if not len(xs):
            return []
        parts = np.split(xs, np.nonzero(np.diff(xs) > 1)[0] + 1)
        return [(p[0] - 0.5, p[-1] + 0.5) for p in parts if len(p) >= 3]


def ellipse_sdf(x, y, xc, ax, yc, ay):
    ax = np.maximum(ax, 1e-4); ay = np.maximum(ay, 1e-4)
    q = np.hypot((x - xc) / ax, (y - yc) / ay)
    return (q - 1.0) * np.minimum(ax, ay)


class Hull:
    """Hull of one garment. For each height, one ellipse per front run of the garment's colour class;
    the depth comes from the side view's run (or from `depth_fn` for limbs that the side view hides).
    The distance field is precomputed on a 2 mm grid and read back with trilinear interpolation."""

    def __init__(self, outline, z_lo, z_hi, front_cls, side_cls, xy_box, pick=None, depth_fn=None,
                 ramp=0.012, cell=0.002, side_pick="largest"):
        from scipy import ndimage  # noqa: F401
        o = outline
        self.z_lo, self.z_hi, self.ramp, self.cell = z_lo, z_hi, ramp, cell
        (x0, y0), (x1, y1) = xy_box
        self.lo = np.array([x0, y0, z_lo - ramp])
        xs = np.arange(x0, x1 + 1e-9, cell); ys = np.arange(y0, y1 + 1e-9, cell)
        zs = np.arange(z_lo - ramp, z_hi + ramp + 1e-9, cell)
        X, Y = np.meshgrid(xs, ys, indexing="ij")
        self.E = np.ones((len(xs), len(ys), len(zs)), np.float32)
        self.ell = []
        for k, z in enumerate(zs):
            zc = min(max(z, z_lo), z_hi)
            fr = [(o.x_of_col(a), o.x_of_col(b)) for a, b in o.runs("front", front_cls, o.row_of("front", zc))]
            sr = [(o.y_of_col(b), o.y_of_col(a)) for a, b in o.runs("side", side_cls, o.row_of("side", zc))]
            if pick:
                fr = pick(zc, fr)
            if side_pick == "largest" and sr:
                sr = [max(sr, key=lambda r: r[1] - r[0])]
            d = np.ones_like(X)
            row = []
            for fx0, fx1 in fr:
                xc, ax = (fx0 + fx1) / 2, (fx1 - fx0) / 2
                got = depth_fn(zc, xc, ax, sr) if depth_fn else None
                if got is None:
                    if not sr:
                        continue
                    yc, ay = (sr[0][0] + sr[0][1]) / 2, (sr[0][1] - sr[0][0]) / 2
                else:
                    yc, ay = got
                row.append((xc, ax, yc, ay))
                d = np.minimum(d, ellipse_sdf(X, Y, xc, ax, yc, ay))
            self.ell.append(row)
            self.E[:, :, k] = d
        self.shape = np.array(self.E.shape)

    def __call__(self, p):
        from scipy import ndimage
        idx = (p.reshape(-1, 3) - self.lo) / self.cell
        inside = np.all((idx >= 0) & (idx <= self.shape - 1), axis=1)
        out = np.ones(len(idx), np.float32)
        if inside.any():
            out[inside] = ndimage.map_coordinates(self.E, idx[inside].T, order=1, mode="nearest")
        return out.reshape(p.shape[:-1]), inside.reshape(p.shape[:-1])

    def weight(self, z):
        """1 inside the fitted height range, ramping to 0 over `ramp` beyond both ends."""
        return np.clip(1 - np.maximum(self.z_lo - z, z - self.z_hi) / self.ramp, 0, 1)


def fit(sculpt_d, hull, p, band=0.006, k=0.003):
    """Sculpt relief inside a band under the hull, outline from the hull."""
    from sdf import smin, smax
    e, inside = hull(p)
    w = hull.weight(p[..., 2]) * inside
    e_fill = np.where(w > 0, e + band + (1 - w) * 0.05, 1.0)
    e_cut = np.where(w > 0, e - (1 - w) * 0.05, -1.0)
    d = smin(sculpt_d, e_fill, k)
    return smax(d, e_cut, k)
