import { readFileSync, readdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { createHash } from 'node:crypto';
import { sample } from '../lumen/measure.mjs';
import { fit } from './project.mjs';

export const columns = [335, 680, 1026, 1371];
export const benchRows = [123, 231, 339, 447, 554, 662, 770];
export const dialRows = [154, 349, 544, 739];
const palette = ['255,76,45', '255,107,45', '45,137,45', '45,168,45', '45,198,255', '45,229,255'];

// Scan for bright runs across each glyph's middle. The two outer labels are outside the windows.
// Each result is [centre x, index in the six reference tints]. Do not count coincident points.
function readLine(pixel, center, y) {
  const result = [];
  let start;
  for (let x = center - 145; x <= center + 145; x++) {
    if (Math.max(...pixel(x, y, 0)) > 90) {
      start ??= x;
    } else if (start != null) {
      if (x - start > 5) {
        const mid = Math.round((x + start - 1) / 2);
        result.push([mid, palette.indexOf(pixel(mid, y, 0).join())]);
      }
      start = undefined;
    }
  }
  return result;
}

function chart(pixel, dial) {
  const rows = dial ? dialRows : benchRows;
  const data = {};
  rows.forEach((cy, r) =>
    columns.forEach((cx, c) => {
      const lines = dial ? Array.from({ length: 6 }, (_, i) => Math.round(cy + (2.5 - i) * 25.2)) : [cy];
      data['abcd'[c] + (r + 1)] = lines.map((y) => readLine(pixel, cx, y));
    }),
  );
  return data;
}

// Exact interior colour samples on a three-pixel grid. Counts are neither particles nor their full area.
function cage(pixel) {
  const left = [0, 0, 0],
    right = [0, 0, 0];
  let minX = 1700,
    minY = 900,
    maxX = -1,
    maxY = -1;
  for (let y = 0; y < 900; y += 3) {
    for (let x = 0; x < 1700; x += 3) {
      const [r, g, b] = pixel(x, y, 0);
      const index =
        r === 255 && g === 158 && b === 43
          ? 0
          : r === 40 && b === 255
            ? g === 255
              ? 1
              : g === 150
                ? 2
                : -1
            : -1;
      if (index < 0) continue;
      (x < 850 ? left : right)[index]++;
      minX = Math.min(minX, x);
      minY = Math.min(minY, y);
      maxX = Math.max(maxX, x);
      maxY = Math.max(maxY, y);
    }
  }
  return { left, right, bounds: maxX < 0 ? null : [minX, minY, maxX, maxY] };
}

// Labels switch every six seconds. Grid positions and literal comparisons use the
// commanded integer, independent of the value read back by each emitter.
function precision(pixel) {
  const labels = [733, 853, 973].map((x) => pixel(x, 54, 14)[1]);
  const phase = 'ABC'[labels.indexOf(Math.max(...labels))];
  const below = [],
    above = [],
    other = [];
  let equal = 0;
  for (let n = 64; n < 256; n++) {
    const x = 853 + 78 * ((n % 16) - 7.5);
    const y = Math.round(447 - (195 / 1.9) * ((5.5 - Math.floor((n - 64) / 16)) * 0.6 - 0.36));
    const [r, g, b] = pixel(x, y, 2);
    if (r > 230 && g < 80 && b < 80) below.push(n);
    else if (b > 230 && r < 80 && g < 80) above.push(n);
    else if (g > 190 && r < 80 && b < 80) equal++;
    else other.push([n, r, g, b]);
  }
  return { phase, labels, below, above, equal, other };
}

const images = new URL('../../../static/img/rendering/skein/', import.meta.url);
export function measure() {
  return Object.fromEntries(
    readdirSync(images)
      .filter((name) => name.endsWith('.png'))
      .sort()
      .map((file) => {
        const bytes = readFileSync(new URL(file, images));
        const sha256 = createHash('sha256').update(bytes).digest('hex');
        const pixel = sample(bytes);
        const name = file.slice(0, -4);
        const data = name.startsWith('precision-')
          ? precision(pixel)
          : /^(bench|dial)-/.test(name)
            ? { cells: chart(pixel, name.startsWith('dial-')) }
            : cage(pixel);
        if (data.bounds) {
          const views = name.startsWith('field-') ? ['left', 'right'] : [name.split('-')[0]];
          data.fit = Object.fromEntries(views.map((view) => [view, fit(pixel, view)]));
        }
        return [name, { sha256, ...data }];
      }),
  );
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  console.log(JSON.stringify(measure()));
}
