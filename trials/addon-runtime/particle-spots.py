"""Read isolated color marks in trial screenshots. Requires opencv-python."""
import argparse
import json
from pathlib import Path

import cv2


def centers(mask):
    _, _, stats, points = cv2.connectedComponentsWithStats(mask, connectivity=8)
    return [[round(float(x), 2), round(float(y), 2), int(s[-1])]
            for (x, y), s in zip(points[1:], stats[1:]) if s[-1] >= 5]


def spots(path):
    frame = cv2.imread(str(path))
    if frame is None:
        raise ValueError(path)
    # OpenCV stores BGR. A mark is one connected component, not necessarily one live particle.
    aqua = centers(cv2.inRange(frame, (160, 140, 0), (255, 255, 60)))
    gold = centers(cv2.inRange(frame, (0, 65, 180), (80, 192, 255)))
    white = centers(cv2.inRange(frame, (200, 200, 200), (255, 255, 255)))
    out = {"png": path.name, "size": [frame.shape[1], frame.shape[0]]}
    for name, points in (("aqua", aqua), ("gold", gold), ("white", white)):
        out[name] = len(points)
        if 0 < len(points) <= 48:
            out[name + "XY"] = sorted(points, key=lambda p: (p[0], p[1]))
        if len(points) > 48:
            out[name + "Area"] = [min(p[2] for p in points), max(p[2] for p in points)]
    return out


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("files", type=Path, nargs="+")
    for f in parser.parse_args().files:
        print(json.dumps(spots(f), separators=(",", ":")))
