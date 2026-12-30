"""Count five pane colors in the original Oriel JPEGs, without changing the captures."""
import json
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
IMAGES = ROOT / "static/img/design/addon-runtime"


def measure(path):
    with Image.open(path) as image:
        p = np.asarray(image.convert("RGB"), dtype=np.float64)
    assert p.shape == (542, 540, 3)
    # Exclude the HUD. A label requires both the expected hue and a saturated surface.
    refs = np.array([[246,22,118],[255,244,35],[18,249,185],[138,65,253],[42,167,254]])
    refs = refs / refs.max(axis=1, keepdims=True)
    rgb = p[60:480, 76:464]
    bright = rgb.max(axis=2)
    chroma = bright - rgb.min(axis=2)
    norm = rgb / np.maximum(bright[:,:,None],1)
    counts = []
    for ref in refs:
        ok = (np.max(abs(norm-ref), axis=2)<0.11) & (bright>90) & (chroma>60)
        counts.append(int(ok.sum()))
    return counts


if __name__ == "__main__":
    rows = {}
    for p in sorted(IMAGES.glob("oriel-*.jpg")):
        key = p.stem.removeprefix("oriel-")
        rows[key] = measure(p)
    print(json.dumps(rows, indent=2))
