"""Paint a founder with colours taken from its approved sheet.

The sheet images are private and never stored in this repo: the caller
passes the folder that holds <who>-front.png, <who>-side.png and
<who>-back.png (square crops of the sheet's three views, same scale).

Each vertex is projected straight onto the front, side and back views and
takes a blend of the three colours, weighted by which way the surface faces.
Two mappings are used:

- The head is fitted to the sheet by its eyes: the sheet's eye centres land
  on the model's eye centres, at one uniform scale.
- The body is fitted by height: the sole and the top's hem land on the
  sheet's sole and hem rows.

Body parts only accept sheet pixels of their own kind (hoodie colour for the
hoodie, trouser colour for the trousers, and so on). Where a projected point
lands on the wrong kind, the nearest pixel of the right kind is used, so a
small misfit never paints trousers onto a sleeve.
"""
import numpy as np
from PIL import Image
from scipy import ndimage

VIEWS = ("front", "side", "back")


def srgb_to_linear(c):
    c = np.asarray(c, dtype=np.float32)
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


def hex_rgb(h):
    h = h.lstrip("#")
    return np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)], dtype=np.float32)


class View:
    """One sheet view: pixels, the figure's mask and helpers to sample it."""

    def __init__(self, path):
        img = np.asarray(Image.open(path).convert("RGB"), dtype=np.float32)
        self.img = img
        self.h, self.w = img.shape[:2]
        corners = np.concatenate([img[:20, :20].reshape(-1, 3), img[:20, -20:].reshape(-1, 3)])
        self.bg = np.median(corners, axis=0)
        dist = np.linalg.norm(img - self.bg, axis=2)
        fg = dist > 34
        fg = ndimage.binary_opening(fg, iterations=1)
        labels, n = ndimage.label(fg)
        sizes = ndimage.sum(fg, labels, range(1, n + 1))
        # keep the figure: the largest part, plus parts that overlap its columns
        # (a shoe or a hand can come loose), but not slivers of the next view
        main = labels == (1 + int(np.argmax(sizes)))
        cols = np.where(main.any(axis=0))[0]
        keep = main.copy()
        for i in range(n):
            part = labels == i + 1
            if i + 1 == 1 + int(np.argmax(sizes)) or sizes[i] < 200:
                continue
            pc = np.where(part.any(axis=0))[0]
            if pc.min() >= cols.min() - 5 and pc.max() <= cols.max() + 5:
                keep |= part
        self.mask = ndimage.binary_fill_holes(keep)
        rows = np.where(self.mask.any(axis=1))[0]
        self.top, self.sole = int(rows.min()), int(rows.max())
        self.cols = (int(cols.min()), int(cols.max()))
        self._near = {}

    def clean(self):
        """The view with everything but the figure set to the backdrop colour."""
        out = self.img.copy()
        out[~self.mask] = self.bg
        return out.astype(np.uint8)

    def kind_mask(self, ref_rgb, tol):
        """Pixels of the figure within tol (RGB distance) of a reference colour."""
        d = np.linalg.norm(self.img - ref_rgb, axis=2)
        return self.mask & (d < tol)

    def nearest(self, key, mask):
        """For every pixel, the row and column of the nearest pixel in mask."""
        if key not in self._near:
            if not mask.any():
                mask = self.mask
            _, idx = ndimage.distance_transform_edt(~mask, return_indices=True)
            self._near[key] = idx
        return self._near[key]

    def sample(self, col, row):
        """Bilinear colour at fractional pixel positions (clamped)."""
        col = np.clip(col, 0, self.w - 1.001)
        row = np.clip(row, 0, self.h - 1.001)
        c0, r0 = np.floor(col).astype(int), np.floor(row).astype(int)
        fc, fr = (col - c0)[:, None], (row - r0)[:, None]
        im = self.img
        top = im[r0, c0] * (1 - fc) + im[r0, c0 + 1] * fc
        bot = im[r0 + 1, c0] * (1 - fc) + im[r0 + 1, c0 + 1] * fc
        return top * (1 - fr) + bot * fr


