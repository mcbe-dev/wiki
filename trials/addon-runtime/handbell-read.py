"""Verify original Handbell screenshots. Requires NumPy and Pillow."""
import hashlib
import json
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent
DATA = json.loads((ROOT / "results" / "handbell.json").read_text(encoding="utf8"))
IMAGES = ROOT.parents[1] / "static" / "img" / "design" / "addon-runtime"


def board(image):
    pixels = np.asarray(image.convert("RGB"))
    assert pixels.shape == (304,560,3)
    r,g,b = pixels.transpose(2,0,1)
    masks = [
        ((r>180) & (g<95) & (b>75) & (b<170),(43,125)),
        ((r<60) & (g>150) & (b>165),(232,250)),
        ((r>85) & (r<172) & (g>180) & (b<60),(430,534)),
    ]
    return [center(mask,x) for mask,x in masks]


def center(mask,span):
    x0,x1 = span
    ys = np.flatnonzero(mask[:,x0:x1].sum(axis=1) >= 4)
    if len(ys)<38:
        return None
    assert len(ys)<=51 and ys[-1]-ys[0]+1 == len(ys)
    return (int(ys[0])+int(ys[-1]))/2


def demo(image):
    pixels = np.asarray(image.convert("RGB"))
    assert pixels.shape==(289,268,3)
    r,g,b=pixels.transpose(2,0,1)
    gold = (r>161) & (r<208) & (g>116) & (g<160) & (b>48) & (b<85)
    return [center(gold,(94,108))]


def photo(key):
    path = IMAGES / ("handbell-" + key + ".png")
    assert hashlib.sha256(path.read_bytes()).hexdigest() == DATA["images"][key]
    return Image.open(path)


def main():
    seen = set()
    for key, region in (("board","board"), ("demo","demo")):
        crop = DATA["regions"][region]
        with photo(key) as image:
            assert image.size == (crop["width"],crop["height"])
        seen.add(key)
    for run in DATA["runs"]:
        label = run["name"]
        read = board if run["session"] == "board" else demo
        baseline = None
        for key, _, _, rise in DATA["frames"]:
            if not key.startswith(label+"-"):
                continue
            with photo(key) as image:
                positions = read(image)
            if baseline is None:
                assert key == label+"-00"
                baseline = positions
            actual = [None if y is None else base-y for base,y in zip(baseline,positions)]
            assert actual == rise, (key, actual, rise)
            seen.add(key)
        assert baseline
    with photo("again-00") as image:
        idle = demo(image)
    for i in range(4):
        key = "join"+str(i)
        with photo(key) as image:
            assert demo(image) == idle
        seen.add(key)
    assert seen == set(DATA["images"])
    print(len(seen),"original PNGs checked,",len(DATA["frames"]),"marker readings matched.")


if __name__ == "__main__":
    main()
