// Measure the committed, lossless client crops. Rectangles are [x, y, width, height] in crop pixels.
import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { pathToFileURL } from 'node:url';

// Narrow reader for non-interlaced 8-bit RGBA captures. No resizing or color conversion.
function decode(file) {
  const bytes = readFileSync(file);
  if (bytes.toString('hex', 0, 8) !== '89504e470d0a1a0a' || bytes.toString('hex', 24, 29) !== '0806000000') {
    throw Error('Expected RGBA PNG');
  }
  const width = bytes.readUInt32BE(16), height = bytes.readUInt32BE(20);
  if (width !== height || ![360, 440].includes(width)) throw Error('Unexpected crop size');
  const data = [];
  for (let start = 8; start < bytes.length;) {
    const end = start + 8 + bytes.readUInt32BE(start);
    if (bytes.toString('ascii', start + 4, start + 8) === 'IDAT') data.push(bytes.subarray(start + 8, end));
    start = end + 4;
  }
  const stride = width * 4;
  const src = inflateSync(Buffer.concat(data), { maxOutputLength: height * (stride + 1) });
  if (src.length !== height * (stride + 1)) throw Error('Missing scanlines');
  const rgba = Buffer.alloc(height * stride);
  for (let y = 0, i = 0, offset = 0; y < height; y++) {
    const filter = src[offset++];
    if (filter > 4) throw Error('Unexpected PNG filter');
    for (let x = 0; x < stride; x++, i++) {
      const a = x >= 4 ? rgba[i - 4] : 0;
      const b = y > 0 ? rgba[i - stride] : 0;
      const c = x >= 4 && y > 0 ? rgba[i - stride - 4] : 0;
      const da = Math.abs(b - c), db = Math.abs(a - c), dc = Math.abs(a + b - c - c);
      const paeth = da <= db && da <= dc ? a : db <= dc ? b : c;
      const prediction = filter === 0 ? 0 : filter === 1 ? a : filter === 2 ? b : filter === 3 ? (a + b) >> 1 : paeth;
      rgba[i] = src[offset++] + prediction;
    }
  }
  return (x, y) => rgba.readUIntBE((y * width + x) * 4, 3);
}

export const regions = {
  left: [62, 170, 144, 96], right: [242, 166, 48, 64], top: [130, 60, 96, 48],
};

const rgb = n => [n >> 16, (n >> 8) & 255, n & 255];

export function measure(folder = new URL('../results/screens/facets/', import.meta.url)) {
  const image = k => decode(new URL(k + '.png', folder));
  const reference = image('plus_cube'), night = image('night_plus_cube');
  const boxes = {};
  for (const key of [
    'mode', 'cube', 'smooth', 'flat', 'minus_smooth', 'minus_flat', 'paint',
    'plus_cube', 'plus_smooth', 'plus_flat', 'plus_split', 'plus_up', 'plus_reverse', 'plus_inward',
    'plus_tri3', 'plus_triangles', 'plus_paint', 'night_minus_flat', 'night_plus_cube', 'night_plus_smooth', 'night_plus_flat',
  ]) {
    const sample = image(key);
    const target = key.startsWith('night_') ? night : reference;
    const row = { differentFromCube: 0 };
    for (const [face, [x, y, w, h]] of Object.entries(regions)) {
      const values = [];
      for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) {
        const value = sample(i, j);
        if (value !== target(i, j)) row.differentFromCube++;
        values.push(value);
      }
      if (new Set(values).size === 1) row[face] = rgb(values[0]);
      else {
        const green = values.map(n => (n >> 8) & 255).sort((a, b) => a - b);
        row[face] = { greenP05P95: [0.05, 0.95].map(p => green[Math.floor(p * (green.length - 1))]) };
      }
    }
    boxes[key] = row;
  }
  const tilt = {};
  for (const key of ['tilt_cube', 'tilt_back', 'tilt_mesh', 'tilt_stale']) {
    const sample = image('plus_' + key);
    tilt[key] = rgb(['tilt_cube', 'tilt_back'].includes(key) ? sample(190, 120) : sample(248, 165));
  }
  return { regions, boxes, tilt };
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  console.log(JSON.stringify(measure(), null, 2));
}
