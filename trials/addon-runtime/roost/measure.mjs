import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { sample } from '../lumen/measure.mjs';

// Centers in the unscaled crop. Packet buttons and script counts carry the item data.
export function measure(dir = new URL('../../../static/img/rendering/roost/', import.meta.url)) {
  const images = {};
  for (const name of readdirSync(dir)
    .filter((x) => x.endsWith('.png'))
    .sort()) {
    const bytes = readFileSync(new URL(name, dir)),
      rgb = sample(bytes, 740);
    const key = name.slice(0, -4);
    const image = { sha256: createHash('sha256').update(bytes).digest('hex') };
    if (['pilot-missing', 'guide-key', 'guide-carrying'].includes(key)) {
      image.key = rgb(538, 679, 2);
      image.hotbar3 = rgb(688, 689, 4);
      image.hand = rgb(1587, 416, 8);
    } else if (key.includes('raised-')) image.chest = rgb(557, 174);
    else if (key !== 'lab-tower') {
      image.first = rgb(519, 242);
      image.second = rgb(519, 369);
    }
    images[key] = image;
  }
  return images;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  console.log(JSON.stringify(measure()));
