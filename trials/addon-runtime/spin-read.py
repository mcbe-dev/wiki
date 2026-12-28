"""Read the four fixed-camera spin frames using Pillow and NumPy."""
from pathlib import Path
import json
import math

import numpy as np
from PIL import Image

folder = Path(__file__).parent / "results"


def mask(name):
    with Image.open(folder / (name + ".png")) as image:
        red, green, _ = np.asarray(image.convert("RGB")).transpose(2, 0, 1)
    return (red > 140) & (green > 100)


def centers(line):
    coords, = np.where(line)
    return [part.mean() for part in np.split(coords, np.where(np.diff(coords) > 1)[0] + 1)]


def measure(name):
    reference = mask("spinCenter")
    xs = centers(reference.any(axis=0))
    ys = centers(reference.any(axis=1))
    assert (len(xs), len(ys)) == (10, 6)
    hits = mask(name)
    half = int(0.46 * np.mean(np.diff(xs)))
    angles = []
    for y in ys:
        for x in xs:
            top, left = round(y) - half, round(x) - half
            v, u = np.where(hits[top:top + 2 * half, left:left + 2 * half])
            assert len(v) > 0
            dx = u.mean() + left - x
            dy = v.mean() + top - y
            # Zero points down in the captured image. Positive angles turn left from there.
            angles.append(round(math.degrees(math.atan2(-dx, dy)), 2))
    return angles


if __name__ == "__main__":
    records = json.loads((folder / "spin.json").read_text(encoding="utf8"))
    for row in records:
        if "frame" in row:
            angles = measure(row["frame"])
            assert angles == row["angles"]
            errors = [abs((a - 24 * f + 90 * q + 180) % 360 - 180)
                      for a, (q, f, _) in zip(angles, row["cells"], strict=True)]
            print(row["frame"], len(set(round(a / 6) % 60 for a in angles)), round(max(errors), 2))
