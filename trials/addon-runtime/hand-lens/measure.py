"""Read the 99 in-game lamps in the 1080x846 comparison board PNG using Pillow."""
import json
from pathlib import Path

from PIL import Image

image_path = Path(__file__).resolve().parents[3] / 'static/img/content/hand-lens/board.png'
with Image.open(image_path) as picture:
    if picture.size != (1080, 846):
        raise ValueError('Expected the client crop documented in results/hand-lens.json')
    rows = []
    for row in range(11):
        bits = ''
        for col in range(9):
            # Sample left of the plus sign, away from the thin dash in inactive cells.
            x = round(294 + 85.4 * col) - 19
            y = 177 + 61 * row
            rgb = picture.getpixel((x, y))[:3]
            if 110 < max(rgb) < 180:
                raise ValueError((row, col, rgb))
            bits += '1' if max(rgb) >= 180 else '0'
        rows.append(bits)
print(json.dumps(rows))
