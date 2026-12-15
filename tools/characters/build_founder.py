"""Builds one founder as a rigged GLB with clips and eyewear.

Usage: python build_founder.py <founder1|founder2|founder3> <output.glb> [--only Skin,Face,Hair] [--no-clips]
       [--sheets <folder>/<name>]

--sheets paints the model with colours projected from the approved sheet
views <folder>/<name>-front.png, -side.png and -back.png. Those images are
private and are never kept in this repo.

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
import sheet_paint  # noqa: E402


def build(who, out_path, only=None, clips=True, sheets=None):
    cfg = founder_styles.FOUNDERS[who]
    sheet_fit = None
    if sheets:
        cfg, sheet_fit = fit_to_sheet(cfg, sheets)
    rig.reset_scene()
    arm, objects = founder_base.build(cfg, founder_styles.hair_pieces, only=only)
    if only is None or "Eyewear" in only:
        for label, style in cfg.get("eyewear", []):
            fit = dict(founder_styles.EYEWEAR_FIT, **cfg.get("eyewear_fit", {}))
            # glasses are sized for the plain head, so they grow with it
            k, pivot = founder_base.HEAD_SCALE, founder_base.HEAD_PIVOT
            if label == "Sunglasses" and sheets:
                # the eyes were moved to the sheet's eye line, so the shades follow them
                moved = cfg["eyes"]["z"] - founder_styles.FOUNDERS[who]["eyes"]["z"]
                fit["centre"] = (fit["centre"][0], fit["centre"][1], fit["centre"][2] + moved)
            fit["centre"] = tuple((pivot + (np.array(fit["centre"]) - pivot) * k) / k)
            objects[label] = eyewear.add(f"{cfg['name']}_{label}", style, arm, cfg["height"] * k, **fit)
    if sheets:
        views, sheet, model = sheet_fit
        model.update(landmarks(cfg, objects))
        sheet_paint.paint(objects, cfg, views, sheet, model, rig)
    if clips:
        anim = rig.Animator(arm)
        founder_anims.add_clips(anim, cfg["height"])
        anim.finish()
    rig.export_glb(out_path)
    return {name: len(obj.data.polygons) for name, obj in objects.items()}


def fit_to_sheet(cfg, sheets):
    """Read the sheet's head, size the model's head scales to it and move the
    modelled eyes to where the sheet's eyes will be painted. Returns the
    updated settings and what paint() needs."""
    views = {v: sheet_paint.View(f"{sheets}-{v}.png") for v in sheet_paint.VIEWS}
    sheet = sheet_paint.SheetHead(views, cfg["colours"]["skin"], glasses=any(l == "Glasses" for l, _ in cfg.get("eyewear", [])))
    rig.reset_scene()
    pre = dict(cfg, painted=True)
    for key, change in cfg.get("sheet_tweaks", {}).items():
        pre[key] = dict(pre[key], **change)
    _, objects = founder_base.build(pre, founder_styles.hair_pieces, only=["Skin", "Hair"])
    head = np.concatenate([sheet_paint._mesh_arrays(o)[0] for o in objects.values()])
    h, k = cfg["height"], founder_base.HEAD_SCALE
    pivot = founder_base.HEAD_PIVOT
    head_top = head[:, 2].max()
    chin_z = pivot[2] * h
    sx, sz = sheet_paint.head_fit(sheet, head, head_top, chin_z)
    # the sheet's eyes, in model metres, then back into the unit head space
    ex = (sheet.right[0] - sheet.cx) / sx
    ez = head_top - (sheet.eye_row - sheet.top) / sz
    a_px, b_px = sheet.eye_half
    eyes = dict(cfg["eyes"])
    grow = ((a_px + 6) / sx) / (eyes["a"] * k * h)     # the white plus the lid edge around it
    eyes.update(x=ex / (k * h), z=pivot[2] + (ez / h - pivot[2]) / k, a=eyes["a"] * grow,
                b_up=eyes["b_up"] * grow, b_down=eyes["b_down"] * grow,
                iris=eyes["iris"] * grow, pupil=eyes["pupil"] * grow)
    cfg = dict(cfg, eyes=eyes, painted=True)
    for key, change in cfg.get("sheet_tweaks", {}).items():   # shape changes that follow the sheet
        cfg[key] = dict(cfg[key], **change)
    model = dict(sx=sx, sz=sz, head_top=head_top, chin_z=chin_z, eye_z=ez)
    print("sheet fit", dict(sx=round(sx), sz=round(sz), eye_x=round(ex, 4), eye_z=round(ez, 4), grow=round(grow, 2)))
    return cfg, (views, sheet, model)


def landmarks(cfg, objects):
    """Points on the built model that the sheet fit lines up with (metres)."""
    h, k = cfg["height"], founder_base.HEAD_SCALE
    pivot = founder_base.HEAD_PIVOT
    eyes = cfg["eyes"]
    pts = [sheet_paint._mesh_arrays(o)[0] for label, o in objects.items() if label not in ("Sunglasses", "Glasses")]
    allp = np.concatenate(pts)
    eye_z = (pivot[2] + (eyes["z"] - pivot[2]) * k) * h
    skin = sheet_paint._mesh_arrays(objects["Skin"])[0]
    near = skin[(np.abs(skin[:, 0]) < 0.012) & (skin[:, 2] > eye_z - 0.09) & (skin[:, 2] < eye_z)]
    legs = sheet_paint._mesh_arrays(objects["Bottom"])[0] if "Bottom" in objects else allp
    knee = legs[(legs[:, 2] > 0.22) & (legs[:, 2] < 0.28)]
    return dict(top=allp[:, 2].max(), nose_y=near[:, 1].min(), knee_y=(knee[:, 1].min() + knee[:, 1].max()) / 2)


if __name__ == "__main__":
    args = sys.argv[1:]
    only = None
    if "--only" in args:
        only = args[args.index("--only") + 1].split(",")
        del args[args.index("--only"):args.index("--only") + 2]
    clips = "--no-clips" not in args
    sheets = None
    if "--sheets" in args:
        sheets = args[args.index("--sheets") + 1]
        del args[args.index("--sheets"):args.index("--sheets") + 2]
    args = [a for a in args if not a.startswith("--")]
    counts = build(args[0], args[1], only=only, clips=clips, sheets=sheets)
    print(counts, "total", sum(counts.values()))