def find_eyes(view, skin_rgb):
    """Centres (col, row) of the two eye whites on the front view.

    Looks in the top third of the figure for bright, low-saturation blobs
    that sit inside skin, then keeps the two largest at about the same height.
    """
    top, sole = view.top, view.sole
    band = slice(top, top + int((sole - top) * 0.30))
    img = view.img[band]
    mx, mn = img.max(axis=2), img.min(axis=2)
    white = (mx > 175) & ((mx - mn) < 60) & view.mask[band]
    skin = np.linalg.norm(img - skin_rgb, axis=2) < 70
    near_skin = ndimage.binary_dilation(skin, iterations=8)
    white &= near_skin
    labels, n = ndimage.label(white)
    if n < 2:
        raise RuntimeError("eyes not found")
    sizes = ndimage.sum(white, labels, range(1, n + 1))
    order = np.argsort(sizes)[::-1][:6]
    cents = [ndimage.center_of_mass(white, labels, i + 1) for i in order]
    best = None
    for i in range(len(cents)):
        for j in range(i + 1, len(cents)):
            (r1, c1), (r2, c2) = cents[i], cents[j]
            if abs(r1 - r2) < 12 and 30 < abs(c1 - c2) < 200:
                score = sizes[order[i]] + sizes[order[j]]
                if best is None or score > best[0]:
                    best = (score, (c1, r1 + band.start), (c2, r2 + band.start))
    if best is None:
        raise RuntimeError("no eye pair found")
    a, b = sorted([best[1], best[2]])
    return np.array(a), np.array(b)          # image left, image right


def find_hem(view, top_rgb, bottom_rgb, eye_row):
    """Row where the top's colour gives way to the bottom's down the body."""
    span_h = view.sole - view.top
    rows = np.arange(view.top + int(span_h * 0.45), view.top + int(span_h * 0.80))
    c0, c1 = view.cols
    mid = (c0 + c1) // 2
    span = slice(mid - 60, mid + 60)
    best_row, best_score = None, -1e9
    t_hits = np.linalg.norm(view.img[:, span] - top_rgb, axis=2) < 60
    b_hits = np.linalg.norm(view.img[:, span] - bottom_rgb, axis=2) < 60
    tc = t_hits.sum(axis=1).astype(float)
    bc = b_hits.sum(axis=1).astype(float)
    for r in rows:
        score = tc[r - 25:r].mean() + bc[r:r + 25].mean() - tc[r:r + 25].mean() - bc[r - 25:r].mean()
        if score > best_score:
            best_row, best_score = r, score
    return best_row


# ---------------------------------------------------------------- fitting

def find_chin(side, eye_row):
    """Row of the chin: where the face's front edge steps back to the neck."""
    rows = np.arange(int(eye_row) + 30, int(eye_row) + 260)
    front = np.array([np.where(side.mask[r])[0].max() if side.mask[r].any() else 0 for r in rows])
    jump = front[10:] - front[:-10]
    return int(rows[int(np.argmin(jump))] + 5)


def eye_region(view, centre):
    """The eye as the convex hull of the bright eye white around a centre:
    the white on both sides of the iris, the iris between, no lids or brows."""
    from skimage.morphology import convex_hull_image
    c, r = int(centre[0]), int(centre[1])
    y0, x0 = r - 40, c - 55
    box = view.img[y0:r + 40, x0:c + 55]
    mx, mn = box.max(axis=2), box.min(axis=2)
    white = (mn > 150) & ((mx - mn) < 70)
    labels, n = ndimage.label(white)
    keep = np.zeros_like(white)
    for i in range(1, n + 1):
        ys, xs = np.where(labels == i)
        if len(ys) > 15 and np.hypot(ys.mean() - 40, xs.mean() - 55) < 40:
            keep |= labels == i
    # the iris and pupil: dark pixels close to the centre
    yy, xx = np.mgrid[0:box.shape[0], 0:box.shape[1]]
    keep |= (mx < 110) & (np.hypot(yy - 40, xx - 55) < 17)
    if not keep.any():
        keep[30:50, 35:75] = True
    hull = convex_hull_image(keep)
    return hull, (y0, x0)


def eye_size(view, centre):
    hull, _ = eye_region(view, centre)
    ys, xs = np.where(hull)
    return (xs.max() - xs.min()) / 2.0, (ys.max() - ys.min()) / 2.0


def fill_from_around(view, region, y0, x0, sigma=5.0):
    """Replace a region with a smooth fill from the pixels around it."""
    h, w = region.shape
    box = view.img[y0:y0 + h, x0:x0 + w]
    valid = (~region).astype(np.float32)
    num = np.stack([ndimage.gaussian_filter(box[..., k] * valid, sigma) for k in range(3)], axis=-1)
    den = ndimage.gaussian_filter(valid, sigma)[..., None] + 1e-6
    fill = num / den
    soft = ndimage.gaussian_filter(region.astype(np.float32), 1.2)[..., None]
    view.img[y0:y0 + h, x0:x0 + w] = box * (1 - soft) + fill * soft


