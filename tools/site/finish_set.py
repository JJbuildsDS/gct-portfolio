"""Turns the raw prop renders into web images: fades the soft shadow out before the frame edge.
Usage: python3 tools/site/finish_set.py RAW_DIR public/gct/set"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image

raw, out = Path(sys.argv[1]), Path(sys.argv[2])
out.mkdir(parents=True, exist_ok=True)
for name in ("kitchen", "studio"):
    im = np.array(Image.open(raw / f"{name}.png").convert("RGBA"))
    h, w = im.shape[:2]
    y, x = np.mgrid[0:h, 0:w]
    edge = np.minimum(np.minimum(x, w - 1 - x) / (w * 0.14), np.minimum(y, h - 1 - y) / (h * 0.09)).clip(0, 1)
    fade = edge * edge * (3 - 2 * edge)
    shadow = im[..., :3].max(axis=2) < 8  # the shadow catcher writes pure black
    alpha = im[..., 3].astype(np.float32)
    alpha[shadow] *= fade[shadow]
    alpha[shadow & (alpha < 4)] = 0
    im[..., 3] = alpha.astype(np.uint8)
    lit = (im[..., 0] > 250) & (im[..., 1] > 250) & (im[..., 2] < 238)  # the lamp cloth clips to yellow
    im[lit, 2] = np.minimum(im[lit, 2].astype(np.int16) + 20, 246).astype(np.uint8)
    im[lit, 1] = 251
    for size in (1100, 550):
        file = out / f"{name}-{size}.webp"
        Image.fromarray(im).resize((size, size), Image.LANCZOS).save(file, "WEBP", quality=84, method=6, alpha_quality=80)
        print(file, f"{file.stat().st_size / 1024:.0f} KB")
