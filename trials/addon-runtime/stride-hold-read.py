"""Measure the unedited side-view PNGs with NumPy and Pillow. Write JSON to stdout."""
import json
from pathlib import Path
import sys

import numpy as np
from PIL import Image


def read(path):
    with Image.open(path) as source:
        if source.size not in [(864, 360), (720, 360)]:
            raise ValueError(path)
        r, g, b = np.array(source.convert("RGB"), dtype=np.int16).transpose(2, 0, 1)
    if path.stem.startswith(("speed-", "distance-", "walking")):
        bounds = [0, 864]
    elif path.stem.startswith("demo-"):
        bounds = [0, 360, 720]
    else:
        bounds = [0, 288, 576, 864]
    y, x = np.indices(r.shape)
    masks = {
        "markerX": ((r > 102) & (g < 40) & (b > 90) & (y < 56), x),
        "railX": ((r > 146) & (abs(r - b) < 7) & (y >= 56) & (y <= 76), x),
        "orangeX": ((r > 115) & (g > 48) & (g < 129) & (b < 27) & (y > 200), x),
        "cyanX": ((r < 35) & (g > 110) & (b > 126) & (y > 200), x),
        "yellowY": ((r > 118) & (g > 118) & (b < 30) & (y < 160), y),
    }
    rows = []
    for left, right in zip(bounds, bounds[1:]):
        row = {}
        for label, (mask, axis) in masks.items():
            pixels = axis[mask & (x >= left) & (x < right)]
            if not len(pixels):
                raise ValueError((path, left, label))
            row[label] = round(float(pixels.mean()), 1)
        rows.append(row)
    return rows


if __name__ == "__main__":
    print(json.dumps({p.stem: read(p) for p in sorted(Path(sys.argv[1]).glob("*.png"))}, indent=2))
