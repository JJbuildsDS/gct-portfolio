"""Cuts project media tiles out of the portfolio deck pages.

The deck (Studio-GCT-Portfolio-Deck.pdf, 30 flattened slides, 1920 px wide) is
the only source of project media supplied so far. Render it first with:
    pdftoppm -r 144 -png Studio-GCT-Portfolio-Deck.pdf deck/p
then run (the Gully Labs and Chaar Diwaari tiles now live in archive/work, do not copy them back; boxes sit inside each card's rounded corners and skip the slide's printed labels):  python3 tools/site/crop_deck.py <deck dir> public/work
Prints a JSON list of the tiles with their sizes.
"""
import json
import sys
from pathlib import Path
from PIL import Image

# (project, name, slide, box)
TILES = [
    ('pepper-pods', 'post-starters', 7, (1017, 227, 1246, 513)),
    ('pepper-pods', 'post-reserve', 7, (1299, 227, 1528, 513)),
    ('pepper-pods', 'type-display', 8, (981, 130, 1393, 676)),
    ('pepper-pods', 'palette', 8, (75, 70, 939, 352)),
    ('pepper-pods', 'logo', 8, (104, 436, 458, 664)),
    ('pepper-pods', 'menu-cover', 9, (92, 143, 492, 661)),
    ('pepper-pods', 'menu-pages', 9, (522, 143, 922, 661)),
    ('pepper-pods', 'pamphlet-1', 9, (998, 143, 1376, 615)),
    ('pepper-pods', 'pamphlet-2', 9, (1452, 143, 1829, 615)),
    ('pepper-pods', 'reel-frame', 10, (981, 132, 1393, 676)),
    ('pepper-pods', 'dal', 10, (1435, 116, 1846, 676)),
    ('pepper-mint', 'palette', 13, (75, 70, 939, 352)),
    ('pepper-mint', 'logo', 13, (128, 442, 433, 662)),
    ('pepper-mint', 'logo-grounds', 13, (528, 394, 939, 676)),
    ('pepper-mint', 'type-text', 13, (1435, 130, 1846, 676)),
    ('pepper-mint', 'post-zone', 14, (120, 237, 338, 511)),
    ('pepper-mint', 'post-walk-in', 14, (685, 237, 887, 511)),
    ('pepper-mint', 'zone-vr', 14, (1008, 780, 1166, 981)),
    ('pepper-mint', 'zone-softplay', 14, (1234, 780, 1391, 981)),
    ('pepper-mint', 'zone-arcade', 14, (1459, 780, 1614, 981)),
    ('pepper-mint', 'reel-frame', 14, (981, 108, 1393, 676)),
    ('brew-pods', 'palette', 16, (75, 70, 939, 352)),
    ('brew-pods', 'logo', 16, (158, 446, 404, 674)),
    ('brew-pods', 'logo-grounds', 16, (528, 394, 939, 676)),
    ('brew-pods', 'type-display', 16, (981, 130, 1393, 352)),
    ('brew-pods', 'type-text', 16, (1435, 130, 1846, 352)),
    ('brew-pods', 'cup-mockup', 16, (981, 436, 1846, 1001)),
    ('omniyat', 'reel-cover', 18, (1435, 556, 1778, 850)),
    ('music-videos', 'jhaag', 26, (519, 72, 948, 301)),
    ('music-videos', 'farebi', 26, (972, 72, 1402, 301)),
    ('music-videos', 'shut-up', 26, (1426, 72, 1855, 240)),
    ('music-videos', 'love-sex-dhokha', 26, (519, 558, 948, 787)),
    ('music-videos', 'thehra', 26, (972, 558, 1402, 787)),
    ('music-videos', 'je-tu-hundi-naal', 26, (1426, 558, 1855, 787)),
    ('gully-labs', 'campaign', 25, (75, 108, 886, 1001)),
    ('gully-labs', 'launch', 25, (981, 108, 1393, 660)),
]

deck, out = Path(sys.argv[1]), Path(sys.argv[2])
pages, rows = {}, []
for project, name, slide, box in TILES:
    if slide not in pages:
        pages[slide] = Image.open(deck / f'p-{slide:02d}.png').convert('RGB')
    tile = pages[slide].crop(box)
    (out / project).mkdir(parents=True, exist_ok=True)
    tile.save(out / project / f'{name}.webp', quality=90, method=6)
    rows.append({'project': project, 'name': name, 'w': tile.width, 'h': tile.height})
print(json.dumps(rows))
