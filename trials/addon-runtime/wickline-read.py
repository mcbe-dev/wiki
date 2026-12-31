"""Read fixed areas of native-resolution Wickline JPEGs without altering them."""
import json
from pathlib import Path

from PIL import Image, ImageStat


root = Path(__file__).resolve().parents[2] / "static/img/design/addon-runtime"
areas = {
    "front": [(345, 406, 359, 434), (295, 551, 412, 590), (1266, 415, 1273, 428)],
    "wide": [(712, 471, 724, 505), (303, 471, 315, 505)],
    "yard": [(221, 218, 232, 241), (1596, 226, 1601, 238)],
}
photos = {
    "front": ["dark", "manual-wide", "both-wide", "powered-wide", "power-off-wide",
              "power-again-wide", "cut-after-wide"],
    "wide": ["latched-duo", "latch-after", "new-duo", "new-off", "break-done"],
    "yard": ["demo-yard", "day-off", "day-lever", "day-kept", "day-drop"],
}
rows = {}
for view, names in photos.items():
    for name in names:
        with Image.open(root / ("wickline-" + name + ".jpg")) as image:
            rows[name] = [ImageStat.Stat(image.crop(area)).median for area in areas[view]]
print(json.dumps(rows))
