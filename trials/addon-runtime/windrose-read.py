"""Read the original Windrose marker captures with Python, Pillow and NumPy."""
import json
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
IMAGES = ROOT / "static/img/design/addon-runtime"


def measure(path):
    with Image.open(path) as image:
        rgb = np.asarray(image.convert("RGB"), dtype=np.int16)
    height, width = rgb.shape[:2]
    # Ignore the bottom HUD and hotbar icons. Keep avatar and world pixels intact.
    bounds = {(819, 1920): 640, (578, 568): 540}
    r, g, b = rgb[:bounds[(height, width)]].transpose(2, 0, 1)
    masks = {
        "magenta": (r > 145) & (g < 65) & (b > 75) & (r > b + 30),
        "mint": (r < 50) & (g > 178) & (b > 140) & (g > b + 3),
    }
    result = {}
    for name, mask in masks.items():
        for side, region in (("L", slice(None, width//2)), ("R", slice(width//2, None))):
            y, x = np.nonzero(mask[:, region])
            if len(x) < 60:
                continue
            offset = region.start or 0
            result[name + side] = [len(x), round(x.mean() + offset), round(y.mean())]
    return result


if __name__ == "__main__":
    rows = {}
    for p in sorted(IMAGES.glob("windrose-*.jpg")):
        key = p.stem.removeprefix("windrose-")
        if key.endswith(("-first", "-front", "-rear")):
            rows[key] = measure(p)
    print(json.dumps(rows, indent=2))
