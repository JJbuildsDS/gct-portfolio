"""A founder's shape read straight from the approved concept sheet.

The sheet shows the figure from the front, the side and the back on a plain
backdrop. This module reads each view's outline and turns it into a solid:
every horizontal slice of the body is a set of rounded cross-sections whose
widths come from the front view and whose depths come from the side view.
The result matches the sheet's outline exactly from the front and closely
from the side, so the sheet itself can then be laid on as a texture.

Space: one unit from the soles to the top of the hair, the character's left
on +x, facing -y, feet on z = 0 (the same space as founder_base).

The sheets are private and are not in this repository. Pass their path.
"""
import numpy as np
from PIL import Image
from scipy import ndimage
from scipy.interpolate import RegularGridInterpolator
from skimage.morphology import convex_hull_image

import sheet_paint

VIEWS = ("front", "side", "back")


def runs(row, min_len=3, join=3):
    """Runs of True in a 1-D mask as (start, end) pairs, joining small gaps."""
    idx = np.flatnonzero(np.diff(np.concatenate([[0], row.astype(np.int8), [0]])))
    pairs = list(zip(idx[::2], idx[1::2] - 1))
    out = []
    for a, b in pairs:
        if out and a - out[-1][1] <= join:
            out[-1] = (out[-1][0], b)
        else:
            out.append((a, b))
    return [(a, b) for a, b in out if b - a + 1 >= min_len]


def skin_mask(img):
    """Skin is warmer than anything else on the sheets: red well above green and blue."""
    r, g, b = img[..., 0], img[..., 1], img[..., 2]
    return (r > 140) & (r - g > 42) & (r - b > 65)


def shoe_outline(view, height_share=0.11, threshold=20.0, pad=70):
    """White shoes sit on a cream backdrop and barely differ in colour, so the
    colour mask misses them. Their edges are clear, though: take the convex
    hull of strong edges below the trouser hems, one hull per foot."""
    img = view.img
    g = ndimage.gaussian_filter(img.mean(axis=2), 1.0)
    grad = np.hypot(ndimage.sobel(g, 0), ndimage.sobel(g, 1))
    h = view.sole - view.top
    r0 = int(view.sole - height_share * h)
    out = np.zeros(view.mask.shape, bool)
    for c0, c1 in runs(view.mask[r0], min_len=20, join=10):
        x0, x1 = max(0, c0 - pad), min(img.shape[1], c1 + pad)
        y0, y1 = r0, min(img.shape[0], view.sole + 25)
        edges = grad[y0:y1, x0:x1] > threshold
        lab, n = ndimage.label(ndimage.binary_dilation(edges, iterations=3))
        if n == 0:
            continue
        sizes = ndimage.sum(edges, lab, range(1, n + 1))
        biggest = lab == 1 + int(np.argmax(sizes))
        out[y0:y1, x0:x1] |= convex_hull_image(biggest & edges)
    return out


