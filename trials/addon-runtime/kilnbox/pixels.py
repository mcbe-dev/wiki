"""Compare the rendered cyan portions of the two meters in the original captures."""
from pathlib import Path

from PIL import Image

root = Path(__file__).resolve().parents[3] / "static/img/design/addon-runtime/kilnbox"
expected = {
    "foreign": (131, 0),
    "protect": (0, 0),
    "rejoin": (50, 0),
    "making": (64, 4),
    "three": (0, 0),
    "return": (100, 0),
    "finished": (0, 81),
}


def width(image, y):
    samples = (image.getpixel((x, y)) for x in range(680, 835))
    return sum(g > 140 and r < 120 and b > 130 for r, g, b in samples)


for name, target in expected.items():
    with Image.open(root / (name + ".png")) as frame:
        rgb = frame.convert("RGB")
        assert rgb.size == (960, 531)
        actual = width(rgb, 196), width(rgb, 297)
        assert actual == target, (name, actual, target)
        print(name, *actual)
