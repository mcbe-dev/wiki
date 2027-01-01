import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { sample } from '../lumen/measure.mjs';

export const captures = ['quarter', 'half', 'whole', 'large', 'zero', 'negative', 'unit', 'again'];
export const folder = new URL('../../../static/img/design/addon-runtime/bellhop/', import.meta.url);

// Both diamonds stand against the same black wall. Use the outermost cyan pixels,
// including the side face. Each measurement is in the original 1700 × 380 crop.
export function measure(name) {
  const rgb = sample(readFileSync(new URL(name + '.png', folder)), 380);
  function box(x0, x1) {
    let left = x1, right = -1, top = 380, bottom = -1;
    for (let y = 15; y < 365; ++y) {
      for (let x = x0; x < x1; ++x) {
        const [r, g, b] = rgb(x, y, 0);
        if (g < r + 35 || b < r + 35 || g + b < 170) continue;
        left = Math.min(left, x);
        top = Math.min(top, y);
        right = Math.max(right, x);
        bottom = Math.max(bottom, y);
      }
    }
    if (right < 0) return null;
    return [left, top, right - left + 1, bottom - top + 1];
  }
  return { left: box(370, 745), right: box(990, 1275) };
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const extra = process.argv.slice(2);
  for (const name of [...captures, ...extra]) console.log(name, JSON.stringify(measure(name)));
}
