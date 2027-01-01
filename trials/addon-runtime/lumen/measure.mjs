import { inflateSync } from 'node:zlib';
import { readFileSync, readdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

// Narrow decoder for unscaled game captures. Other trials can specify a shorter crop.
export function sample(bytes, expectedHeight = 900) {
  const w = bytes.readUInt32BE(16), h = bytes.readUInt32BE(20);
  const c = bytes[25] === 2 ? 3 : bytes[25] === 6 ? 4 : 0;
  if (bytes.toString('hex', 0, 8) !== '89504e470d0a1a0a' || w !== 1700 || h !== expectedHeight ||
    !c || bytes[24] !== 8 || bytes[28] !== 0) throw Error('Expected a Lumen PNG');
  const chunks = [];
  for (let i = 8; i < bytes.length;) {
    const size = bytes.readUInt32BE(i);
    if (bytes.toString('ascii', i + 4, i + 8) === 'IDAT') chunks.push(bytes.subarray(i + 8, i + 8 + size));
    i += 12 + size;
  }
  const stride = w * c;
  const raw = inflateSync(Buffer.concat(chunks), { maxOutputLength: h * (stride + 1) });
  if (raw.length !== h * (stride + 1)) throw Error('Incomplete capture');
  const pixels = Buffer.alloc(h * stride);
  for (let y = 0; y < h; y++) {
    const row = y * (stride + 1), f = raw[row];
    if (f > 4) throw Error('Unknown PNG filter');
    for (let x = 0; x < stride; x++) {
      const i = y * stride + x, a = x < c ? 0 : pixels[i - c], b = y ? pixels[i - stride] : 0;
      const d = y && x >= c ? pixels[i - stride - c] : 0;
      const da = Math.abs(b - d), db = Math.abs(a - d), dd = Math.abs(a + b - d - d);
      const paeth = da <= db && da <= dd ? a : db <= dd ? b : d;
      const p = f === 0 ? 0 : f === 1 ? a : f === 2 ? b : f === 3 ? (a + b) >> 1 : paeth;
      pixels[i] = raw[row + x + 1] + p;
    }
  }
  return (x, y, radius = 4) => {
    const rgb = [0, 0, 0];
    for (let row = y - radius; row <= y + radius; row++) {
      for (let col = x - radius; col <= x + radius; col++) {
        for (let i = 0; i < 3; i++) rgb[i] += pixels[row * stride + col * c + i];
      }
    }
    return rgb.map(n => Math.round(n / (radius * 2 + 1) ** 2));
  };
}

export const probes = {
  source: [850, 584], outside: [985, 584], wall: [1220, 520], floor: [753, 805],
};

export function analyze(bytes, kind) {
  const patch = sample(bytes);
  const data = kind === 'sparks' ? {} : { badge: patch(132, 465) };
  if (['matrix', 'ramp', 'paths'].includes(kind)) {
    const n = kind === 'matrix' ? 6 : 7;
    data.centers = Array.from({ length: 8 }, (_, r) => Array.from({ length: n }, (_, c) =>
      patch(Math.round(850 + 197.5 * (c - (n - 1) / 2)), Math.round(450 + 89.8 * (r - 3.5)))));
  } else if (kind === 'parade' || kind === 'sparks') {
    const centers = Array.from({ length: 6 }, (_, i) => Math.round(850 + 224.5 * (i - 2.5)));
    data.centers = centers.map(x => patch(x, 450));
    data.diagonal = centers.map(x => patch(x + 46, 496));
  } else if (kind === 'tiles') {
    data.tiles = [patch(662, 496), patch(1038, 496)];
  } else if (kind === 'single') {
    for (const [key, point] of Object.entries(probes)) data[key] = patch(...point);
  } else throw Error('Unknown layout');
  return data;
}

const images = new URL('../../../static/img/rendering/lumen/', import.meta.url);

export function measure() {
  const names = readdirSync(images).filter(name => name.endsWith('.png')).sort();
  return Object.fromEntries(names.map(file => {
    const name = file.slice(0, -4);
    const layout = name === 'sparks' ? 'sparks'
      : /-(open|blocks)$/.test(name) ? 'tiles'
      : name.startsWith('paths-') ? 'paths'
      : name.endsWith('-ramp') ? 'ramp'
      : /-(matrix|day|repeat)/.test(name) ? 'matrix'
      : name.includes('-parade') ? 'parade' : 'single';
    return [name, { layout, ...analyze(readFileSync(new URL(file, images)), layout) }];
  }));
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  if (process.argv.length === 2) console.log(JSON.stringify(measure()));
  for (const arg of process.argv.slice(2)) {
    const [name, kind] = arg.split(':');
    const file = new URL(name + '.png', images);
    console.log(name, JSON.stringify(analyze(readFileSync(file), kind)));
  }
}
