"""Decode relaydot's fixed 1120 x 603 frames. Requires opencv-python."""
import json
import sys
from pathlib import Path

import cv2
import numpy as np


def mark(frame, x, y):
    roi = frame[y-12:y+13, x-21:x+22]
    b, g, r = np.median(roi, axis=(0, 1))
    if r > 180 and b > 145 and g < 60:
        return 'P'
    if r > 175 and b < 60 and g > 75:
        return 'G'
    if b > 170 and g > 145 and r < 55:
        return 'C'
    raise ValueError((x, y, (r, g, b)))


def read(path):
    frame = cv2.imread(str(path))
    if frame is None or frame.shape[:2] != (603, 1120):
        raise ValueError(path)
    sliders = []
    for x in (373, 747):
        mask = cv2.inRange(frame[40:54, x-45:x+46], (140, 140, 140), (255, 255, 255))
        xs = np.nonzero(mask)[1]
        sliders.append(round(float(np.mean(xs)) - 45, 1) if len(xs) else None)
    return {"png": path.name,
            "pairs": [''.join(mark(frame, x, y) for x in (373, 747))
                      for y in (109, 168, 227, 286, 344, 403, 462, 519)],
            "sliderDx": sliders}


if __name__ == '__main__':
    print(json.dumps([read(Path(p)) for p in sys.argv[1:]]))
