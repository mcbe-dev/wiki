import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { sample } from '../lumen/measure.mjs';

const center = (pixel, x, y) =>
  pixel(x, y, 3)
    .map((n) => n.toString(16).padStart(2, '0'))
    .join('');
function lamp(pixel) {
  // Side-view posts sometimes cover the exact centre. Read both views at
  // a point safely inside the white core, 21 pixels away from the post.
  return { upper: center(pixel, 867, 275), lower: center(pixel, 867, 448), crown: center(pixel, 846, 104) };
}
function read(pixel, name) {
  if (name.startsWith('beacon-')) return lamp(pixel);
  const rows = Array.from({ length: 8 }, (_, j) =>
    Array.from({ length: 12 }, (_, i) =>
      center(pixel, Math.round(150.7 + i * 126.43), Math.round(50.5 + j * 81.5)),
    ).join(' '),
  );
  if (/^(matched|deferred)-/.test(name)) return { rows, badge: center(pixel, 67, 704) };
  return { rows };
}
export function measure(root = new URL('../../../static/img/rendering/gleam/', import.meta.url)) {
  return Object.fromEntries(
    readdirSync(root)
      .filter((f) => f.endsWith('.png'))
      .sort()
      .map((f) => {
        const bytes = readFileSync(new URL(f, root));
        const sha256 = createHash('sha256').update(bytes).digest('hex');
        return [f.slice(0, -4), { sha256, ...read(sample(bytes, 740), f) }];
      }),
  );
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url)
  console.log(JSON.stringify(measure()));
