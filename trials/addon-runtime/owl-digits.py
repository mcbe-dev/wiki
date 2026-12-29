"""Read fixed seven-segment displays in the supplied trial frames. Requires opencv-python."""
import json
from pathlib import Path
import sys

import cv2
import numpy as np


PATTERNS = ['1111110', '0110000', '1101101', '1111001', '0110011',
            '1011011', '1011111', '1110000', '1111111', '1111011']


def digit(frame, x, y, dx, dy):
    bits = ''
    for a, b in [(0, -2), (1, -1), (1, 1), (0, 2), (-1, 1), (-1, -1), (0, 0)]:
        px, py = round(x + a * dx), round(y + b * dy)
        roi = frame[py-1:py+2, px-1:px+2]
        bits += '1' if np.median(roi) > 110 else '0'
    if bits not in PATTERNS:
        raise ValueError((x, y, bits))
    return str(PATTERNS.index(bits))


def read(path):
    image = cv2.imread(str(path))
    if image is None or image.shape[:2] != (646, 1200):
        raise ValueError(path)
    columns = (320, 600, 880)
    heights = (96, 181, 471, 556)
    numbers = []
    for mid in columns:
        numbers.append([int(''.join(digit(image, mid + 45 * (col - 1.5), y, 15, 15)
                                    for col in range(4))) for y in heights])
    return {'png': path.name, 'values': numbers}


if __name__ == '__main__':
    print(json.dumps([read(Path(q)) for q in sys.argv[1:]]))
