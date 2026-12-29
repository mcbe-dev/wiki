import { sample } from '../lumen/measure.mjs';
import { readFileSync, readdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export function board(bytes, delay = false) {
  const pixel = sample(bytes);
  function center(y, pass, h = 5) {
    let lo = Infinity, hi = -Infinity;
    for (let j = y - h; j <= y + h; j++) for (let i = 389; i <= 1300; i++) {
      if (pass(...pixel(i, j, 0))) {
        lo = Math.min(lo, i);
        hi = Math.max(hi, i);
      }
    }
    return hi - lo >= 9 ? Math.round((lo + hi) / 2) : null;
  }
  const parent = [], child = [], colors = [];
  for (let i = -3; i <= 3; i++) {
    const y = Math.round(448 + 119.55 * i);
    parent.push(center(y, (r, g, b) => r > 240 && g > 150 && g < 210 && b < 100));
    const green = delay && i < -1, pink = delay && i >= -1 && i < 1;
    const x = center(y, green ? mint : pink ? magenta :
      (r, g, b) => b > 240 && b - r >= 40 && Math.abs(r - g) < 4);
    child.push(x);
    colors.push(x === null ? null : green ? 'ring' : pixel(x, y, 3));
  }
  const rail = center(489, (r, g, b) => r > 80 && Math.abs(r - b) < 60 && Math.abs(r - g) < 40, 6);
  return { rail, parent, child, colors };
}

const mint = (r, g, b) => r < 60 && g > 224 && b > 100 && b < 200;
const magenta = (r, g, b) => r > 230 && g < 60 && b > 150 && b < 235;

function origin(bytes) {
  const pixel = sample(bytes);
  const span = match => {
    const xs = [];
    for (let x = 735; x <= 965; x++) if (match(...pixel(x, 448, 0))) xs.push(x);
    return xs.length > 3 ? [xs[0], xs.at(-1)] : null;
  };
  return { center: pixel(850, 448, 3), ring: span(mint), gem: span(magenta), blue: span((r, g, b) => r + g < 25 && b > 245) };
}

// Look up the horizontal center on the sun's outside rim. Read the center (both
// layers may cover it) and the cloud's left lobe, which is clear of the sun.
function lantern(bytes) {
  const pixel = sample(bytes), xs = [];
  for (let x = 260; x < 1510; x++) {
    const [r, g, b] = pixel(x, 249, 0);
    if (r >= 232 && g >= 98 && g < 206 && b < 128) xs.push(x);
  }
  if (!xs.length) return { sun: null };
  const sun = Math.round((xs[0] + xs.at(-1)) / 2);
  return { sun, center: pixel(sun, 354, 3), cloud: pixel(sun - 137, 409, 3) };
}

const dir = new URL('../../../static/img/rendering/cirrus/', import.meta.url);

export function scan() {
  const files = readdirSync(dir).filter(s => s.endsWith('.png')).sort();
  return Object.fromEntries(files.map(file => {
    const bytes = readFileSync(new URL(file, dir));
    const sky = /^(lantern|sky)-/.test(file);
    return [file.slice(0, -4), sky ? lantern(bytes) : /origin/i.test(file) ? origin(bytes) : board(bytes, /delay/.test(file))];
  }));
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  console.log(JSON.stringify(scan(), null, 2));
}
