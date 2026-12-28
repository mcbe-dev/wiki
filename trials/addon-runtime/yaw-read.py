"""Read the unmoved 1220 x 657 overhead frames with OpenCV and NumPy."""
import json
from math import atan2, degrees, hypot
from pathlib import Path

import cv2
import numpy as np


ROOT = Path(__file__).with_name("results")


def points(mask):
    count, _, sizes, centers = cv2.connectedComponentsWithStats(mask.astype(np.uint8))
    return [(int(sizes[i, 4]), *centers[i]) for i in range(1, count) if sizes[i, 4] > 50]


def bearing(center, group, distance):
    x, y = center
    near = [p for p in group if abs(hypot(p[1] - x, p[2] - y) - distance) <= 4]
    assert len(near) == 1, near
    _, u, v = near[0]
    return round(degrees(atan2(u - x, y - v)), 2)


def read(file):
    pixels = cv2.imdecode(np.frombuffer((ROOT / file).read_bytes(), np.uint8), cv2.IMREAD_COLOR)
    assert pixels.shape == (657, 1220, 3)
    b, g, r = cv2.split(pixels)
    red = points((r > 100) & (g < 24) & (b < 24))
    green = points((g > 85) & (r < 24) & (b < 24))
    centers = [(x, y) for area, x, y in red if area > 190]
    tips = [p for p in red if p[0] <= 190]
    expected = 12 if "-fmt-" in file else 15
    assert len(centers) == len(green) == len(tips) == expected, file
    # At camera pitch 90 / yaw 0, world +X points left and +Z up.
    by_cell = {}
    for x, y in centers:
        col, row = round((1045 - x) / 217), round((545 - y) / 217)
        assert 0 <= col < 5 and 0 <= row < 3
        assert abs(1045 - col * 217 - x) < 3 and abs(545 - row * 217 - y) < 3
        by_cell[row * 5 + col] = (x, y)
    missing = {7, 8, 9} if expected == 12 else set()
    assert set(by_cell) == set(range(15)) - missing
    return [[bearing(c, tips, 79), bearing(c, green, 47)] for _, c in sorted(by_cell.items())]


if __name__ == "__main__":
    cv2.setNumThreads(1)
    frames = [row for row in json.loads((ROOT / "rideyaw.json").read_text("utf8")) if "frame" in row]
    for row in frames:
        assert read(row["frame"]) == row["bearings"], row["frame"]
    print(len(frames), "frames,", sum(len(row["bearings"]) for row in frames), "matched pairs")
