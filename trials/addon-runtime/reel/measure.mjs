import { readFileSync, readdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { sample } from '../lumen/measure.mjs';

const images = new URL('../../../static/img/rendering/reel/', import.meta.url);

// Measured wall boundaries in the crop are approximately (210,24) to (1575,876).
function lensAt(patch, x, y, scale) {
  const [r, g, b] = patch(Math.round(x), Math.round(y), 2);
  const hue = g > r + 30 && b > r + 30 ? 'Z'
    : r > g + 30 && g > b + 20 ? 'A' : b > r + 16 && r > g + 20 ? 'I' : '?';
  const corner = scale * 4.5 / 16;
  const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([dx, dy]) =>
    Math.min(...patch(Math.round(x + dx * corner), Math.round(y + dy * corner), 2)));
  const hits = corners.filter(v => v > 100);
  if (hue === '?' || hits.length > 1) throw Error(JSON.stringify({ x, y, r, g, b, corners }));
  return [hue, hits.length ? corners.indexOf(hits[0]) : '-'];
}

export function scan(bytes, signal = false) {
  const patch = sample(bytes);
  const pitch = 85.3;
  const [firstRow, rows, firstCol, cols] = signal ? [5, 1, 3, 10] : [0, 10, 0, 16];
  return Array.from({ length: rows }, (_, r) => {
    const cells = Array.from({ length: cols }, (_, i) =>
      lensAt(patch, 850 + (i + firstCol - 7) * pitch, 450 + (r + firstRow - 4.5) * pitch, pitch));
    return { hues: cells.map(([hue]) => hue).join(''), corners: cells.map(([, frame]) => frame).join('') };
  });
}

export function measure() {
  return Object.fromEntries(readdirSync(images).filter(f => f.endsWith('.png')).sort().map(file =>
    [file.slice(0, -4), scan(readFileSync(new URL(file, images)), file.startsWith('signal-'))]));
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  console.log(JSON.stringify(measure()));
}
