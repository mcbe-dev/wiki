"""Read the recorded labels without resampling or altering the original JPEGs."""
import json
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
DATA = ROOT / "trials/addon-runtime/results/brass-gauge.json"
PICTURES = ROOT / "static/img/design/addon-runtime"
BOUNDS = {
    # Frame width -> left, top, right, bottom of the amount, excluding its frame.
    1132: (755, 151, 1090, 196),
    1030: (697, 139, 990, 174),
    1040: (712, 146, 1026, 187),
    1049: (700, 145, 1000, 187),
    1920: (847, 23, 1158, 65),
    368: (15, 86, 350, 132),
}


def path(name):
    if name.startswith("edge-"):
        return DATA.parent / "brass-gauge" / (name + ".jpg")
    return PICTURES / ("brass-gauge-" + name + ".jpg")


def glyphs(name):
    with Image.open(path(name)) as image:
        left, top, right, bottom = BOUNDS[image.width]
        mask = {
            (x, y) for y in range(top, bottom) for x in range(left, right)
            if min(image.getpixel((x, y))) > 128
        }
    columns = {x for x, _ in mask}
    rows = {y for _, y in mask}
    if not rows:
        raise ValueError("Missing text in " + name)
    height = max(rows) - min(rows) + 1
    for x in sorted(columns):
        if x - 1 in columns:
            continue
        width = 1
        while x + width in columns:
            width += 1
        yield tuple(
            (x + int((column + 0.5) * width / 5), min(rows) + int((row + 0.5) * height / 7)) in mask
            for row in range(7) for column in range(5)
        )


def alphabet():
    # The four manually read reference labels cover all digits, slash and dash.
    references = {
        "contrast-worn": "150/250",
        "contrast-pick": "694/2031",
        "demo-bow": "377/384",
        "demo-bucket": "--/--",
    }
    mapping = {}
    for name, text in references.items():
        for pattern, symbol in zip(glyphs(name), text, strict=True):
            if mapping.setdefault(pattern, symbol) != symbol:
                raise ValueError("Ambiguous character in " + name)
    if set(mapping.values()) != set("0123456789/-"):
        raise ValueError("Missing reference character")
    return mapping


def read(name, mapping):
    return "".join(mapping[pattern] for pattern in glyphs(name))


if __name__ == "__main__":
    report = json.loads(DATA.read_text(encoding="utf-8"))
    keys = alphabet()
    checked = 0
    for image in report["screens"]:
        expected = image["value"]
        if expected is None:
            continue
        actual = read(image["name"], keys)
        if actual != expected:
            raise ValueError((image["name"], expected, actual))
        checked += 1
    print(f"{checked} labels match, including four manually read references")
