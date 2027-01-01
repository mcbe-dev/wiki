import { inflateSync } from 'node:zlib';

// Fixed samples from the original cropped RGB/RGBA PNGs, in image pixels.
const crops = {
  group: [1320, 486, 194, [275, 660, 1045]],
  idle: [1020, 537, 168, [532]],
  approach: [1640, 554, 155, [790]], // antenna lamp in the side view
  chase: [1760, 605, 237, [627]],
};

export function lights(bytes, crop = 'group') {
  const [width, height, top, centers] = crops[crop];
  const w = bytes.readUInt32BE(16), h = bytes.readUInt32BE(20);
  const c = bytes[25] === 2 ? 3 : bytes[25] === 6 ? 4 : 0;
  if (!c || w !== width || h !== height || bytes[24] !== 8 || bytes[28]) throw Error('Unknown screenshot format');
  const chunks = [];
  for (let i = 8; i < bytes.length;) {
    const n = bytes.readUInt32BE(i);
    if (bytes.toString('ascii', i + 4, i + 8) === 'IDAT') chunks.push(bytes.subarray(i + 8, i + 8 + n));
    i += 12 + n;
  }
  const data = inflateSync(Buffer.concat(chunks));
  const stride = w * c;
  let previous = Buffer.alloc(stride);
  for (let y = 0; y <= top; y++) {
    const row = Buffer.alloc(stride), off = y * (stride + 1), filter = data[off];
    if (filter > 4) throw Error('Unknown filter');
    for (let i = 0; i < stride; i++) {
      const a = row[i - c] ?? 0, b = previous[i], d = previous[i - c] ?? 0;
      const da = Math.abs(b - d), db = Math.abs(a - d), dd = Math.abs(a + b - 2 * d);
      const paeth = da <= db && da <= dd ? a : db <= dd ? b : d;
      row[i] = data[off + i + 1] + [0, a, b, (a + b) >> 1, paeth][filter];
    }
    previous = row;
  }
  return centers.map(x => {
    const [r, g, b] = previous.subarray(x * c, x * c + 3);
    if (g > 180 && r < 140 && b > 180) return false;
    if (g > 180 && r > 200 && r - b > 30) return true;
    throw Error('Unexpected indicator color: ' + [crop, r, g, b]);
  });
}
