import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { sample } from '../lumen/measure.mjs';

const tenth = (value) => Math.round(value * 10) / 10 || 0;

// Three distinct dyes identify the direction and the side of the tail notch.
// Image Y points down. Report angles in degrees counterclockwise from screen right.
function arrow(pixel, x, y, w, h) {
  const groups = [
    [0, 0, 0],
    [0, 0, 0],
    [0, 0, 0],
  ];
  for (let j = y - h; j < y + h; j++)
    for (let i = x - w; i < x + w; i++) {
      const [r, g, b] = pixel(i, j, 0);
      const k =
        r > 210 && g > 140 && g < 214 && b < 100
          ? 0
          : r < 85 && g > 165 && b > 140
            ? 1
            : r > 180 && g < 120 && b > 170
              ? 2
              : -1;
      if (k < 0) continue;
      groups[k][0] += i;
      groups[k][1] -= j;
      groups[k][2]++;
    }
  if (groups.some(([, , n]) => n < 6)) return null;
  const [[a, b], [c, d], [e, f]] = groups.map(([x, y, n]) => [x / n, y / n]);
  const dx = a - c,
    dy = b - d;
  return [tenth((Math.atan2(dy, dx) * 180) / Math.PI), Math.sign(dx * (f - d) - dy * (e - c))];
}

function read(pixel, name) {
  if (/^(arm|ready|early)-/.test(name))
    return { arms: [477, 1217].map((x) => arrow(pixel, x, 370, 300, 320)) };
  const xx = name.startsWith('syntax-') ? [423] : [423, 705, 986, 1268];
  const yy = [106, 192, 278, 363, 449, 535, 620];
  const rows = yy.map((y) => xx.map((x) => arrow(pixel, x, y, 65, 41)));
  return { rows };
}

const images = new URL('../../../static/img/rendering/spool/', import.meta.url);
export function measure() {
  return Object.fromEntries(
    readdirSync(images)
      .filter((n) => n.endsWith('.png'))
      .sort()
      .map((file) => {
        const bytes = readFileSync(new URL(file, images));
        const name = file.slice(0, -4);
        const sha256 = createHash('sha256').update(bytes).digest('hex');
        return [name, { sha256, ...read(sample(bytes, 740), name) }];
      }),
  );
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url)
  console.log(JSON.stringify(measure()));
