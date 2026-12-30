import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { sample } from '../lumen/measure.mjs';

// Evaluate all candidate cells, without looking up a rotation or a log record.
// RGB means use the 7x7 patch at the centre. The gold particle has a dark cross.
export function color(s) {
  const [r, g, b] = Buffer.from(s, 'hex');
  if (r > g + 20 && r > b + 20) return (g >= 120 && g > b + 28) || (r < 90 && b < 40) ? 'g' : 'r';
  if (b > r + 32 && b > g + 20) return 'b';
  if (g > r + 48 && b > r + 40) return 't';
  return '.';
}
export function inspect(pixel, name) {
  const board = name.startsWith('board-');
  const bounds = name.startsWith('preview-bounds-');
  const xs = board ? [-10, -3, 4, 11] : [0];
  const side = board ? 3 : 2;
  const step = 897 / (board ? 16.5 : 10.32);
  const cx = board ? 846 - step : bounds ? 874 : 846;
  const cy = board ? 372 : bounds ? 456 : 457;
  const grid = xs.map((x) => {
    const values = [];
    for (let j = -side; j <= side; j++)
      for (let i = -side; i <= side; i++) {
        const p = pixel(Math.round(cx + (x + i) * step), Math.round(cy + j * step), 3);
        values.push(Buffer.from(p).toString('hex'));
      }
    return { pixels: values, tiles: values.map(color).join('') };
  });
  return { grid };
}
export function measure(root = new URL('../../../static/img/rendering/plumb/', import.meta.url)) {
  return Object.fromEntries(
    readdirSync(root)
      .filter((k) => k.endsWith('.png'))
      .sort()
      .map((file) => {
        const bytes = readFileSync(new URL(file, root));
        const sha256 = createHash('sha256').update(bytes).digest('hex');
        const name = file.slice(0, -4);
        return [name, { sha256, ...inspect(sample(bytes, 740), name) }];
      }),
  );
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url)
  console.log(JSON.stringify(measure()));
