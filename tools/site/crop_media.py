"""Cut project media out of the supplied portfolio deck.

The deck (Studio-GCT-Portfolio-Deck.pdf, 30 slides, each one flattened image
1920 px wide) is the only source of project media supplied so far. This script
crops tiles out of rendered slides and writes them as WebP into
public/gct/work/<project>/, plus a manifest with pixel sizes that the content
files copy from. Two things change on the way: the dark rounded corners of the
slide tiles are filled with the nearest colour in the same row, and the six
small Pepper Mint posts on slide 14 are set side by side in one tile.

Usage:
    pdftoppm -jpeg -jpegopt quality=92 -scale-to-x 1920 -scale-to-y -1 deck.pdf <dir>/s
    python3 tools/site/crop_media.py <dir> [avantus_img_dir]
"""
import json
import math
import sys
from pathlib import Path

from PIL import Image

SRC = Path(sys.argv[1])
AVANTUS = Path(sys.argv[2]) if len(sys.argv) > 2 else Path('static/avantus_v2/img12')
OUT = Path('public/gct/work')

# name: (slide, left, top, right, bottom)
CROPS = {
    'pepper-pods': {
        'cover': (6, 0, 0, 1920, 1080),
        'post-starters': (7, 1017, 227, 1246, 512),
        'post-reserve': (7, 1299, 227, 1528, 512),
        'shot-in-house': (10, 1424, 130, 1857, 687),
        'reel-frame': (10, 970, 130, 1404, 687),
        'menu-cover': (9, 101, 153, 483, 651),
        'menu-pages': (9, 522, 143, 922, 661),
        'pamphlet-1': (9, 998, 143, 1376, 614),
        'pamphlet-2': (9, 1452, 143, 1829, 614),
        'palette': (8, 64, 59, 950, 363),
        'logo-grounds': (8, 517, 383, 950, 687),
        'type-display': (8, 970, 59, 1404, 687),
        'playbook': (8, 998, 843, 1829, 955),
    },
    'pepper-mint': {
        'palette': (13, 64, 59, 950, 363),
        'logo-grounds': (13, 517, 383, 950, 687),
        'type-text': (13, 1424, 59, 1857, 687),
        'guidelines': (13, 998, 837, 1829, 927),
        'post-pick-your-zone': (14, 119, 236, 338, 511),
        'post-walk-in': (14, 684, 236, 902, 511),
        'reel-frame': (14, 970, 59, 1404, 687),
    },
    'brew-pods': {
        'cover': (15, 0, 0, 1920, 1080),
        'palette': (16, 64, 59, 950, 363),
        'primary-logo': (16, 64, 383, 497, 687),
        'logo-grounds': (16, 517, 383, 950, 687),
        'cup-mockup': (16, 970, 383, 1857, 1011),
        'type-sentient': (16, 970, 59, 1404, 363),
        'type-general-sans': (16, 1424, 59, 1857, 363),
        'creative-first-cup': (5, 764, 730, 968, 984),
    },
    'omniyat': {
        'cover': (17, 0, 0, 1920, 1080),
        'reel-cover': (18, 1424, 546, 1857, 840),
        'engagement-by-month': (18, 64, 59, 950, 525),
        'pillars': (19, 517, 59, 1404, 525),
        'january-2026': (19, 517, 546, 950, 1011),
    },
    'gully-labs-royal-enfield': {
        'campaign': (25, 64, 130, 950, 1011),
        'launch-creative': (25, 970, 130, 1404, 687),
    },
    'music-videos': {
        'jhaag': (26, 517, 59, 950, 303),
        'farebi': (26, 970, 59, 1404, 303),
        'shut-up': (26, 1424, 59, 1857, 244),
        'love-sex-dhokha': (26, 517, 546, 950, 790),
        'thehra': (26, 970, 546, 1404, 790),
        'je-tu-hundi-naal': (26, 1424, 546, 1857, 790),
    },
}

# Slide tiles are rounded boxes on black, so their corners come out dark.
CORNER = 40
SQUARE = {'cover', 'post-starters', 'post-reserve', 'post-pick-your-zone', 'post-walk-in', 'menu-cover', 'menu-pages',
          'pamphlet-1', 'pamphlet-2', 'playbook', 'guidelines', 'creative-first-cup'}


def fill_corners(im, radius=CORNER):
    px = im.load()
    w, h = im.size
    for row in range(radius):
        inset = math.ceil(radius - math.sqrt(radius * radius - (radius - row - 0.5) ** 2)) + 2
        for y in (row, h - 1 - row):
            for x in range(min(inset, w // 2)):
                px[x, y] = px[inset, y]
                px[w - 1 - x, y] = px[w - 1 - inset, y]
    return im


manifest = {}
for project, crops in CROPS.items():
    (OUT / project).mkdir(parents=True, exist_ok=True)
    for name, (slide, l, t, r, b) in crops.items():
        im = Image.open(SRC / f's-{slide:02d}.jpg').convert('RGB').crop((l, t, r, b))
        if name not in SQUARE:
            im = fill_corners(im)
        path = OUT / project / f'{name}.webp'
        im.save(path, 'WEBP', quality=88, method=6)
        manifest[f'{project}/{name}'] = {'w': im.width, 'h': im.height, 'slide': slide}

# Pepper Mint: the four posts of the series and two more, all from slide 14.
FEED = [(1004, 778, 1162, 981), (1229, 778, 1387, 981), (119, 778, 284, 981),
        (1454, 778, 1612, 981), (1679, 778, 1837, 981), (336, 778, 498, 981)]
GAP = 10
feed = Image.new('RGB', (3 * 160 + 2 * GAP, 2 * 203 + GAP), (18, 22, 28))
slide14 = Image.open(SRC / 's-14.jpg').convert('RGB')
for i, box in enumerate(FEED):
    post = slide14.crop(box).resize((160, 203), Image.LANCZOS)
    feed.paste(post, ((i % 3) * (160 + GAP), (i // 3) * (203 + GAP)))
feed.save(OUT / 'pepper-mint' / 'feed.webp', 'WEBP', quality=90, method=6)
manifest['pepper-mint/feed'] = {'w': feed.width, 'h': feed.height, 'slide': 14}

# Avantus: carousel covers already in this repo (static/avantus_v2/img12).
(OUT / 'avantus').mkdir(parents=True, exist_ok=True)
for n in (1, 2, 4, 7, 8, 9):
    im = Image.open(AVANTUS / f'p{n:02d}-1.webp').convert('RGB')
    im = im.resize((640, 800), Image.LANCZOS)
    im.save(OUT / 'avantus' / f'cover-{n:02d}.webp', 'WEBP', quality=84, method=6)
    manifest[f'avantus/cover-{n:02d}'] = {'w': 640, 'h': 800, 'source': f'static/avantus_v2/img12/p{n:02d}-1.webp'}

(OUT / 'manifest.json').write_text(json.dumps(manifest, indent=2) + '\n')
print(len(manifest), 'tiles')
