"""Skin texture for the code-sculpted head: stubble, lips and cheek colour.

The head gets a cylindrical UV (u around the head, v up). Because the mapping is
analytic, every texel can find its own point on the head by marching along a
ray out from the head's axis, so the stubble, lips and blush are painted from
3D positions measured off the sheet rather than by hand in UV space.
"""
import numpy as np
from PIL import Image, ImageFilter

import head_sdf as H

Z0, ZH = 0.84, 0.42


def uv_of(p):
    u = 0.5 + np.arctan2(p[..., 0], -p[..., 1]) / (2 * np.pi)
    v = (p[..., 2] - Z0) / ZH
    return u, v


def surface_points(n):
    u = (np.arange(n) + 0.5) / n
    U, V = np.meshgrid(u, u, indexing="xy")
    phi = (U - 0.5) * 2 * np.pi
    z = Z0 + V * ZH
    d = np.stack([np.sin(phi), -np.cos(phi), np.zeros_like(phi)], -1)
    o = np.stack([np.zeros_like(z), np.zeros_like(z), z], -1)
    lo = np.zeros(U.shape); hi = np.full(U.shape, 0.26)
    for _ in range(22):
        mid = (lo + hi) / 2
        p = o + d * mid[..., None]
        inside = H.head(p) < 0
        lo = np.where(inside, mid, lo)
        hi = np.where(inside, hi, mid)
    return o + d * ((lo + hi) / 2)[..., None]      # row 0 is v = 0 (bottom)


def smooth(x, a, b):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def paint(path, n_geo=1024, n_out=2048, seed=3, base_rgb=None):
    p = surface_points(n_geo)
    x, y, z = p[..., 0], p[..., 1], p[..., 2]
    ax = np.abs(x)
    phi = np.degrees(np.abs(np.arctan2(x, -y)))
    sz = H.smile_z(x)
    # stubble: jaw and lower cheeks, joining the sideburns; a fuller band over the lip
    jaw_line = np.interp(phi, [0, 25, 45, 62, 75, 90], [0.962, 0.975, 0.992, 1.004, 1.012, 1.012])
    jaw = smooth(jaw_line - z, -0.004, 0.012) * smooth(110 - phi, 0, 20) * smooth(z - 0.905, 0, 0.02)
    must = smooth(0.995 - z - 0.12 * ax, -0.003, 0.006) * smooth(z - (sz + 0.0040), 0, 0.004) \
        * smooth(0.068 - ax, 0, 0.012) * smooth(-0.090 - y, 0, 0.012)
    lip_lo = smooth(z - (sz - 0.0125), 0, 0.002) * smooth((sz - 0.0008) - z, 0, 0.0015) * smooth(0.040 - ax, 0, 0.008) * smooth(-0.11 - y, 0, 0.008)
    lip_up = smooth(z - (sz + 0.0006), 0, 0.001) * smooth((sz + 0.0042) - z, 0, 0.0015) * smooth(0.044 - ax, 0, 0.008) * smooth(-0.11 - y, 0, 0.008)
    stub = np.clip(np.maximum(jaw * 0.70, must * 0.85), 0, 1) * (1 - lip_lo) * (1 - lip_up * 0.7)
    blush = np.exp(-(((ax - 0.058) / 0.022) ** 2 + ((z - 1.0) / 0.018) ** 2)) * smooth(-0.05 - y, 0, 0.02)
    groove = np.exp(-(((z - sz) / 0.0009) ** 2)) * smooth(0.049 - ax, 0, 0.004) * smooth(-0.11 - y, 0, 0.006)

    def up(a):
        im = Image.fromarray(np.clip(a, 0, 1).astype(np.float32), mode="F")
        im = im.resize((n_out, n_out), Image.BICUBIC)
        return np.clip(np.asarray(im, dtype=np.float64), 0, 1)
    stub, blush, lip_lo, lip_up, groove = map(up, (stub, blush, lip_lo, lip_up, groove))
    skin = np.array([226, 152, 112]) / 255.0 if base_rgb is None else np.array([int(base_rgb[i:i + 2], 16) for i in (1, 3, 5)]) / 255.0
    img = np.ones((n_out, n_out, 3)) * skin
    rng = np.random.default_rng(seed)
    grain = rng.random((n_out, n_out))
    grain = np.asarray(Image.fromarray((grain * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.6)), dtype=np.float64) / 255
    img = img * (1 + 0.03 * (grain[..., None] - 0.5))                       # faint skin grain
    img = img * (1 - blush[..., None] * 0.10) + np.array([0.86, 0.45, 0.40]) * blush[..., None] * 0.10
    stub_col = np.array([132, 104, 88]) / 255.0
    dots = (grain > 0.52).astype(np.float64)
    s = stub[..., None]
    img = img * (1 - s * 0.60) + stub_col * s * 0.60
    img = img * (1 - s * dots[..., None] * 0.12)                            # stipple of short hairs
    lip_col = np.array([222, 130, 118]) / 255.0
    img = img * (1 - lip_lo[..., None] * 0.85) + lip_col * lip_lo[..., None] * 0.85
    img = img * (1 - lip_up[..., None] * 0.55) + np.array([190, 110, 92]) / 255.0 * lip_up[..., None] * 0.55
    img = img * (1 - groove[..., None] * 0.35) + np.array([168, 92, 78]) / 255.0 * groove[..., None] * 0.35
    out = (np.clip(img, 0, 1) * 255).astype(np.uint8)[::-1]                   # image row 0 is the top
    Image.fromarray(out).save(path)
    return path
