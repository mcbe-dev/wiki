#!/usr/bin/env python3
"""Makes still.png, flow.png and bucket.png of a fluid from vanilla block textures.
Usage: python3 tools/recolor.py <resource_pack folder of Mojang/bedrock-samples> <fluid folder> <picture> [color] [opacity from 0 to 1]
picture   water, lava, or the name of a block texture. Two names with a comma are the still and the flowing one: honey_top,honey_side
color     #RRGGBB is multiplied with the picture, as the game does with the grey water. #RRGGBB:#RRGGBB runs from its darkest to its brightest point."""
import os, sys
from PIL import Image

PAIRS = {'water': ('water_still_grey', 'water_flow_grey'), 'lava': ('lava_still', 'lava_flow')}
brightness = lambda p: 0.3 * p[0] + 0.59 * p[1] + 0.11 * p[2]
to_rgb = lambda text: [int(text.lstrip('#')[i:i + 2], 16) for i in (0, 2, 4)]

def main(vanilla, folder, picture, color='#FFFFFF', opacity='1'):
    read = lambda name: Image.open(os.path.join(vanilla, 'textures', f'{name}.png')).convert('RGBA')
    alpha = round(255 * float(opacity))
    def paint(image):
        pixels = [image.getpixel((x, y)) for y in range(image.height) for x in range(image.width)]
        if ':' in color:
            dark, light = map(to_rgb, color.split(':'))
            low, high = min(map(brightness, pixels)), max(map(brightness, pixels))
            paint_one = lambda p: [round(d + (l - d) * (brightness(p) - low) / (high - low)) for d, l in zip(dark, light)]
        else:
            tint = to_rgb(color)
            paint_one = lambda p: [round(c * t / 255) for c, t in zip(p, tint)]
        image.putdata([(*paint_one(p), alpha) for p in pixels])
        return image
    names = PAIRS.get(picture) or picture.split(',')
    still, flow = (paint(read(f'blocks/{name}')) for name in (names[0], names[-1]))
    os.makedirs(folder, exist_ok=True)
    still.save(os.path.join(folder, 'still.png'))
    # The vanilla flow repeats every 16 pixels and moves down by one in each frame, which the build does by itself
    flow.crop((0, 0, 16, 16)).save(os.path.join(folder, 'flow.png'))

    # In the bucket, what is not grey belongs to the fluid
    bucket = read(f"items/bucket_{'lava' if picture == 'lava' else 'water'}")
    for y in range(16):
        for x in range(16):
            r, g, b, a = bucket.getpixel((x, y))
            if max(r, g, b) - min(r, g, b) >= 24: bucket.putpixel((x, y), (*still.getpixel((x, y))[:3], a))
    bucket.save(os.path.join(folder, 'bucket.png'))

if __name__ == '__main__':
    if not 4 <= len(sys.argv) <= 6: sys.exit(__doc__)
    main(*sys.argv[1:])
