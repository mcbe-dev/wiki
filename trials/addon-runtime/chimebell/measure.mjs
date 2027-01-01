import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { sample } from '../lumen/measure.mjs';

// Read the front face at the centre of each cell. Two navy samples must
// surround the glyph. A failed spawn leaves a gap, unlike a real zero.
const glyphs = ['75557', '26227', '71747', '71717', '55711', '74717', '74757', '71111', '75757', '75717'];
function tile(pixel, x, y) {
  const navy = ([r, g, b]) => r < 30 && g < 50 && b < 80 && b > g && g > r;
  if (!navy(pixel(x - 36, y - 24, 2)) || !navy(pixel(x + 36, y + 24, 2))) return null;
  let key = '';
  for (let j = -2; j <= 2; j++) {
    let mask = 0;
    for (let i = -1; i <= 1; i++) {
      const [r, g, b] = pixel(x + i * 15, y + j * 15, 2);
      if (Math.max(r, g, b) > 90) mask |= 4 >> (i + 1);
    }
    key += mask;
  }
  const value = glyphs.indexOf(key);
  if (value < 0) throw Error('Unknown counter ' + key + ' at ' + x + ',' + y);
  return value;
}
function board(pixel) {
  return [96, 247, 398, 549].map((y) => [343, 544, 745, 946, 1146, 1347].map((x) => tile(pixel, x, y)));
}

function lamps(pixel) {
  const points = [570, 1122].map((x) => pixel(x - 25, 369, 3));
  const lamps = points.map(([r, g, b]) =>
    r > 205 && g < 110 && b < 68 ? 'busy' : r < 50 && g > 190 && b > 130 ? 'ready' : null,
  );
  return { lamps, points };
}

export function measure(root = new URL('../../../static/img/content/chimebell/', import.meta.url)) {
  const files = readdirSync(root)
    .filter((f) => f.endsWith('.png'))
    .sort();
  return Object.fromEntries(
    files.map((f) => {
      const data = readFileSync(new URL(f, root));
      const pixel = sample(data, 740);
      const sha256 = createHash('sha256').update(data).digest('hex');
      const result = /^(use|bell)-/.test(f) ? lamps(pixel) : { board: board(pixel) };
      return [f.slice(0, -4), { sha256, ...result }];
    }),
  );
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url)
  console.log(JSON.stringify(measure()));
