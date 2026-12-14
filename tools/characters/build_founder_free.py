"""Builds a founder from the hand-built base (the no-cost route).

Usage: python build_founder_free.py <founder> <output.glb>

Colours are sampled from the approved sheets. Nothing here is a likeness from
a photo: hair, build and clothes are described by a few numbers.
"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import rig  # noqa: E402
import founder_base  # noqa: E402
import founder_anims  # noqa: E402
import eyewear  # noqa: E402

COMMON = {"eye_white": ("#F7F1E8", 0.45), "mouth": ("#9C4F3C", 0.7)}
FOUNDERS = {
    # not a founder: every eyewear design on one head, for checking the props
    "eyewear_check": {
        "name": "Check", "height": 1.25, "girth": 1.0, "jaw": 1.0, "leg": 1.0, "hem": 0.415, "hood": True, "cuff": 1.0,
        "hair": "curls", "seed": 7,
        "eyewear": [("Sunglasses_A", "tortoise_square"), ("Sunglasses_B", "black_rect"), ("Sunglasses_C", "wire_round"), ("Glasses_C", "clear_square")],
        "materials": {"skin": ("#E3A47F", 0.75), "top": ("#2D2625", 0.95), "bottom": ("#BB9A7D", 0.95),
                      "shoes": ("#F5E8DC", 0.7), "hair": ("#2D1E1B", 0.85), "iris": ("#4A2415", 0.35), **COMMON},
    },
    "founder1": {
        "name": "Founder1", "height": 1.25, "girth": 1.0, "jaw": 1.0, "leg": 1.0, "hem": 0.415, "hood": True, "cuff": 1.0,
        "hair": "curls", "seed": 7, "eyewear": [("Sunglasses", "tortoise_square")],
        "materials": {"skin": ("#E3A47F", 0.75), "top": ("#2D2625", 0.95), "bottom": ("#BB9A7D", 0.95),
                      "shoes": ("#F5E8DC", 0.7), "hair": ("#2D1E1B", 0.85), "iris": ("#4A2415", 0.35), **COMMON},
    },
}


def build(who, out_path):
    cfg = FOUNDERS[who]
    rig.reset_scene()
    arm, objects = founder_base.build(cfg)
    for label, style in cfg.get("eyewear", []):
        objects[label] = eyewear.add(f"{cfg['name']}_{label}", style, arm, cfg["height"], centre=(0, -0.125, 0.842))
    anim = rig.Animator(arm)
    founder_anims.add_clips(anim, cfg["height"])
    anim.finish()
    rig.export_glb(out_path)
    return {name: len(obj.data.polygons) for name, obj in objects.items()}


if __name__ == "__main__":
    args = [x for x in sys.argv[1:] if not x.startswith("-")]
    print(build(args[0], args[1]))