def hide_eyes(view, centres):
    """Paint the sheet's eyes out, so only the modelled eyes show. The lash
    line and brows above each eye are kept."""
    for centre in centres:
        hull, (y0, x0) = eye_region(view, centre)
        fill_from_around(view, ndimage.binary_dilation(hull, iterations=6), y0, x0)
    view._near = {}
    if hasattr(view, "_lab"):
        del view._lab


def hide_glasses(view, left, right):
    """Paint out glasses frames drawn on the sheet (the model wears its own)."""
    r = int((left[1] + right[1]) / 2)
    x0, x1 = int(left[0]) - 75, int(right[0]) + 75
    y0, y1 = r - 45, r + 45
    box = view.img[y0:y1, x0:x1]
    dark = box.max(axis=2) < 90
    # the frame is thin dark lines; brows and hair are thicker masses
    thin = dark & ~ndimage.binary_opening(dark, iterations=5)
    frame = ndimage.binary_dilation(thin, iterations=3)
    fill_from_around(view, frame, y0, x0, sigma=6.0)
    view._near = {}
    if hasattr(view, "_lab"):
        del view._lab


def side_glasses(view, eye_row):
    """Paint out the glasses arm and front on the side view."""
    r = int(eye_row)
    cols = np.where(view.mask[r])[0]
    x1 = cols.max() + 2
    x0 = x1 - 200
    y0, y1 = r - 35, r + 30
    box = view.img[y0:y1, x0:x1]
    dark = (box.max(axis=2) < 90)
    # only thin dark lines: the arm and rim, not the hair mass
    thin = dark & ~ndimage.binary_opening(dark, iterations=5)
    fill_from_around(view, ndimage.binary_dilation(thin, iterations=3), y0, x0, sigma=6.0)


def hide_side_eye(view, eye_row, reach=110):
    """Paint out the eye on a side view: the bright eye white near the face's
    front edge at eye height, with the iris beside it."""
    from skimage.morphology import convex_hull_image
    r = int(eye_row)
    cols = np.where(view.mask[r])[0]
    x1 = cols.max()
    y0, x0 = r - 40, x1 - reach
    box = view.img[y0:r + 40, x0:x1]
    mx, mn = box.max(axis=2), box.min(axis=2)
    white = (mn > 150) & ((mx - mn) < 70)
    lab, n = ndimage.label(white)
    if n == 0:
        return
    sizes = ndimage.sum(white, lab, range(1, n + 1))
    keep = lab == 1 + int(np.argmax(sizes))
    ys, xs = np.where(keep)
    yy, xx = np.mgrid[0:box.shape[0], 0:box.shape[1]]
    near = np.hypot(yy - ys.mean(), xx - xs.mean()) < 22
    keep |= (mx < 110) & near
    hull = convex_hull_image(keep)
    fill_from_around(view, ndimage.binary_dilation(hull, iterations=5), y0, x0)
    view._near = {}


class SheetHead:
    """Head landmarks read from the sheet (pixels)."""

    def __init__(self, views, skin_hex, glasses=False):
        f, s = views["front"], views["side"]
        skin = hex_rgb(skin_hex)
        self.left, self.right = find_eyes(f, skin)
        self.eye_row = (self.left[1] + self.right[1]) / 2
        self.cx = (self.left[0] + self.right[0]) / 2
        self.top = f.top
        self.chin = find_chin(s, self.eye_row)
        self.cheek_row = int(self.eye_row + 0.45 * (self.chin - self.eye_row))
        cols = np.where(f.mask[self.cheek_row])[0]
        near = cols[np.abs(cols - self.cx) < 260]
        self.cheek_w = near.max() - near.min()
        self.eye_half = eye_size(f, self.right)
        if glasses:
            hide_glasses(f, self.left, self.right)
            side_glasses(s, self.eye_row)
        hide_eyes(f, (self.left, self.right))
        r0, r1 = int(self.eye_row) + 10, int(self.eye_row) + 60
        self.side_nose_col = max(np.where(s.mask[r])[0].max() for r in range(r0, r1))


