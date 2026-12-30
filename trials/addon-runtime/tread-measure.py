"""Read only. Verify the stored 14 five-lane captures and three wheel close-ups."""
from pathlib import Path
import json
import math

import cv2
import numpy as np

ROOT = Path(__file__).resolve().parents[2]
PICS = ROOT / "static/img/design/addon-runtime/tread"
REPORT = json.loads((ROOT / "trials/addon-runtime/results/tread.json").read_text(encoding="utf8"))
PALETTE = np.array([[33, 237, 111], [237, 35, 64], [237, 207, 35]])


def photo(name):
    data = np.fromfile(str(PICS / (name + ".png")), dtype=np.uint8)
    return cv2.imdecode(data, cv2.IMREAD_COLOR)


def lights(name, yaw, cars):
    image = photo(name)
    height, width = image.shape[:2]
    c, s = math.cos(math.radians(yaw)), math.sin(math.radians(yaw))
    # Camera axis (0.5, 0.5). The lamp tops project at 41.45 px per block at 720p.
    scale = height / 720 * 41.45
    codes = []
    for x, _, z, *_ in cars:
        lamps = []
        for j in (0.75, 0.25, -0.25, -0.75):
            u = round((width - 1) * 0.5 - scale * (x - 0.5 + 0.875 * s + j * c))
            v = round((height - 1) * 0.5 - scale * (z - 0.5 - 0.875 * c + j * s))
            rgb = np.median(image[v-3:v+4, u-3:u+4], axis=(0, 1))[::-1]
            distance = np.linalg.norm(PALETTE - rgb, axis=1)
            if min(distance) > 20:
                raise ValueError((name, u, v, rgb))
            lamps.append("GRY"[np.argmin(distance)])
        codes.append("".join(lamps))
    return codes


def centers(mask):
    _, _, stats, coords = cv2.connectedComponentsWithStats(mask.astype(np.uint8))
    return sorted([round(float(cx), 2), round(float(cy), 2), int(area)]
                  for (cx, cy), (*_, area) in zip(coords[1:], stats[1:])
                  if area >= 300 and 235 < cy < 435)


def pins(name):
    b, g, r = cv2.split(photo(name).astype(np.int16))
    orange = (r >= 120) & (g >= 60) & (r > g * 1.39) & (b < 60) & (g < 108)
    hubs = [h for h in centers(orange) if h[1] > 320]
    yellow = centers((r >= 118) & (g > 108) & (b < 50) & (r < g * 1.24) & (r > g * 0.99))
    angles = [round(math.degrees(math.atan2(h[0] - p[0], h[1] - p[1])), 2)
              for h, p in zip(hubs, yellow)]
    return [hubs, yellow, angles]


if __name__ == "__main__":
    records = REPORT["raw"]
    settled = {r["n"]: r["rows"] for r in records if r.get("stage") == "settled"}
    readings = {r["label"]: lights(r["label"], r["yaw"], settled[r["n"]])
                for r in records if r["op"] == "setup" and r["label"] != "pins"}
    wheels = {key: pins(key) for key in ("still", "plus", "minus")}
    if readings != REPORT["overview"] or wheels != REPORT["wheel"]:
        raise ValueError("Capture and record disagree")
    print(len(readings) * 20, "lights and six wheel markers match")
