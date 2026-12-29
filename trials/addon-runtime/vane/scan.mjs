import { inflateSync } from 'node:zlib';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { rows } from './build.mjs';

// Only the 8-bit non-interlaced RGB/RGBA PNG captures in this trial.
export function board(bytes) {
  const w = bytes.readUInt32BE(16), h = bytes.readUInt32BE(20);
  const c = bytes[25] === 2 ? 3 : bytes[25] === 6 ? 4 : 0;
  const flags = w === 1150 && h === 900;
  if ((!flags && (w !== 1168 || h !== 840)) || !c || bytes[24] !== 8 || bytes[28] !== 0) throw Error('Expected a board PNG');
  const chunks = [];
  for (let i = 8; i < bytes.length;) {
    const size = bytes.readUInt32BE(i);
    if (bytes.toString('ascii', i + 4, i + 8) === 'IDAT') chunks.push(bytes.subarray(i + 8, i + 8 + size));
    i += 12 + size;
  }
  const raw = inflateSync(Buffer.concat(chunks)), stride = w * c;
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
      pixels[i] = raw[row + x + 1] + [0, a, b, (a + b) >> 1, paeth][f];
    }
  }
  const probes = flags ? Array(4).fill(rows[4]) : rows;
  return probes.map(({ color }, row) => {
    const channels = [16, 8, 0].map(n => color >> n & 255);
    const height = flags ? [81, 398, 503, 819][row] : 56 + row * 119.5;
    const xs = [];
    for (let x = 160; x < 1008; x++) {
      let matches = 0;
      for (let y = Math.round(height) - 30; y <= height + 30; y++) {
        const i = y * stride + x * c;
        if (channels.every((v, n) => Math.abs(v - pixels[i + n]) <= 5)) matches++;
      }
      if (matches >= 3) xs.push(x);
    }
    const runs = [];
    for (const x of xs) {
      if (x - runs.at(-1)?.[1] <= (flags ? 18 : 1)) runs.at(-1)[1] = x;
      else runs.push([x, x]);
    }
    return runs.filter(([a, b]) => b - a >= 8).map(([a, b]) => Math.round((a + b) / 2));
  });
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  for (const path of process.argv.slice(2)) console.log(path, JSON.stringify(board(readFileSync(path))));
}
