import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { sample } from '../lumen/measure.mjs';

export const names = ['fiBefore', 'fiAfter', 'fiReopen'];
export const folder = new URL('../../../static/img/design/addon-runtime/finial/', import.meta.url);

// Original 1700 x 252 crops. The camera looks down, with +X pointing left.
// Use the centroid of the crimson beak. A wing can occlude part of the tail.
// Perspective shifts the projected angle, so compare directions, not exact yaw.
export function measure(name) {
  const rgb = sample(readFileSync(new URL(name + '.png', folder)), 252);
  return [420, 710, 995, 1280].map(center => {
    let sx = 0, sy = 0, n = 0;
    for (let y = 10; y < 240; y++) {
      for (let x = center - 128; x < center + 128; x++) {
        const [r, g, b] = rgb(x, y, 0);
        if (r > 100 && r > 2 * g && b > g + 8) {
          sx += x;
          sy += y;
          n++;
        }
      }
    }
    if (n < 50) throw Error('Missing beak in ' + name);
    return [Math.round(sx / n), Math.round(sy / n)];
  });
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  for (const name of names) console.log(name, JSON.stringify(measure(name)));
}
