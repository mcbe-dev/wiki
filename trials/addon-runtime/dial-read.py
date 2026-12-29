"""Read the two five-digit clock boards by day or night in the supplied trial frames. Requires opencv-python."""
import json
from pathlib import Path
import sys
import math

import cv2
import numpy as np


PATTERNS = ['1111110', '0110000', '1101101', '1111001', '0110011',
            '1011011', '1011111', '1110000', '1111111', '1111011']


def digit(frame, x, y, dx, dy):
    bits = ''
    for a, b in [(0, -2), (1, -1), (1, 1), (0, 2), (-1, 1), (-1, -1), (0, 0)]:
        px, py = round(x + a * dx), round(y + b * dy)
        roi = frame[py-1:py+2, px-1:px+2]
        bits += '1' if np.median(roi.max(axis=2)) > 110 else '0'
    if bits not in PATTERNS:
        raise ValueError((x, y, bits))
    return str(PATTERNS.index(bits))


def read(path):
    image = cv2.imread(str(path))
    if image is None or image.shape[:2] != (646, 1200):
        raise ValueError(path)
    positions = []
    for col, mid in enumerate((417.25, 783.0)):
        num = int(''.join(digit(image, mid + dx, 486, 13, 13) for dx in [-20.75, 20.75]))
        y, x = np.indices(image.shape[:2])
        radial = np.hypot(x - mid, y - 290.25)
        mask = (radial >= 82) & (radial <= 102) & (image.min(axis=2) > 136)
        yy, xx = np.nonzero(mask)
        if len(xx) < 12:
            raise ValueError((path, col, len(xx)))
        angle = math.degrees(math.atan2(float(xx.mean()) - mid, 290.25 - float(yy.mean()))) % 360
        positions.append([num, round(angle, 2)])
    return {'png': path.name, 'dials': positions}


if __name__ == '__main__':
    print(json.dumps([read(Path(q)) for q in sys.argv[1:]]))
