"""Re-read the two 9-bit rows on the 750x404 screenshots. Requires Pillow."""
import json
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).with_name('results')
# Sample at the centers of the perspective-projected pixels, from the tall end.
X = [311, 328, 344, 360, 374, 388, 401, 413, 425]
Y = [
    ([138, 140, 142, 143, 145, 147, 148, 149, 151], [157, 159, 160, 161, 162, 163, 164, 165, 166]),
    ([192, 192, 192, 192, 193, 193, 193, 193, 194], [211, 211, 211, 210, 210, 210, 210, 209, 209]),
    ([245, 244, 243, 242, 241, 240, 239, 238, 237], [264, 262, 261, 260, 258, 257, 256, 254, 252]),
    ([299, 296, 293, 291, 288, 286, 284, 282, 280], [318, 314, 311, 308, 305, 302, 299, 297, 295]),
]


def decode(name):
    with Image.open(ROOT / (name + '.png')) as image:
        assert image.size == (750, 404)
        rgb = image.convert('RGB')

    def lit(x, y):
        return int(max(rgb.getpixel((x, y))) > 85)

    rows = []
    for i, pair in enumerate(Y):
        ends = [lit(293, [145, 201, 257, 312][i]), lit(436, [152, 194, 236, 278][i]),
                lit(436, [167, 209, 251, 293][i])]
        assert len(set(ends)) == 1, (name, i, ends)
        values = [sum(lit(x, y) << bit for bit, (x, y) in enumerate(zip(X, line))) for line in pair]
        if not ends[0]:
            assert not any(values), (name, i, values)
        rows.append(values if ends[0] else None)
    return rows


if __name__ == '__main__':
    frames = 0
    for row in json.loads((ROOT / 'armorgauge.json').read_text(encoding='utf8')):
        if 'frame' in row:
            assert decode(row['frame']) == row['display'], row['frame']
            frames += 1
    print(frames, 'frames match')
