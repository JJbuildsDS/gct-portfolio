"""The founders' eyewear designs, taken from the approved sunglasses checks.

Sizes are for a figure one unit tall and are scaled by the caller. Every pair
is one mesh node named <Character>_Sunglasses or <Character>_Glasses, skinned
to the head bone. The site shows or hides the node; nothing is baked into the
face.
"""
import numpy as np

import props
import rig


def tortoise_pixels(size=64, seed=3):
    """A small mottled brown tile for tortoiseshell frames."""
    rng = np.random.default_rng(seed)
    yy, xx = np.mgrid[0:size, 0:size].astype(np.float32)
    field = np.zeros((size, size), dtype=np.float32)
    for _ in range(26):
        cx, cy, r = rng.uniform(0, size), rng.uniform(0, size), rng.uniform(4, 10)
        for ox in (-size, 0, size):          # wrap so the tile repeats cleanly
            for oy in (-size, 0, size):
                field += np.exp(-(((xx - cx - ox) ** 2 + (yy - cy - oy) ** 2) / (2 * r * r)))
    lo, hi = np.percentile(field, 45), np.percentile(field, 85)
    t = np.clip((field - lo) / (hi - lo), 0, 1)[..., None]
    amber = np.array([132, 74, 32], dtype=np.float32)
    dark = np.array([38, 20, 12], dtype=np.float32)
    return (amber + (dark - amber) * t).astype(np.uint8)


STYLES = {
    # thick tortoiseshell frame, dark green lenses
    "tortoise_square": dict(shape="soft_rect", lens_width=0.064, lens_height=0.052, gap=0.021, rim=0.0085,
                            lens_thickness=0.009, arm_radius=0.005, frame="tortoise", lens=("#1C2A20", 0.12)),
    # matte black frame, warm brown lenses
    "black_rect": dict(shape="soft_rect", lens_width=0.068, lens_height=0.047, gap=0.020, rim=0.0075,
                       lens_thickness=0.009, arm_radius=0.005, frame=("#151515", 0.7), lens=("#5E3319", 0.14)),
    # thin round wire frame, black lenses
    "wire_round": dict(shape="round", lens_width=0.054, lens_height=0.054, gap=0.024, rim=0.0026,
                       lens_thickness=0.005, arm_radius=0.0022, frame=("#1B1B1B", 0.35), lens=("#0A0A0A", 0.1)),
    # the rooster's GCT shades, scaled to a founder: flat top, straight brow bar,
    # one matte black for frame and lenses. Every founder wears this pair.
    "gct_shades": dict(shape="half", lens_width=0.074, lens_height=0.056, lift=-0.0055, gap=0.021, rim=0.0,
                       lens_thickness=0.0064, arm_radius=0.0040, frame=("#0A0A0A", 0.35), lens=("#0A0A0A", 0.35),
                       bar=(0.0088, 0.0080), bevel=0.0012),
    # everyday clear glasses: black frame, no lens mesh at all
    "clear_square": dict(shape="soft_rect", lens_width=0.062, lens_height=0.05, gap=0.021, rim=0.007,
                         lens_thickness=0.008, arm_radius=0.0045, frame=("#121212", 0.55), lens=None),
}


def add(name, style, arm, height, centre, face_wrap=0.16, arm_length=0.115, arm_spread=0.02, bone="Head"):
    """Build one pair, skin it to the head bone and return the object."""
    spec = STYLES[style]
    centre = (centre[0], centre[1], centre[2] + spec.get("lift", 0.0))
    if spec["frame"] == "tortoise":
        frame_mat = rig.make_pattern_material(name + "_Frame", tortoise_pixels(), roughness=0.3)
    else:
        frame_mat = rig.make_material(name + "_Frame", spec["frame"][0], roughness=spec["frame"][1])
    lens_mat = rig.make_material(name + "_Lens", spec["lens"][0], roughness=spec["lens"][1]) if spec["lens"] else None
    frame, lens = props.make_glasses(
        name, shape=spec["shape"], lens_width=spec["lens_width"] * height, lens_height=spec["lens_height"] * height,
        gap=spec["gap"] * height, centre=tuple(c * height for c in centre), wrap_radius=face_wrap * height,
        lens_material=lens_mat, frame_material=frame_mat, lens_thickness=spec["lens_thickness"] * height,
        rim=spec["rim"] * height, arm_length=arm_length * height, arm_radius=spec["arm_radius"] * height,
        arm_drop=0.012 * height, arm_spread=arm_spread * height, bevel=spec.get("bevel", 0.0012) * height,
        bar=tuple(b * height for b in spec["bar"]) if spec.get("bar") else None, uv_scale=16.0 / height)
    obj = rig.join([frame, lens], name)
    rig.skin(obj, arm, {bone: np.ones(len(obj.data.vertices))})
    return obj
