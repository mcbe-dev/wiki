import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { sample } from '../lumen/measure.mjs';
import { heights } from './chart.mjs';
import { axisLevels } from './axis.mjs';

const centers = [335, 680, 1026, 1371];
const grid = [
  [255, 168, 48],
  [255, 168, 48],
  [249, 102, 170],
  [51, 206, 255],
  [58, 255, 140],
  [204, 158, 255],
];
const axis = [
  [255, 178, 56],
  [255, 114, 145],
  [38, 219, 255],
  [58, 255, 140],
  [206, 155, 255],
  [255, 226, 61],
];

// Compare dye colours only, in a window around each known emitter origin. A trail
// on each side of the centre can mean a switch in progress or two active emitters.
function trail(pixel, center, y, tint, limits) {
  const [radius, top, bottom] = limits;
  let total = 0,
    left = 0,
    right = 0,
    dy = 0;
  for (let j = -top; j <= bottom; j++) {
    for (let i = -radius; i <= radius; i++) {
      const [r, g, b] = pixel(center + i, y + j, 0);
      if (Math.abs(r - tint[0]) + Math.abs(g - tint[1]) + Math.abs(b - tint[2]) >= 35) continue;
      if (i < -12) left++;
      if (i > 12) right++;
      total++;
      dy += j;
    }
  }
  const horizontal = left > 20 ? (right > 20 ? 'V' : 'L') : right > 20 ? 'R' : 'I';
  const mark = total < 15 ? '.' : (dy < 0 ? 'U' : 'D') + horizontal;
  return [mark, total, left, right];
}

function read(pixel, name) {
  if (name === 'bench-world')
    return { lines: [703, 1003].map((x) => trail(pixel, x, 447, grid[5], [86, 4, 96])) };
  if (name.startsWith('lamp-')) {
    const left = pixel(720, 370, 2)[2],
      right = pixel(985, 370, 2)[2];
    return {
      lines: [trail(pixel, 853, 370, grid[4], [245, 270, 120])],
      slider: [left > 85 ? 'L' : right > 85 ? 'R' : '.', left, right],
      postBlue: pixel(853, 550, 2)[2],
    };
  }
  const spin = name.startsWith('axis-'),
    first = name.startsWith('bench-');
  const y0 = first || spin ? 447 : 527;
  const levels = spin ? axisLevels : heights;
  const palette = spin ? axis : grid;
  const rows = levels.map((height, r) =>
    centers.map((x) =>
      trail(pixel, x, Math.round(y0 - 102.63 * height), palette[r], spin ? [82, 56, 56] : [82, 105, 4]),
    ),
  );
  if (spin || first) return { rows };
  const sliders = centers.map((x) => {
    const left = pixel(x - 50, 173, 2)[0],
      right = pixel(x + 50, 173, 2)[0];
    return [left > 15 ? 'L' : right > 15 ? 'R' : '.', left, right];
  });
  return { sliders, rows };
}

const images = new URL('../../../static/img/rendering/braid/', import.meta.url);
export function measure() {
  return Object.fromEntries(
    readdirSync(images)
      .filter((n) => n.endsWith('.png'))
      .sort()
      .map((file) => {
        const name = file.slice(0, -4);
        const bytes = readFileSync(new URL(file, images));
        const sha256 = createHash('sha256').update(bytes).digest('hex');
        if (name === 'scalar-reload')
          return [name, { sha256, width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) }];
        return [name, { sha256, ...read(sample(bytes), name) }];
      }),
  );
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url)
  console.log(JSON.stringify(measure()));
