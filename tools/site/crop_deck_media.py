"""Cuts project media out of the portfolio deck for the site's media strips.

The deck (Studio-GCT-Portfolio-Deck.pdf, 30 slides, each one 1920 x 1080 image)
is the only source of project media supplied so far. The 6-project-media folder
and the videos zip named in 7-CONTENT-NOTES.txt have not been uploaded.

Usage:
    pdfimages -j Studio-GCT-Portfolio-Deck.pdf /tmp/deck/full
    python3 tools/site/crop_deck_media.py /tmp/deck public/gct/media

Each entry: output name, slide number (1 based), crop box (left, top, right, bottom).
Left out on purpose: the Pepper Mint neon sign tile and venue cover (not GCT work
or unclear), tiles that show children's faces, the client quote, pricing.
The Shut Up thumbnail is cut above a view-count badge that is part of the artwork.
"""
import sys
from pathlib import Path
from PIL import Image

CROPS = [
    # Pepper Pods
    ("pepper-pods/post-starters", 10, (111, 227, 339, 512)),
    ("pepper-pods/post-reserve", 10, (393, 227, 621, 512)),
    ("pepper-pods/post-nandotsav", 10, (675, 227, 903, 512)),
    ("pepper-pods/reel-makkhan", 10, (988, 128, 1388, 672)),
    ("pepper-pods/shot-dal", 10, (1441, 128, 1838, 672)),
    ("pepper-pods/logo", 8, (78, 440, 484, 674)),
    ("pepper-pods/logo-colourways", 8, (531, 397, 936, 673)),
    ("pepper-pods/palette", 8, (78, 73, 936, 349)),
    ("pepper-pods/type-recia", 8, (984, 130, 1390, 674)),
    ("pepper-pods/menu-cover", 9, (92, 143, 492, 661)),
    ("pepper-pods/menu-pages", 9, (522, 143, 922, 661)),
    ("pepper-pods/pamphlet-1", 9, (998, 143, 1375, 614)),
    ("pepper-pods/pamphlet-2", 9, (1451, 143, 1828, 614)),
    # Pepper Mint
    ("pepper-mint/post-pick-your-zone", 14, (111, 227, 339, 512)),
    ("pepper-mint/post-where-are-you-going", 14, (675, 227, 903, 512)),
    ("pepper-mint/series-pick-your-zone", 14, (990, 764, 1850, 990)),
    ("pepper-mint/birthday-campaign", 14, (106, 764, 508, 990)),
    ("pepper-mint/logo", 13, (78, 440, 484, 674)),
    ("pepper-mint/logo-colourways", 13, (531, 397, 936, 673)),
    ("pepper-mint/palette", 13, (78, 73, 936, 349)),
    ("pepper-mint/type-gotham", 13, (1437, 130, 1843, 674)),
    # Brew Pods
    ("brew-pods/cup-mockup", 16, (984, 395, 1843, 998)),
    ("brew-pods/logo", 16, (78, 440, 484, 674)),
    ("brew-pods/logo-colourways", 16, (531, 397, 936, 673)),
    ("brew-pods/palette", 16, (78, 73, 936, 349)),
    ("brew-pods/type-sentient", 16, (984, 73, 1389, 349)),
    ("brew-pods/type-general-sans", 16, (1437, 73, 1842, 349)),
    # OMNIYAT
    ("omniyat/top-reel-oct-2025", 18, (1437, 558, 1843, 998)),
    ("omniyat/engagement-by-month", 18, (78, 73, 936, 511)),
    # Gully Labs x Royal Enfield
    ("gully-labs/keep-hunting-1", 25, (78, 132, 936, 998)),
    ("gully-labs/keep-hunting-2", 25, (984, 132, 1390, 674)),
    # Music video credits
    ("music-videos/jhaag", 26, (531, 68, 936, 296)),
    ("music-videos/farebi", 26, (984, 68, 1390, 296)),
    ("music-videos/shut-up", 26, (1437, 68, 1843, 240)),
    ("music-videos/lovesexdhoka", 26, (531, 552, 936, 782)),
    ("music-videos/thehra", 26, (984, 552, 1390, 782)),
    ("music-videos/je-tu-hundi-naal", 26, (1437, 552, 1843, 782)),
]

TARGET_HEIGHT = 720  # strips show tiles 360 px tall, so this is 2x
MAX_UPSCALE = 2.5


def main(deck_dir, out_dir):
    deck_dir, out_dir = Path(deck_dir), Path(out_dir)
    manifest = []
    for name, slide, box in CROPS:
        im = Image.open(deck_dir / f"full-{slide - 1:03d}.jpg").convert("RGB").crop(box)
        scale = min(MAX_UPSCALE, TARGET_HEIGHT / im.height)
        if scale > 1.0:
            im = im.resize((round(im.width * scale), round(im.height * scale)), Image.LANCZOS)
        out = out_dir / f"{name}.webp"
        out.parent.mkdir(parents=True, exist_ok=True)
        im.save(out, "WEBP", quality=84, method=6)
        manifest.append((name, im.width, im.height, out.stat().st_size))
    for row in manifest:
        print("%-44s %4d x %4d  %6.1f KB" % (row[0], row[1], row[2], row[3] / 1024))
    print("total %.0f KB" % (sum(r[3] for r in manifest) / 1024))


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