class Figure:
    """The three views of one sheet, with pixel to model mappings."""

    def __init__(self, stem, skin_hex):
        self.views = {v: sheet_paint.View(f"{stem}-{v}.png") for v in VIEWS}
        for view in self.views.values():
            shoes = shoe_outline(view)
            band = np.zeros_like(shoes)
            band[int(view.sole - 0.11 * (view.sole - view.top)):] = True
            # in the shoe band the colour mask also catches the floor shadow, so the shoes' outline wins there
            view.mask = ndimage.binary_fill_holes((view.mask & ~band) | shoes)
            rows = np.where(view.mask.any(axis=1))[0]
            view.top, view.sole = int(rows.min()), int(rows.max())
            # soften the outline more up and down than across: a single curl or fold on the
            # outline must not become a ring around the whole slice
            view.soft = ndimage.gaussian_filter(view.mask.astype(np.float32), (5.0, 1.5)) > 0.5
            view.scale = float(view.sole - view.top)          # pixels per unit
        f, s, b = self.views["front"], self.views["side"], self.views["back"]
        self.skin_rgb = sheet_paint.hex_rgb(skin_hex)
        self.eye_l, self.eye_r = sheet_paint.find_eyes(f, self.skin_rgb)
        f.centre = (self.eye_l[0] + self.eye_r[0]) / 2.0
        # the back view is centred on its head at the same height as the eyes
        z_eye = self.z_of("front", (self.eye_l[1] + self.eye_r[1]) / 2.0)
        r = int(round(self.row_of("back", z_eye)))
        head = max(runs(b.mask[r]), key=lambda ab: ab[1] - ab[0])
        b.centre = (head[0] + head[1]) / 2.0
        # the side view is centred on the body at hip height
        r = int(round(self.row_of("side", 0.36)))
        c = runs(s.mask[r], join=12)
        c = max(c, key=lambda ab: ab[1] - ab[0])
        s.centre = (c[0] + c[1]) / 2.0
        self.z_eye = z_eye

    # ---- mappings (unit model space <-> pixels)
    def row_of(self, view, z):
        v = self.views[view]
        return v.sole - np.asarray(z) * v.scale

    def z_of(self, view, row):
        v = self.views[view]
        return (v.sole - np.asarray(row)) / v.scale

    def col_of(self, view, p):
        """Image column of model points: x for front and back, y for the side."""
        v = self.views[view]
        if view == "front":
            return v.centre + p[..., 0] * v.scale
        if view == "back":
            return v.centre - p[..., 0] * v.scale
        return v.centre - p[..., 1] * v.scale              # the side view looks at the right side

    def x_of(self, view, col):
        v = self.views[view]
        return (np.asarray(col) - v.centre) / v.scale * (1 if view == "front" else -1)

    def y_of_side(self, col):
        v = self.views["side"]
        return (v.centre - np.asarray(col)) / v.scale


