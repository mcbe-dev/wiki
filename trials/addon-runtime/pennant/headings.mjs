import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

// Board spacing is two blocks (256.3 px). The eye is seven blocks away.
// Each end of the 32-pixel texture has two transparent columns.
const depth = 7, pixelsPerBlock = 256.3 / 2, halfWidth = 0.53 * 28 / 32;

export function projected(slot, degrees) {
  const x = 2 * slot - 5;
  const radians = degrees * Math.PI / 180;
  const c = Math.cos(radians), s = Math.sin(radians);
  const scale = 2 * halfWidth * pixelsPerBlock / (1 - (halfWidth * s / depth) ** 2);
  // Image-plane right is +X from the south and -X from the north.
  return [scale * (c - x / depth * s), scale * (-c - x / depth * s)];
}

function observed(frames, tag, row, slot) {
  return ['south', 'north'].map(side => {
    const frame = frames[tag + '-' + side];
    const face = frame.face[row][slot], width = frame.widths[row][slot];
    if (!'FM~'.includes(face) || !width) throw Error('No readable sign');
    return { face, width };
  });
}

function discrepancy(slot, degrees, pair) {
  const prediction = projected(slot, degrees);
  return Math.max(...pair.map(({ face, width }, i) => {
    const px = prediction[i];
    // A sliver has no reliable winding. Constrain only its width.
    return Math.abs((face === '~' ? Math.abs(px) : face === 'F' ? px : -px) - width);
  }));
}

function fit(slot, pair) {
  let best = Infinity, angle;
  for (let step = 0; step < 3600; step++) {
    const error = discrepancy(slot, step / 10, pair);
    if (error < best) {
      best = error;
      angle = step / 10;
    }
  }
  return [angle, Number(best.toFixed(3))];
}

export function compare(frames) {
  const result = {};
  for (const tag of ['signs', 'post', 'instant']) {
    result[tag] = Array.from({ length: 6 }, (_, slot) => fit(slot, observed(frames, tag, 1, slot)));
  }
  const fixed = (slot, angle) => Number(discrepancy(slot, angle, observed(frames, 'post', 0, slot)).toFixed(3));
  return {
    random: result,
    mirror0: fixed(2, 0),
    angle40: fixed(4, 40),
    look: fit(5, observed(frames, 'post', 0, 5)),
    pair: fit(3, observed(frames, 'post', 0, 3)),
  };
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const path = new URL('../results/pennant.json', import.meta.url);
  const { frames } = JSON.parse(readFileSync(path));
  console.log(JSON.stringify(compare(frames), null, 2));
}
