"""Track the beak and chest of the three actors in 620px trial frames with opencv-python."""
import json
from pathlib import Path
import sys

import cv2
import numpy as np


def center(mask):
    y, x = np.nonzero(mask)
    return [round(float(x.mean()), 2), round(float(y.mean()), 2)] if len(x) >= 5 else [None, None]


def read(path):
    frame = cv2.imread(str(path))
    if frame is None or frame.shape[:2] != (334, 620):
        raise ValueError(path)
    readings = []
    for mid in (155, 310, 465):
        sample = frame[75:245, mid-68:mid+68].astype('int16')
        b, g, r = cv2.split(sample)
        x, _ = center((r > 95) & (r > g + 44) & (g > b + 33) & (b < 64))
        _, y = center((b > 90) & (g > 90) & (r < 64) & (g > r + 59))
        readings.append([None if x is None else round(mid + x - 68, 2), None if y is None else round(y + 75, 2)])
    return readings


if __name__ == '__main__':
    print(json.dumps([read(Path(path)) for path in sys.argv[1:]], separators=(',', ':')))
