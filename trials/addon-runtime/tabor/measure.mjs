import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { sample } from '../lumen/measure.mjs';

// Image coordinates are relative to the captured region. A, B and C use
// different lighting controls. The first A sequence uses a closer camera.
const hex = (pixel, x, y) => Buffer.from(pixel(Math.round(x), Math.round(y), 3)).toString('hex');
const warmth = (s) => parseInt(s.slice(0, 2), 16) - parseInt(s.slice(-2), 16);
// The arms can rotate in front of the hub. Keep the warmest of nine
// 7×7 chips in a 31×31 square at each possible hub height.
function warmest(pixel, x, y) {
  const offsets = [-12, 0, 12];
  const chips = offsets.flatMap((dx) => offsets.map((dy) => hex(pixel, x + dx, y + dy)));
  return chips.sort((a, b) => warmth(b) - warmth(a))[0];
}
export function level(chips) {
  const contrasts = chips.map(warmth);
  const peak = Math.max(...contrasts);
  return peak >= 8 ? contrasts.indexOf(peak) : null;
}
export function inspect(pixel, name) {
  const cast = name.startsWith('cast-');
  const near = cast && !/^cast-(light|day)-/.test(name);
  const scale = 897 / (near ? 11 : 12);
  const x = (position) => 846 + scale * (position - 0.5);
  const y = (h) => 265.5 + scale * (3.58 - h);
  const positions = cast ? Array.from({ length: 8 }, (_, i) => 0.5 + (i - 3.5) * 2.5) : [-4.5, 1.5];
  const levels = positions.map((v) => [27, 49, 71].map((h) => warmest(pixel, x(v), y(h / 16))));
  const info = { levels, observed: levels.map(level) };
  if (/^(cast|jump|edge)-/.test(name)) {
    info.top = positions.map((v) => hex(pixel, x(v), y(106 / 16)));
    info.state = positions.map((v) => hex(pixel, x(v), y(91 / 16)));
  }
  return info;
}
export function measure(root = new URL('../../../static/img/rendering/tabor/', import.meta.url)) {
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
