"""Check a cloud-free patch on the retained sky views, not the engine sky-color setting."""
from pathlib import Path
import json
import sys

import cv2
import numpy as np


def sky(path):
    frame = cv2.imread(str(path))
    if frame is None or frame.shape[1] != 980 or not path.name.endswith('-sky.png'):
        raise ValueError(path)
    roi = frame[40:80, 32:132, ::-1]
    return {'sky': path.name, 'rgbMedian': np.median(roi, axis=(0, 1)).tolist()}


if __name__ == '__main__':
    print(json.dumps([sky(Path(q)) for q in sys.argv[1:]]))
