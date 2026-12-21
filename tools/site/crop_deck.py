"""Cuts project media tiles out of the portfolio deck pages.

The deck (Studio-GCT-Portfolio-Deck.pdf, 30 flattened slides, 1920 px wide) is
the only source of project media supplied so far. Render it first with:
    pdftoppm -r 144 -png Studio-GCT-Portfolio-Deck.pdf deck/p
then run:  python3 tools/site/crop_deck.py <deck dir> public/work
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
    ('pepper-pods', 'post-evening', 7, (1581, 227, 1810, 513)),
    ('pepper-pods', 'type-display', 8, (970, 59, 1404, 687)),
    ('pepper-pods', 'palette', 8, (64, 59, 950, 363)),
    ('pepper-pods', 'logo', 8, (64, 383, 497, 687)),
    ('pepper-pods', 'menu-cover', 9, (92, 143, 492, 661)),
    ('pepper-pods', 'menu-pages', 9, (522, 143, 922, 661)),
    ('pepper-pods', 'pamphlet-1', 9, (998, 143, 1376, 615)),
    ('pepper-pods', 'pamphlet-2', 9, (1452, 143, 1829, 615)),
    ('pepper-pods', 'reel-frame', 10, (970, 125, 1404, 687)),
    ('pepper-pods', 'dal', 10, (1424, 125, 1857, 687)),
    ('pepper-mint', 'palette', 13, (64, 59, 950, 363)),
    ('pepper-mint', 'logo', 13, (64, 383, 497, 687)),
    ('pepper-mint', 'logo-grounds', 13, (517, 383, 950, 687)),
    ('pepper-mint', 'type-text', 13, (1424, 59, 1857, 687)),
    ('pepper-mint', 'post-zone', 14, (111, 228, 340, 513)),
    ('pepper-mint', 'post-walk-in', 14, (675, 228, 904, 513)),
    ('pepper-mint', 'series-zones', 14, (970, 708, 1857, 1012)),
    ('pepper-mint', 'reel-frame', 14, (970, 125, 1404, 687)),
    ('brew-pods', 'palette', 16, (64, 59, 950, 363)),
    ('brew-pods', 'logo', 16, (64, 383, 497, 687)),
    ('brew-pods', 'logo-grounds', 16, (517, 383, 950, 687)),
    ('brew-pods', 'type-display', 16, (970, 59, 1404, 363)),
    ('brew-pods', 'type-text', 16, (1424, 59, 1857, 363)),
    ('brew-pods', 'cup-mockup', 16, (970, 383, 1857, 1012)),
    ('omniyat', 'engagement-by-month', 18, (64, 59, 950, 525)),
    ('omniyat', 'reel-cover', 18, (1424, 545, 1857, 1012)),
    ('omniyat', 'pillars', 19, (517, 59, 1404, 525)),
    ('omniyat', 'january-calendar', 19, (517, 545, 950, 1012)),
    ('omniyat', 'twenty-year-series', 19, (970, 545, 1857, 1012)),
    ('music-videos', 'jhaag', 26, (517, 59, 950, 303)),
    ('music-videos', 'farebi', 26, (970, 59, 1404, 303)),
    ('music-videos', 'shut-up', 26, (1424, 59, 1857, 303)),
    ('music-videos', 'love-sex-dhokha', 26, (517, 545, 950, 789)),
    ('music-videos', 'thehra', 26, (970, 545, 1404, 789)),
    ('music-videos', 'je-tu-hundi-naal', 26, (1424, 545, 1857, 789)),
    ('gully-labs', 'campaign', 25, (64, 59, 950, 1012)),
    ('gully-labs', 'launch', 25, (970, 59, 1404, 687)),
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
