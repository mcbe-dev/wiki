"""Measure screening colors in the supplied, uncropped Windows captures.

Usage: python sight-read.py IMAGE.png ...  (Pillow and NumPy)
The masks are specific to this world, board palette, sky and camera positions.
"""
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image


def read(path):
    pixels = np.array(Image.open(path).convert("RGB"), dtype=np.int16)
    red, green, blue = pixels.transpose(2, 0, 1)
    width, height = pixels.shape[1], pixels.shape[0]
    if (width, height) == (1337, 720):
        # Dark blue board. Exclude the hand and screen edges.
        y, x = np.nonzero((blue - red > 7) & (blue < 126) & (red < 68) & (green < 95))
        keep = (abs(y - height / 2) < height * .4) & (abs(x - width / 2) < width * .38)
        x, y = x[keep], y[keep]
    elif (width, height) == (1220, 657):
        # Amber caps and navy body. Count only the central area used in the trial.
        navy = (red < 70) & (green < 90) & (blue < 108) & (blue - red > 8)
        amber = (red > 130) & (green > 70) & (green < 162) & (blue < 65) & (red - green > 40)
        y, x = np.nonzero(navy | amber)
        keep = (abs(y - height / 2) < 158) & (abs(x - width / 2) < 180)
        x, y = x[keep], y[keep]
    else:
        raise ValueError(f"Unexpected resolution in {path}: {width} x {height}")
    box = [int(x.min()), int(y.min()), int(x.max()), int(y.max())] if x.size else None
    return dict(area=int(x.size), box=box, size=[width, height])


if __name__ == "__main__":
    for image in sys.argv[1:]:
        print(json.dumps({"file": Path(image).name, **read(image)}))
