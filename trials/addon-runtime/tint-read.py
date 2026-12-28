"""Check fixed camera samples in the 480 x 259 tint captures. Requires Pillow."""
import json
from pathlib import Path
from PIL import Image


ROOT = Path(__file__).with_name('results')


def read(row):
    with Image.open(ROOT / row['frame']) as file:
        assert file.size == (480, 259)
        image = file.convert('RGB')
    plain = row['test'] == 'plain'
    if plain:
        # The two in-world white blocks reflect independent command checks.
        for x in (205, 274):
            assert min(image.getpixel((x, 76))) > 110, row['frame']
    result = []
    for x in ([239] if plain else [188, 222, 253, 277]):
        box = image.crop((x - 4, 144, x + 5, 155))
        values = box.getextrema()
        active = [i for i, (low, _) in enumerate(values) if low > 100]
        assert len(active) == 1 and all(high < 6 for i, (_, high) in enumerate(values) if i not in active), row['frame']
        result.append(active[0])
    return result


if __name__ == '__main__':
    data = json.loads((ROOT / 'tint.json').read_text(encoding='utf8'))
    frames = [row for row in data if 'frame' in row]
    for row in frames:
        assert read(row) == row['colors'], row['frame']
    print(len(frames), 'frames,', sum(len(row['colors']) for row in frames), 'swatches matched')
