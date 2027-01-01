import { sample } from '../lumen/measure.mjs';
import { readFileSync, readdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const gold = (r, g, b) => r > 210 && g > 140 && g < 214 && b < 100;
const teal = (r, g, b) => r < 85 && g > 165 && b > 140;
const pink = (r, g, b) => r > 180 && g < 130 && b > 170;

export function arrow(pixel, x, y, radius = 51) {
  const sums = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  let left = radius, right = -radius, top = radius, bottom = -radius;
  for (let j = -radius; j <= radius; j++) {
    for (let i = -radius; i <= radius; i++) {
      const rgb = pixel(x + i, y + j, 0);
      const n = gold(...rgb) ? 0 : teal(...rgb) ? 1 : pink(...rgb) ? 2 : -1;
      if (n < 0) continue;
      sums[n][0] += i;
      sums[n][1] += j;
      sums[n][2]++;
      left = Math.min(left, i);
      right = Math.max(right, i);
      top = Math.min(top, j);
      bottom = Math.max(bottom, j);
    }
  }
  const width = Math.max(0, right - left + 1);
  const shape = key => ({ direction: key, face: key, width });
  if (sums[0][2] < 5 && sums[1][2] < 5) return shape('.');
  if (Math.min(width, bottom - top + 1) < 32) return shape('~');
  if (sums.some(([,, n]) => n < 5)) return shape('?');
  const [head, tail, notch] = sums.map(([dx, dy, n]) => [dx / n, dy / n]);
  const dx = head[0] - tail[0], dy = head[1] - tail[1];
  if (Math.abs(dx) < 5 && Math.abs(dy) < 5) return shape('?');
  const area = dx * (notch[1] - tail[1]) - dy * (notch[0] - tail[0]);
  const direction = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? '>' : '<') : (dy > 0 ? 'v' : '^');
  return { direction, face: area < 0 ? 'F' : 'M', width };
}

const collect = (rows, key) => rows.map(row => row.map(cell => cell[key]).join(''));

export function grid(bytes, name) {
  const pixel = sample(bytes);
  const cols = name.startsWith('rig-') ? 4 : 7;
  const rows = Array.from({ length: 7 }, (_, i) => Array.from({ length: cols }, (_, j) => {
    const x = Math.round(850 + (j - (cols - 1) / 2) * 189.4);
    const y = Math.round(448 + (i - 3) * 104.6);
    return arrow(pixel, x, y);
  }));
  if (name.endsWith('-xz-minus')) rows.reverse();
  else if (name.endsWith('-minus') || ['rig-reversed', 'rig-roll'].includes(name)) {
    for (const row of rows) row.reverse();
  }
  return { direction: collect(rows, 'direction'), face: collect(rows, 'face') };
}

// On the black-only sign boards, a near edge-on marker may contain only
// antialiased texels. Keep that sliver separate from a genuinely empty slot.
function signCell(pixel, x, y) {
  const cell = arrow(pixel, x, y, 110);
  if (cell.direction !== '.') return cell;
  const columns = new Set();
  let count = 0;
  for (let j = y - 110; j <= y + 110; j++) {
    for (let i = x - 110; i <= x + 110; i++) {
      if (Math.max(...pixel(i, j, 0)) < 30) continue;
      columns.add(i);
      count++;
    }
  }
  if (!count) return cell;
  const key = columns.size < 32 ? '~' : '?';
  return { direction: key, face: key, width: columns.size };
}

export function signs(bytes, name) {
  const pixel = sample(bytes);
  if (name.includes('origin')) {
    const x = name.startsWith('signs-') ? (name.endsWith('side') ? 721 : 979) : 850;
    return arrow(pixel, x, 448, 154);
  }
  const sideways = /-(east|west)$/.test(name);
  const cols = sideways ? 3 : 6;
  const rows = (sideways ? [448] : [269, 628]).map(y => {
    const row = Array.from({ length: cols }, (_, j) => {
      const x = Math.round(850 + (j - (cols - 1) / 2) * 256.3);
      return signCell(pixel, x, y);
    });
    return /-(north|west)$/.test(name) ? row.reverse() : row;
  });
  return { direction: collect(rows, 'direction'), face: collect(rows, 'face'),
    widths: rows.map(row => row.map(cell => cell.width)) };
}

const dir = new URL('../../../static/img/rendering/pennant/', import.meta.url);
export function scan() {
  const files = readdirSync(dir).filter(s => s.endsWith('.png')).sort();
  return Object.fromEntries(files.map(file => {
    const bytes = readFileSync(new URL(file, dir));
    const name = file.slice(0, -4);
    return [name, /^(signs|post|instant)-/.test(name) ? signs(bytes, name) : grid(bytes, name)];
  }));
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  console.log(JSON.stringify(scan(), null, 2));
}
