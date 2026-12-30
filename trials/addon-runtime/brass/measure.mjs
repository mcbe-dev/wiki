import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { sample } from '../lumen/measure.mjs';
import { colors } from './effects.mjs';

const stations = [397, 968];
const yPositions = [106, 192, 278, 363, 449, 535, 620];

function span(pixel, x, y, sx, sy, color, low, high, radius) {
  let start = Infinity,
    end = -Infinity,
    total = 0;
  for (let d = low; d <= high; d++) {
    for (let side = -radius; side <= radius; side++) {
      const [r, g, b] = pixel(x + d * sx + side * sy, y + d * sy + side * sx, 0);
      if (Math.abs(r - color[0]) + Math.abs(g - color[1]) + Math.abs(b - color[2]) >= 33) continue;
      start = Math.min(start, d);
      end = Math.max(end, d);
      total++;
    }
  }
  return total ? [start, end, total] : null;
}
function board(pixel, name) {
  const direction = /^(bench|world)-/.test(name) ? -1 : 1;
  // The supplemental summon used an integer Z coordinate. Its centre shifts
  // half a block, putting the unused flag position under the A label.
  const extra = /-(first|second|third|fresh|returned)$/.test(name);
  const centers = extra ? [438, 968] : stations;
  const flags = centers.map((x) => {
    const left = extra && x === 438 ? null : pixel(x - 46, 42, 2)[0],
      right = pixel(x + 46, 42, 2)[0];
    return [left > 14 ? 'off' : right > 14 ? 'on' : 'gone', left, right];
  });
  const rows = yPositions.map((y, i) =>
    centers.map((x) => span(pixel, x, y, direction, 0, colors[i], -10, 392, 13)),
  );
  const entry = { flags, rows };
  if (/^(witness|world|bound|long)-/.test(name)) {
    const white = [255, 255, 255];
    const offset = name.startsWith('bound-') ? 24 : -24;
    entry.births = yPositions.map((y) =>
      centers.map((x) => span(pixel, x, y + offset, 1, 0, white, -92, 92, 10)),
    );
  }
  if (name === 'witness-origin') {
    let white = 0;
    for (let y = 0; y < 740; y++)
      for (let x = 0; x < 1700; x++) {
        const rgb = pixel(x, y, 0);
        if (Math.min(...rgb) > 240 && Math.max(...rgb) - Math.min(...rgb) < 10) white++;
      }
    return { white };
  }

  return entry;
}
function tap(pixel, name) {
  const down = name.startsWith('tap-down');
  const base = name.startsWith('tap-') ? (down ? 235 : 596) : 595;
  const direction = name.startsWith('tap-') ? 1 : -1;
  const tints = [
    [255, 178, 48],
    [26, 245, 221],
  ];
  const streams = [639, 1053].map((x, i) =>
    span(pixel, x, base, 0, direction, tints[i], -20, direction < 0 ? 535 : down ? 465 : 143, 24),
  );
  return { streams };
}
const images = new URL('../../../static/img/rendering/brass/', import.meta.url);
export function measure() {
  return Object.fromEntries(
    readdirSync(images)
      .filter((n) => n.endsWith('.png'))
      .sort()
      .map((file) => {
        const name = file.slice(0, -4),
          bytes = readFileSync(new URL(file, images));
        const sha256 = createHash('sha256').update(bytes).digest('hex');
        const read = /^(tap|fountain)-/.test(name) ? tap : board;
        return [name, { sha256, ...read(sample(bytes, 740), name) }];
      }),
  );
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url)
  console.log(JSON.stringify(measure()));
