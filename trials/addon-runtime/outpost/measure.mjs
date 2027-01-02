import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { readdirSync } from 'node:fs';
import { decode } from '../emberclock/measure.mjs';

const captures = 'static/img/rendering/outpost';

// All samples use the same client coordinates. Only the crop changes.
export function crop(name) {
  if (name === 'titles') return [631, 286, 1299, 536];
  if (name.startsWith('pocket')) return [1280, 290, 650, 480];
  return [1382, 345, 548, 374];
}

export function measure(name) {
  const pixel = decode(join(captures, name + '.png'));
  const [left, top] = crop(name);
  const colors = [0x5ad9ff, 0xffca57, 0x8ae686];
  return colors.map((color, i) => {
    let count = 0;
    for (let x = 1480; x < 1892; x++) {
      if (pixel(x - left, 507 + 78 * i - top) === color) count++;
    }
    return count;
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const files = readdirSync(captures).filter(f => f.endsWith('.png')).sort();
  console.log(JSON.stringify(Object.fromEntries(files.map(file => [file, measure(file.slice(0, -4))]))));
}
