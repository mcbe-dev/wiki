"""Read the marker bands in the unedited 460 x 345 and 580 x 395 probe crops."""
import json
from pathlib import Path
import sys

import numpy as np
from PIL import Image


def read(path):
    with Image.open(path) as source:
        if source.size not in [(460, 345), (580, 395)]:
            raise ValueError(path)
        r, g, b = np.array(source.convert("RGB"), dtype=np.int16).transpose(2, 0, 1)
    # Include the narrow orange effect band. Compare the count before and after one input.
    orange = (r > 98) & (10 * g > 4 * r) & (10 * g < 6 * r) & (5 * b < r)
    # The pale collar is distinct from the grey floor in the third-person captures.
    y, x = np.nonzero((r > 178) & (g > 178) & (b > 174) &
                      (r - b >= 2) & (r - b <= 6) & (abs(r - g) <= 1))
    collar = [round(float(x.mean()), 1), round(float(y.mean()), 1)] if len(x) else None
    return [int(orange.sum()), collar]


if __name__ == "__main__":
    root = Path(sys.argv[1])
    print(json.dumps({p.stem: read(p) for p in sorted(root.glob("*.png"))}, indent=2))