class Shape:
    """Rounded slices stacked into a solid, plus the landmarks the rig needs."""

    def __init__(self, fig, cell=0.0025):
        self.fig = fig
        self.cell = cell
        f, s = fig.views["front"], fig.views["side"]
        self._find_landmarks()
        self._side_profile()
        self._head_outline()
        self._head_layers()
        self.lo = np.array([-0.40, -0.26, -0.03])
        self.hi = np.array([0.40, 0.26, 1.05])
        self.xs = np.arange(self.lo[0], self.hi[0] + 1e-9, cell)
        self.ys = np.arange(self.lo[1], self.hi[1] + 1e-9, cell)
        self.zs = np.arange(self.lo[2], self.hi[2] + 1e-9, cell)
        self.parts = {}            # z index -> list of (kind, xc, a, yc, b, p)
        vol = np.empty((len(self.xs), len(self.ys), len(self.zs)), np.float32)
        X, Y = np.meshgrid(self.xs, self.ys, indexing="ij")
        for k, z in enumerate(self.zs):
            ell = self.slice_parts(z)
            self.parts[k] = ell
            vol[:, :, k] = self._slice_field(X, Y, ell)
        # above the crown and below the soles, continue the field as a distance
        # to the last slice, so the ends close as smooth caps instead of a cliff
        filled = [k for k, ell in self.parts.items() if ell]
        k0, k1 = min(filled), max(filled)
        for k in range(k1 + 1, len(self.zs)):
            vol[:, :, k] = np.sqrt(np.clip(vol[:, :, k1], 0, None) ** 2 + ((k - k1) * cell) ** 2)
        for k in range(0, k0):
            vol[:, :, k] = np.sqrt(np.clip(vol[:, :, k0], 0, None) ** 2 + ((k0 - k) * cell) ** 2)
        vol = ndimage.gaussian_filter(vol, (1.2, 1.2, 2.5))
        # flat soles: nothing below the floor
        vol = np.maximum(vol, -self.zs[None, None, :].astype(np.float32))
        self.vol = vol
        self._interp = RegularGridInterpolator((self.xs, self.ys, self.zs), vol, bounds_error=False, fill_value=1.0)

    def __call__(self, p):
        return self._interp(p)

    # ---- landmarks
    def _find_landmarks(self):
        fig = self.fig
        f = fig.views["front"]
        cx = int(round(f.centre))
        # crotch: going up from the feet, the first row where the centre column is filled
        r = int(fig.row_of("front", 0.12))
        while r > f.top and not f.soft[r, cx - 2:cx + 3].any():
            r -= 1
        self.z_crotch = float(fig.z_of("front", r))
        # arms come away from the body: the highest row with three runs
        r_sep = None
        for r in range(int(fig.row_of("front", self.z_crotch + 0.02)), int(fig.row_of("front", 0.75)), -1):
            if len(runs(f.soft[r], min_len=6)) >= 3:
                r_sep = r
            elif r_sep is not None and r < r_sep - 4:
                break
        self.z_sep = float(fig.z_of("front", r_sep))
        row = f.soft[r_sep]
        rs = runs(row, min_len=6)
        torso = min(rs, key=lambda ab: abs((ab[0] + ab[1]) / 2 - f.centre))
        # torso edges a few pixels in from where the sleeves part
        self.torso_x = (float(fig.x_of("front", torso[0] + 4)), float(fig.x_of("front", torso[1] - 4)))
        # hands: skin pixels in the arm runs below the hem
        img = f.img
        skin = skin_mask(img) & f.soft
        rows = np.where(skin[:, :int(fig.col_of("front", np.array([self.torso_x[0], 0, 0])))].any(axis=1))[0]
        rows = rows[fig.z_of("front", rows) < self.z_sep + 0.05]
        self.z_wrist = float(fig.z_of("front", rows.min()))
        self.z_hand_end = float(fig.z_of("front", rows.max()))
        self.skin = skin
        self.chin_row = sheet_paint.find_chin(fig.views["side"], fig.row_of("side", fig.z_eye))
        self.z_chin = float(fig.z_of("side", self.chin_row))

    def _side_profile(self):
        """Front edge of the side view per row, with the nose taken off the
        face so the face can be rounded and the nose added on its own."""
        fig = self.fig
        s = fig.views["side"]
        self.side_front = np.full(s.h, np.nan)
        self.side_back = np.full(s.h, np.nan)
        for r in range(s.top, s.sole + 1):
            rr = runs(s.soft[r], join=12)
            if rr:
                main = max(rr, key=lambda ab: ab[1] - ab[0])
                self.side_back[r], self.side_front[r] = main
        r_eye = int(round(fig.row_of("side", fig.z_eye)))
        r0, r1 = r_eye - 10, self.chin_row
        prof = self.side_front[r0:r1 + 1].copy()
        base = ndimage.grey_opening(prof, size=61)          # the face without narrow bumps
        nose = np.clip(prof - base, 0, None)
        band = np.zeros_like(nose)
        n0, n1 = 0, int(0.62 * len(nose))                     # the nose sits in the upper part of the face
        band[n0:n1] = nose[n0:n1]
        self.nose_rows = (r0, r1)
        self.nose_depth = band
        face = self.side_front.copy()
        face[r0:r1 + 1] -= band
        # The head's front edge: hair can hang over the forehead and the brows and
        # eyes stand out in profile. Each would become a ring round the whole head,
        # so fill short dents above the eyes and smooth the edge.
        r_top = int(round(fig.row_of("side", 1.0)))
        r_hair = int(round(fig.row_of("side", fig.z_eye + 0.03)))
        seg = slice(r_top, self.chin_row + 1)
        prof = face[seg].copy()
        ok = ~np.isnan(prof)
        closed = prof.copy()
        closed[ok] = ndimage.grey_closing(prof[ok], size=61)
        upper = np.arange(r_top, self.chin_row + 1) < r_hair
        prof = np.where(upper, closed, prof)
        prof[ok] = ndimage.gaussian_filter1d(prof[ok], 12.0)
        face[seg] = prof
        back = self.side_back[seg].copy()
        okb = ~np.isnan(back)
        back[okb] = ndimage.gaussian_filter1d(back[okb], 12.0)
        self.side_back[seg] = back
        self.side_front_face = face

    def _head_outline(self):
        """Left and right edges of the head in the front view per row, with the
        ears taken off (they are added back as their own small shapes)."""
        fig = self.fig
        f = fig.views["front"]
        r0 = int(round(fig.row_of("front", 1.0)))
        r1 = int(round(fig.row_of("front", self.z_chin - 0.03)))
        left = np.full(f.h, np.nan)
        right = np.full(f.h, np.nan)
        for r in range(r0, r1 + 1):
            rr = runs(f.soft[r], min_len=4)
            if rr:
                c = min(rr, key=lambda ab: abs((ab[0] + ab[1]) / 2 - f.centre))
                left[r], right[r] = c
        seg = slice(r0, r1 + 1)
        L, R = left[seg].copy(), right[seg].copy()
        ok = ~np.isnan(L)
        # ears stick out over a short run of rows: an opening on the width removes them
        win = int(0.07 * f.scale) | 1
        Rs = R.copy()
        Rs[ok] = ndimage.grey_opening(R[ok], size=win)
        Ls = L.copy()
        Ls[ok] = -ndimage.grey_opening(-L[ok], size=win)
        # only below the hairline: the hair's own outline stays as drawn
        z = fig.z_of("front", np.arange(r0, r1 + 1))
        keep_hair = z > fig.z_eye + 0.045
        Rs[keep_hair], Ls[keep_hair] = R[keep_hair], L[keep_hair]
        Ls[ok] = ndimage.gaussian_filter1d(Ls[ok], 12.0)
        Rs[ok] = ndimage.gaussian_filter1d(Rs[ok], 12.0)
        self.head_rows = (r0, r1)
        self.head_l, self.head_r = Ls, Rs
        self.ear_l, self.ear_r = np.clip(Ls - L, 0, None), np.clip(R - Rs, 0, None)

    def _head_layers(self):
        """The head as two layers read per row: the face (skin) and the hair.

        Hair puffs out past the face at the temples and hangs over the
        forehead; one outline per row would tie the face's width to the hair's.
        So the hair's extent comes from hair-coloured pixels and the face's
        from skin pixels, in both the front and the side view."""
        fig = self.fig

        def layers(view):
            v = fig.views[view]
            r0 = int(round(fig.row_of(view, 1.02)))
            r1 = int(round(fig.row_of(view, self.z_chin - 0.005)))
            r_low = int(round(fig.row_of(view, fig.z_eye - 0.07)))
            band = np.zeros(v.mask.shape, bool)
            band[max(r0, 0):r1 + 1] = True
            img = v.img
            dark = (img.max(axis=2) < 135) & v.mask & band & ~skin_mask(img)
            dark[r_low:] = False                      # below the ears dark is beard or hood, not hair
            lab, n = ndimage.label(ndimage.binary_closing(dark, iterations=2))
            if n:
                sizes = ndimage.sum(dark, lab, range(1, n + 1))
                dark = lab == 1 + int(np.argmax(sizes))
            skin = skin_mask(img) & v.mask & band
            lab, n = ndimage.label(skin)
            if n:
                sizes = ndimage.sum(skin, lab, range(1, n + 1))
                skin = ndimage.binary_fill_holes(lab == 1 + int(np.argmax(sizes)))
            def extent(m):
                lo = np.full(v.h, np.nan)
                hi = np.full(v.h, np.nan)
                rows = np.where(m.any(axis=1))[0]
                for r in rows:
                    c = np.where(m[r])[0]
                    lo[r], hi[r] = c.min(), c.max()
                return lo, hi
            return extent(dark), extent(skin), (r0, r1)

        def smooth(a, sigma=5.0):
            a = a.copy()
            ok = ~np.isnan(a)
            if ok.sum() > 3:
                idx = np.where(ok)[0]
                seg = slice(idx.min(), idx.max() + 1)
                filled = np.interp(np.arange(seg.start, seg.stop), idx, a[idx])
                sm = ndimage.gaussian_filter1d(filled, sigma)
                a[seg] = np.where(ok[seg], sm, np.nan)
            return a

        (fhl, fhh), (fsl, fsh), _ = layers("front")
        (shl, shh), (ssl, ssh), _ = layers("side")
        f = fig.views["front"]
        # the face's sides without the ears
        win = int(0.07 * f.scale) | 1
        ok = ~np.isnan(fsl)
        L, R = fsl.copy(), fsh.copy()
        L[ok] = -ndimage.grey_opening(-fsl[ok], size=win)
        R[ok] = ndimage.grey_opening(fsh[ok], size=win)
        self.ear_px = (np.nan_to_num(np.clip(L - fsl, 0, None)), np.nan_to_num(np.clip(fsh - R, 0, None)))
        self.face_x = (smooth(L), smooth(R))
        self.hair_x = (smooth(fhl), smooth(fhh))
        # side: the face runs from its profile (nose off) back to the skin's back edge
        front = self.side_front_face.copy()
        front[np.isnan(ssh)] = np.nan
        self.face_y = (smooth(front), smooth(ssl))
        self.hair_y = (smooth(shl), smooth(shh))

    def _head_parts(self, z, rf, rs):
        fig = self.fig
        X = lambda c: float(fig.x_of("front", c))
        Y = lambda c: float(fig.y_of_side(c))
        out = []
        hx0, hx1 = self.hair_x[0][rf], self.hair_x[1][rf]
        hy0, hy1 = self.hair_y[0][rs], self.hair_y[1][rs]
        if not np.isnan([hx0, hx1, hy0, hy1]).any() and hx1 - hx0 > 6 and hy1 - hy0 > 6:
            x0, x1, yf, yb = X(hx0), X(hx1 + 1), Y(hy1 + 1), Y(hy0)
            half = (x1 - x0) / 2                     # the sheets draw the head symmetric
            x0, x1 = -half, half
            out.append(("hair", (x0 + x1) / 2, (x1 - x0) / 2, (yf + yb) / 2, (yb - yf) / 2, 2.2))
        # never wider or deeper than the full outline at this height, so the crown closes as drawn
        fr = runs(fig.views["front"].soft[rf], min_len=4)
        sr = runs(fig.views["side"].soft[rs], join=12)
        if fr and sr:
            cf = min(fr, key=lambda ab: abs((ab[0] + ab[1]) / 2 - fig.views["front"].centre))
            cs = max(sr, key=lambda ab: ab[1] - ab[0])
            full_half = (X(cf[1] + 1) - X(cf[0])) / 2
            full_y = (Y(cs[1] + 1), Y(cs[0]))
            clipped = []
            for kind, xc, a, yc, b, p in out:
                y0, y1 = max(yc - b, full_y[0]), min(yc + b, full_y[1])
                if y1 - y0 > 0.004:
                    clipped.append((kind, xc, min(a, full_half), (y0 + y1) / 2, (y1 - y0) / 2, p))
            out = clipped
        fx0, fx1 = self.face_x[0][rf], self.face_x[1][rf]
        fy0, fy1 = self.face_y[0][rs], self.face_y[1][rs]
        if not np.isnan([fx0, fx1, fy0, fy1]).any() and fx1 - fx0 > 6:
            x0, x1, yf, yb = X(fx0), X(fx1 + 1), Y(fy0 + 1), Y(fy1)
            half = (x1 - x0) / 2
            # Above the ears the sheet's hair hugs the temples, flush with the face.
            # The face layer goes out to it there, or the temples sink in under
            # the hair like a notch.
            if z > fig.z_eye - 0.02 and fr and sr and not np.isnan([hx0, hx1]).any():
                half = max(half, 0.97 * min(full_half, (X(hx1 + 1) - X(hx0)) / 2))
            x0, x1 = -half, half
            yb = max(yb, yf + 0.06)
            out.append(("head", (x0 + x1) / 2, (x1 - x0) / 2, (yf + yb) / 2, (yb - yf) / 2, 2.3))
            ycen = (yf + yb) / 2
            ear = max(self.ear_px[0][rf], self.ear_px[1][rf])
            if ear > 2:
                w = ear / fig.views["front"].scale
                for sign, edge in ((-1, x0), (1, x1)):
                    out.append(("ear", edge + sign * (w / 2 - 0.006), w / 2 + 0.006, ycen + 0.3 * (yb - yf) / 2, 0.022, 2.0))
        return out

    # ---- slices
    def slice_parts(self, z):
        """Cross-sections at height z: (kind, xc, a, yc, b, p) in model units."""
        fig = self.fig
        f, s = fig.views["front"], fig.views["side"]
        rf = int(round(fig.row_of("front", z)))
        rs = int(round(fig.row_of("side", z)))
        if rf < f.top or rf > f.sole or rs < s.top or rs > s.sole or np.isnan(self.side_front[rs]):
            return []
        fr = runs(f.soft[rf], min_len=4)
        if not fr:
            return []
        y_front = float(fig.y_of_side(self.side_front_face[rs]))
        y_back = float(fig.y_of_side(self.side_back[rs]))
        yc, b = (y_front + y_back) / 2, (y_back - y_front) / 2
        out = []
        X = lambda c: float(fig.x_of("front", c))
        if z < self.z_crotch:                                  # legs and shoes
            for c0, c1 in fr:
                x0, x1 = X(c0), X(c1 + 1)
                p = 3.0 if z < 0.09 else 2.3
                out.append(("leg", (x0 + x1) / 2, (x1 - x0) / 2, yc, b, p))
            return out
        centre = min(fr, key=lambda ab: abs((ab[0] + ab[1]) / 2 - f.centre))
        for c0, c1 in fr:
            x0, x1 = X(c0), X(c1 + 1)
            if (c0, c1) != centre:
                out += self._arm(z, x0, x1, rf, rs, yc, b)
                continue
            if z <= self.z_chin and z > self.z_sep - 0.01 and z < self.z_sep + 0.30:
                # arms still touch the body here: split them off at the torso's edges
                tl, tr = self.torso_x
                if x0 < tl - 0.01:
                    out += self._arm(z, x0, tl, rf, rs, yc, b)
                if x1 > tr + 0.01:
                    out += self._arm(z, tr, x1, rf, rs, yc, b)
                arm_w = 0.25 * max(tl - x0, x1 - tr, 0.0)
                x0, x1 = max(x0, tl - arm_w), min(x1, tr + arm_w)
            kind = "head" if z > self.z_chin - 0.01 else "torso"
            if kind == "head":
                layered = self._head_parts(z, rf, rs)
                if layered:
                    out += layered
                    continue
            p = 2.2 if kind == "head" else 2.6
            h0, h1 = self.head_rows
            if kind == "head" and h0 <= rf <= h1 and not np.isnan(self.head_l[rf - h0]):
                hl, hr = self.head_l[rf - h0], self.head_r[rf - h0]
                x0, x1 = X(hl), X(hr + 1)
                for ear, sign, edge in ((self.ear_l[rf - h0], -1, x0), (self.ear_r[rf - h0], 1, x1)):
                    if ear > 2:
                        w = ear / fig.views["front"].scale
                        out.append(("ear", edge + sign * (w / 2 - 0.006), w / 2 + 0.006, yc + 0.25 * b, 0.022, 2.0))
            out.append((kind, (x0 + x1) / 2, (x1 - x0) / 2, yc, b, p))
        if self.z_chin - 0.09 < z <= self.z_chin + 0.005:
            out += self._neck(rf, rs)
        if z > self.z_chin - 0.02:
            out += self._nose(z, rs)
        return out

    def _neck(self, rf, rs):
        """A round neck from the skin seen under the chin in both views."""
        fig = self.fig
        f, s = fig.views["front"], fig.views["side"]
        cf = np.where(skin_mask(f.img[rf]) & f.soft[rf])[0]
        cf = cf[np.abs(cf - f.centre) < 0.09 * f.scale]
        cs = np.where(skin_mask(s.img[rs]) & s.soft[rs])[0]
        if len(cf) < 6 or len(cs) < 6:
            return []
        half = (cf.max() - cf.min()) / 2 / f.scale
        yf, yb = float(fig.y_of_side(cs.max())), float(fig.y_of_side(cs.min()))
        return [("neck", 0.0, max(half, 0.03), (yf + yb) / 2, max((yb - yf) / 2, 0.03), 2.0)]

    def _arm(self, z, x0, x1, rf, rs, yc_body, b_body):
        fig = self.fig
        a = (x1 - x0) / 2
        xc = (x0 + x1) / 2
        if z < self.z_wrist + 0.005:
            # a hand: thin across, deep front to back (the palm faces the thigh)
            s = fig.views["side"]
            skin_side = skin_mask(s.img[rs]) & s.soft[rs]
            cols = np.where(skin_side)[0]
            if len(cols) > 4:
                y0, y1 = fig.y_of_side(cols.max()), fig.y_of_side(cols.min())
                return [("hand", xc, a, (y0 + y1) / 2, max((y1 - y0) / 2, a * 0.7), 2.2)]
            return [("hand", xc, a, yc_body, a * 1.3, 2.2)]
        b = min(a * 0.95, b_body * 0.6)
        return [("arm", xc, a, yc_body, b, 2.1)]

    def _nose(self, z, rs):
        r0, r1 = self.nose_rows
        if rs < r0 or rs > r1:
            return []
        d_px = self.nose_depth[rs - r0]
        if d_px < 1.5:
            return []
        fig = self.fig
        scale = fig.views["side"].scale
        d = d_px / scale
        y_face = float(fig.y_of_side(self.side_front_face[rs]))
        dmax = self.nose_depth.max() / scale
        a = 0.75 * dmax * np.sqrt(d / dmax) + 0.003
        return [("nose", 0.0, a, y_face - d / 2 + 0.004, d / 2 + 0.004, 2.0)]


    def arm_share(self, p, width=0.012, step=0.0025):
        """How much each point belongs to an arm (arm or hand cross-sections)
        rather than the body, from the same slices the surface was built from."""
        p = np.asarray(p, dtype=np.float64)
        out = np.zeros(len(p))
        keys = np.round(p[:, 2] / step).astype(int)
        for key in np.unique(keys):
            sel = np.nonzero(keys == key)[0]
            parts = self.slice_parts(key * step)
            # just above the crotch the legs are still two runs, and one of them
            # comes back as a "hand": only runs out past the torso are arms
            reach = 0.6 * max(abs(self.torso_x[0]), abs(self.torso_x[1]))
            is_arm = [q[0] in ("arm", "hand") and abs(q[1]) > reach for q in parts]
            arms = [q for q, a in zip(parts, is_arm) if a]
            rest = [q for q, a in zip(parts, is_arm) if not a]
            if not arms:
                continue
            X, Y = p[sel, 0], p[sel, 1]
            d_arm = np.full(len(sel), 9.0)
            for q in arms:
                same = np.sign(q[1]) == np.sign(X)
                d = self._slice_field(X, Y, [q])
                d_arm = np.where(same, np.minimum(d_arm, d), d_arm)
            d_rest = self._slice_field(X, Y, rest) if rest else np.full(len(sel), 9.0)
            out[sel] = np.clip(0.5 + 0.5 * (d_rest - d_arm) / width, 0.0, 1.0)
        return out

    @staticmethod
    def _slice_field(X, Y, parts, k=0.010):
        if not parts:
            return np.full(X.shape, 0.2, np.float32)

        def field(part):
            kind, xc, a, yc, b, p = part
            a, b = max(a, 1e-3), max(b, 1e-3)
            r = (np.abs(X - xc) / a) ** p + (np.abs(Y - yc) / b) ** p
            return (r ** (1.0 / p) - 1.0) * min(a, b)

        def smin(d, di, k):
            if d is None:
                return di
            h = np.clip(0.5 + 0.5 * (di - d) / k, 0.0, 1.0)
            return di * (1 - h) + d * h - k * h * (1 - h)

        # the head's layers melt into each other; small parts join with a tight seam
        d = None
        for part in parts:
            if part[0] in ("hair", "head", "neck"):
                d = smin(d, field(part), 0.05)
        for part in parts:
            if part[0] not in ("hair", "head", "neck"):
                d = smin(d, field(part), k)
        return d.astype(np.float32)
