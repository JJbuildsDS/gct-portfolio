"""Builds one founder as a rigged GLB with clips and eyewear.

Usage: python build_founder.py <founder1|founder2|founder3> <output.glb> [--only Skin,Face,Hair] [--no-clips]

--only builds just some of the mesh nodes, for a quick look while shaping.
"""
import os
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import rig  # noqa: E402
import founder_base  # noqa: E402
import founder_styles  # noqa: E402
import founder_anims  # noqa: E402
import eyewear  # noqa: E402


def build(who, out_path, only=None, clips=True):
    cfg = founder_styles.FOUNDERS[who]
    rig.reset_scene()
    arm, objects = founder_base.build(cfg, founder_styles.hair_pieces, only=only)
    if only is None or "Eyewear" in only:
        for label, style in cfg.get("eyewear", []):
            fit = dict(founder_styles.EYEWEAR_FIT, **cfg.get("eyewear_fit", {}))
            # glasses are sized for the plain head, so they grow with it
            k, pivot = founder_base.HEAD_SCALE, founder_base.HEAD_PIVOT
            fit["centre"] = tuple((pivot + (np.array(fit["centre"]) - pivot) * k) / k)
            objects[label] = eyewear.add(f"{cfg['name']}_{label}", style, arm, cfg["height"] * k, **fit)
    if clips:
        anim = rig.Animator(arm)
        founder_anims.add_clips(anim, cfg["height"])
        anim.finish()
    rig.export_glb(out_path)
    return {name: len(obj.data.polygons) for name, obj in objects.items()}


if __name__ == "__main__":
    args = sys.argv[1:]
    only = None
    if "--only" in args:
        only = args[args.index("--only") + 1].split(",")
        del args[args.index("--only"):args.index("--only") + 2]
    clips = "--no-clips" not in args
    args = [a for a in args if not a.startswith("--")]
    counts = build(args[0], args[1], only=only, clips=clips)
    print(counts, "total", sum(counts.values()))
