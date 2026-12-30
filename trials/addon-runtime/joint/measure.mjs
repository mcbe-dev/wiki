import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { sample } from '../lumen/measure.mjs';

const hex = (pixel, x, y, r = 1) => Buffer.from(pixel(Math.round(x), Math.round(y), r)).toString('hex');
export function inspect(pixel, name) {
  if (name.startsWith('guide-')) {
    const centers = [448, 790, 1132, 1474].map((x) => hex(pixel, x, 515, 3));
    let textChips = 0;
    for (let y = 0; y < 265; y += 3)
      for (let x = 0; x < 760; x += 3) if (Math.min(...pixel(x, y, 0)) > 180) textChips++;
    return { centers, textChips };
  }
  const scale = 897 / 16.5;
  const rows = [260.5, 478].map((y) =>
    Array.from({ length: 7 }, (_, i) => {
      const x = 846 + (i - 3) * 4 * scale;
      return { center: hex(pixel, x, y, 3), north: hex(pixel, x, y - 34), south: hex(pixel, x, y + 34) };
    }),
  );
  return { rows };
}
export function measure(root = new URL('../../../static/img/rendering/joint/', import.meta.url)) {
  return Object.fromEntries(
    readdirSync(root)
      .filter((k) => k.endsWith('.png'))
      .sort()
      .map((file) => {
        const bytes = readFileSync(new URL(file, root)),
          name = file.slice(0, -4);
        const sha256 = createHash('sha256').update(bytes).digest('hex');
        return [name, { sha256, ...inspect(sample(bytes, 740), name) }];
      }),
  );
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url)
  console.log(JSON.stringify(measure()));