def head_fit(sheet, model_pts, z_top, z_chin):
    """Scale that maps the model head onto the sheet head: hair top and chin."""
    sz = (sheet.chin - sheet.top) / (z_top - z_chin)
    z_cheek = z_top - (sheet.cheek_row - sheet.top) / sz
    band = model_pts[np.abs(model_pts[:, 2] - z_cheek) < 0.006]
    width = band[:, 0].max() - band[:, 0].min()
    # One scale both ways: the sheets are drawn with even proportions, and a
    # stretched fit would squash the features. The face shape itself is
    # matched in the model's settings instead.
    return sz, sz


# ---------------------------------------------------------------- painting

def _mesh_arrays(obj):
    mesh = obj.data
    n = len(mesh.vertices)
    co = np.empty(n * 3)
    mesh.vertices.foreach_get("co", co)
    co = co.reshape(-1, 3)
    m = np.array(obj.matrix_world)
    co = co @ m[:3, :3].T + m[:3, 3]
    nor = np.empty(n * 3)
    mesh.vertex_normals.foreach_get("vector", nor)
    nor = nor.reshape(-1, 3) @ m[:3, :3].T
    nor /= np.linalg.norm(nor, axis=1, keepdims=True) + 1e-9
    return co, nor


class Fit:
    """Where a model point lands on each view, for the body and for the head."""

    def __init__(self, views, sheet, model):
        f, side, b = views["front"], views["side"], views["back"]
        self.sheet, self.model = sheet, model
        self.s = (f.sole - f.top) / model["top"]          # body: sole to hair top
        self.sole = {k: v.sole for k, v in views.items()}
        self.sx, self.sz = model["sx"], model["sz"]          # head
        self.front_cx = sheet.cx
        rows = slice(b.top + 40, int(sheet.eye_row) + 40)
        bc = np.where(b.mask[rows].any(axis=0))[0]
        self.back_cx = (bc.min() + bc.max()) / 2
        knee = int(side.sole - 0.25 * self.s)
        kc = np.where(side.mask[knee])[0]
        self.side_knee_cx = (kc.min() + kc.max()) / 2
        rows = slice(int(sheet.chin) + 60, int(sheet.chin) + 200)
        fc = np.where(f.mask[rows].any(axis=0))[0]
        self.body_cx = (fc.min() + fc.max()) / 2

    def head_share(self, z):
        z_chin = self.model["chin_z"]
        t = np.clip((z - (z_chin - 0.03)) / 0.04, 0, 1)
        return t * t * (3 - 2 * t)

    def place(self, view, co):
        x, y, z = co[:, 0], co[:, 1], co[:, 2]
        m, sh = self.model, self.sheet
        k = self.head_share(z)
        hr = sh.top + (m["head_top"] - z) * self.sz
        if view == "front":
            bc, br = self.body_cx + x * self.s, self.sole["front"] - z * self.s
            hc = sh.cx + x * self.sx
        elif view == "back":
            bc, br = self.back_cx - x * self.s, self.sole["back"] - z * self.s
            hc = self.back_cx - x * self.sx
        else:
            bc = self.side_knee_cx - (y - m["knee_y"]) * self.s
            br = self.sole["side"] - z * self.s
            hc = sh.side_nose_col - (y - m["nose_y"]) * self.sz
        return bc * (1 - k) + hc * k, br * (1 - k) + hr * k


def to_lab(rgb):
    """sRGB 0..255 to CIE Lab (D65)."""
    c = srgb_to_linear(np.asarray(rgb, dtype=np.float32) / 255.0)
    m = np.array([[0.4124, 0.3576, 0.1805], [0.2126, 0.7152, 0.0722], [0.0193, 0.1192, 0.9505]], dtype=np.float32)
    xyz = c @ m.T / np.array([0.9505, 1.0, 1.089], dtype=np.float32)
    f = np.where(xyz > 0.008856, np.cbrt(xyz), 7.787 * xyz + 16 / 116)
    return np.stack([116 * f[..., 1] - 16, 500 * (f[..., 0] - f[..., 1]), 200 * (f[..., 1] - f[..., 2])], axis=-1)


