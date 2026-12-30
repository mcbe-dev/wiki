"""Read the original 480 x 480 top-down PNG crops. Requires Pillow and NumPy."""
import json
import math
from pathlib import Path
import sys

import numpy as np
from PIL import Image


def marker(mask):
    ys, xs = np.nonzero(mask)
    if len(xs) < 24:
        return None
    return xs.mean(), ys.mean()


def angles(path):
    with Image.open(path) as image:
        if image.size != (480, 480):
            raise ValueError(path.name)
        red, green, blue = np.asarray(image.convert("RGB"), dtype=np.int16).transpose(2, 0, 1)
    center = marker((red > 215) & (green > 215) & (blue > 215))
    if center is None:
        raise ValueError("Missing center in " + path.name)
    masks = [
        (red < 55) & (green > 150) & (blue > 155),
        (red > 155) & (green > 65) & (green < 180) & (blue < 45),
        (red < 150) & (green > 155) & (blue < 70),
        (red > 155) & (green < 95) & (blue > 50) & (blue < 125),
    ]
    result = []
    for mask in masks:
        p = marker(mask)
        result.append(None if p is None else round(math.degrees(math.atan2(p[0] - center[0], center[1] - p[1])), 2))
    return result


if __name__ == "__main__":
    angles_by_file = {p.stem: angles(p) for p in sorted(Path(sys.argv[1]).glob("*.png"))}
    print("{")
    print(",\n".join("  " + json.dumps(k) + ": " + json.dumps(v) for k, v in angles_by_file.items()))
    print("}")
