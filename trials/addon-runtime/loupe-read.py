"""Read marker bounds in native PNG regions. Requires Pillow, writes no images."""
import json
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
IMAGES = ROOT / "static/img/design/addon-runtime"
PINK = (229, 21, 171, 255)
BLUE = (18, 225, 235, 255)


def bounds(image, offset, area):
    ox, oy = offset
    left, top, right, bottom = area
    pixels = image.load()
    found = {}
    for y in range(max(top - oy, 0), min(bottom - oy, image.height)):
        for x in range(max(left - ox, 0), min(right - ox, image.width)):
            color = pixels[x, y]
            if color not in (PINK, BLUE):
                continue
            xx, yy = x + ox, y + oy
            b = found.setdefault(color, [xx, yy, xx, yy])
            b[0], b[2] = min(xx, b[0]), max(xx, b[2])
            b[1], b[3] = min(yy, b[1]), max(yy, b[3])
    return {
        "pink" if c == PINK else "blue": [x, y, x2 - x + 1, y2 - y + 1]
        for c, (x, y, x2, y2) in found.items()
    }


def measure(image_root=IMAGES):
    result = {}
    for path in sorted(image_root.glob("loupe-*.png")):
        key = path.stem[6:]
        if key.startswith(("hover-", "release-")):
            continue  # Labels obscure markers. The public RP contains no marker textures.
        with Image.open(path) as image:
            if key in ("large-classic-chest", "pair-classic-chest", "large-pocket-chest", "pair-pocket-chest"):
                points = ((417, 227), (439, 227)) if "classic" in key else ((1237, 325), (1254, 325))
                color = PINK if key.startswith("large") else BLUE
                if any(image.getpixel(p) != color for p in points):
                    raise ValueError(f"Pointer pixel mismatch in {path}")
            if image.mode != "RGBA":
                raise ValueError(f"Unexpected pixel format in {path}")
            if key == "board":
                result[key] = [bounds(image, (430, 5), (456 + 168*i, 5, 624 + 168*i, 285))["pink"]
                               for i in range(6)]
            elif key.endswith("-hud"):
                result[key] = {"hud": bounds(image, (480, 840), (480, 840, 1440, 1034))}
            elif key.endswith("-classic-chest"):
                result[key] = {
                    "chest": bounds(image, (568, 150), (568, 150, 1352, 510)),
                    "player": bounds(image, (568, 150), (568, 510, 1352, 876)),
                }
            elif key.endswith("-pocket-chest"):
                result[key] = {
                    "chest": bounds(image, (82, 85), (960, 85, 1838, 610)),
                    "player": bounds(image, (82, 85), (82, 85, 960, 610)),
                }
            else:
                raise ValueError(f"No region for {key}")
    return result


if __name__ == "__main__":
    expected = json.loads((Path(__file__).parent / "results/loupe.json").read_text(encoding="utf8"))
    observed = measure()
    if observed != expected["pixels"]:
        raise SystemExit(json.dumps(observed, indent=2))
    print(f"Matched {len(observed)} original captures, coordinates in client pixels.")