def labels_for(view, refs):
    """Name every figure pixel by the nearest reference colour. Lightness
    counts for less than hue, so a shaded patch keeps its kind."""
    names = list(refs)
    if not hasattr(view, "_lab"):
        view._lab = to_lab(view.img)
    lab_img = view._lab
    wts = np.array([0.45, 1.0, 1.0], dtype=np.float32)
    stack = np.stack([np.linalg.norm((lab_img - to_lab(hex_rgb(refs[n]))) * wts, axis=2) for n in names])
    lab = np.argmin(stack, axis=0)
    return names, lab


def paint(objects, cfg, views, sheet, model, rig_module, power=3.0):
    """Give every node except the eyes vertex colours from the sheet."""
    fit = Fit(views, sheet, model)
    c = cfg["colours"]
    refs = {"skin": c["skin"], "hair": c["hair"], "top": c["top"], "bottom": c["bottom"],
            "shoes": c["shoes"], "sole": c["sole"]}
    if "inner" in c:
        refs["inner"] = c["inner"]
    wants = {"Top": "top", "Inner": "inner", "Bottom": "bottom", "Shoes": ("shoes", "sole")}
    report = {}
    for label, obj in objects.items():
        if label in ("Sunglasses", "Glasses", "Face"):
            continue
        co, nor = _mesh_arrays(obj)
        n = len(co)
        a = np.abs(nor) ** power
        w = {"front": np.where(nor[:, 1] < 0, a[:, 1], 0.0), "back": np.where(nor[:, 1] > 0, a[:, 1], 0.0),
             "side": a[:, 0]}
        up = a[:, 2] / 3.0
        for key in w:
            w[key] = w[key] + up
        total = sum(w.values()) + 1e-9
        colour = np.zeros((n, 3))
        head = fit.head_share(co[:, 2]) > 0.5
        for v, view in views.items():
            names, lab = labels_for(view, refs)
            inside = ndimage.binary_erosion(view.mask, iterations=4)

            def allowed(kinds):
                ok = np.zeros_like(inside)
                for kname in kinds:
                    hit = lab == names.index(kname)
                    if kname != "skin":
                        # cloth never takes skin's warm red, even in shadow
                        ref_a = to_lab(hex_rgb(refs[kname]))[1]
                        hit &= view._lab[..., 1] < ref_a + 8
                    ok |= hit
                return ok & inside

            col, row = fit.place(v, co)
            col = np.clip(col, 0, view.w - 1.001)
            row = np.clip(row, 0, view.h - 1.001)
            ri, ci = np.round(row).astype(int), np.round(col).astype(int)
            if label == "Hair":
                # hair takes hair colours; with a fade, the low sides and back may take skin too
                low = co[:, 2] < model["eye_z"] + 0.05 if cfg["hair"].get("fade") else np.zeros(n, bool)
                masks = [("hair", allowed(["hair"]), ~low), ("in", inside, low)]
            elif label == "Skin":
                masks = [("in", inside, head if label == "Skin" else np.ones(n, bool))]
                if label == "Skin":
                    masks.append(("skin", allowed(["skin"]), ~head))
            elif label == "Shoes":
                sole = co[:, 2] < 0.022
                masks = [("shoes", allowed(["shoes"]), ~sole), ("sole", allowed(["sole", "shoes"]), sole)]
            else:
                kinds = wants[label] if isinstance(wants[label], tuple) else (wants[label],)
                masks = [(label, allowed(kinds), np.ones(n, bool))]
            for key, mask, which in masks:
                idx = view.nearest(key, mask)
                bad = which & ~mask[ri, ci]
                row = np.where(bad, idx[0][ri, ci], row)
                col = np.where(bad, idx[1][ri, ci], col)
            colour += view.sample(col, row) * w[v][:, None]
        colour /= total[:, None]
        if label == "Skin":
            # neck, arms and hands: keep the sheet's tone but calm its shading
            body = ~head
            if body.any():
                calm = np.median(colour[body], axis=0)
                colour[body] = colour[body] * 0.45 + calm * 0.55
        rig_module.set_colours(obj, srgb_to_linear(colour / 255.0))
        old = obj.data.materials[0]
        rough = 0.8
        if old is not None and old.use_nodes:
            bsdf = next((nd for nd in old.node_tree.nodes if nd.type == "BSDF_PRINCIPLED"), None)
            if bsdf is not None:
                rough = bsdf.inputs["Roughness"].default_value
        obj.data.materials[0] = rig_module.make_material(f"{obj.name}_Painted", "#FFFFFF", roughness=rough, vertex_colours=True)
        report[label] = n
    return report
