import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { sample } from '../lumen/measure.mjs';

const root = new URL('../../../static/img/rendering/riser/', import.meta.url);
const load = name => sample(readFileSync(new URL(name + '.png', root)));
export const views = {
  dry: ['omit', 'off', 'on'],
  'dry-paint': ['paint'],
  'dry-edges-angle': ['edges-angle'],
  'dry-side': ['omit-side', 'off-side', 'on-side'],
  'dry-angle': ['off-angle', 'on-angle'],
  'dry-top': ['off-top', 'on-top'],
  'dry-rear': ['off-rear', 'on-rear'],
  'dry-edges': ['edges'],
  'dry-edges-rear': ['edges-rear'],
  'dry-edges-side': ['edges-side'],
  'dry-paint-side': ['paint-side'],
};
export const spotFrames = {
  off: 'edges-side', on: 'spot-on', micro: 'spot-micro', small: 'spot-small',
  large: 'spot-large', lip: 'spot-lip', alpha: 'spot-alpha', blend: 'spot-blend',
  trim: 'spot-trim',
};

export const probes = {
  back: [240, 481], lowerSide: [343, 481], postLeft: [1340, 448], postRight: [1498, 448],
};

// Count only locations where the dry, unscaled capture showed the orange wood.
// Matching the dry frame excludes adjacent water, the sky and the concrete.
function compare(reference, wet) {
  const bounds = [120, 400, 625, 850, 1075, 1300, 1580];
  return bounds.slice(1).map((right, i) => {
    let wood = 0, blue = 0;
    for (let x = bounds[i]; x < right; x += 3) {
      for (let y = 340; y < 560; y += 3) {
        const [r, , b] = reference(x, y, 1);
        if (r - b < 50) continue;
        wood++;
        const [red, green, azure] = wet(x, y, 1);
        if (azure - red >= 8 && green > red && azure < 160) blue++;
      }
    }
    return [blue, wood];
  });
}

const directionOffsets = [[0, -1], [0, 1], [-1, 0], [1, 0]];
function readChannels(patch) {
  const reads = [];
  for (let i = 0; i < 20; i++) {
    const x = 8 - 4 * (i % 5), z = -6 + 4 * Math.floor(i / 5);
    reads.push(directionOffsets.map(([dx, dz]) => {
      const [red, green, blue] = patch(Math.round(850 - 52.4 * (x + dx)), Math.round(450 - 52.4 * (z + dz)));
      return +(blue - red > 18 && green > red && blue > green);
    }).join(''));
  }
  return reads;
}

function handChannels(patch) {
  // Four crosses centered at X = 15,11,7,3 and Z = 5. The camera looks straight down.
  return [6, 2, -2, -6].map(x => directionOffsets.map(([dx, dz]) => {
    const [red, green, blue] = patch(Math.round(850 - 88 * (x + dx)), 450 - 88 * dz);
    return +(blue - red > 18 && green > red && blue > green);
  }).join(''));
}

export function measure() {
  const panels = {}, points = {};
  for (const [dry, names] of Object.entries(views)) {
    const ref = load(dry);
    for (const name of names) panels[name] = compare(ref, load(name));
  }
  for (const name of ['dry', 'omit', 'off', 'on']) {
    const rgb = load(name);
    points[name] = Object.fromEntries(Object.entries(probes).map(([id, xy]) => [id, rgb(...xy)]));
  }
  // The same projected position on an unmodified tread is the reference
  // for all material, model and collision changes, including inflation.
  const reference = load('dry-side');
  const aligned = Object.fromEntries(Object.entries(spotFrames).map(([id, frame]) => [
    id, compare(reference, load(frame))[0],
  ]));
  const channels = Object.fromEntries(['out', 'north', 'south', 'pair', 'still'].map(mode => [
    mode, readChannels(load('flow-' + mode)),
  ]));
  for (const mode of ['duplicate-out', 'duplicate-north']) channels[mode] = readChannels(load(mode));
  for (const mode of ['south', 'pair', 'out', 'across']) {
    for (const phase of ['before', 'drain']) {
      const name = phase + '-' + mode;
      channels[name] = readChannels(load(name));
    }
  }
  channels.hand = Object.fromEntries(['hand-dry', 'hand-wet'].map(name => [name, handChannels(load(name))]));
  return { panels, points, aligned, channels };
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  console.log(JSON.stringify(measure(), null, 2));
}
