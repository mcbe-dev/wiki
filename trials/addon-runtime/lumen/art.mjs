import { crc32, deflateSync } from 'node:zlib';

// All art is generated at build time. A MER map has RGB and a MERS map has RGBA.
export function png(n, pixel, channels = 4) {
  const word = count => { const b = Buffer.alloc(4); b.writeUInt32BE(count); return b; };
  const chunk = (name, values) => {
    const bytes = Buffer.concat([Buffer.from(name), values]);
    return Buffer.concat([word(values.length), bytes, word(crc32(bytes))]);
  };
  const stride = 1 + n * channels;
  const data = Buffer.alloc(stride * n);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const rgba = pixel(x, y);
    if (rgba.length !== channels) throw Error('Channel count');
    data.set(rgba, y * stride + 1 + channels * x);
  }
  return Buffer.concat([Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([word(n), word(n), Buffer.from([8, channels === 4 ? 6 : 2, 0, 0, 0])])),
    chunk('IDAT', deflateSync(data)), chunk('IEND', Buffer.alloc(0))]);
}

export function crystal(halo = false, tile = false) {
  return png(32, (x, y) => {
    const u = Math.abs(x - 15.5), v = Math.abs(y - 15.5);
    if (Math.max(u, v) < 4) return [240, 164, 76, 255];
    if (u + v < 8) return [255, 240, 165, 255];
    if (u + v === 9 || Math.min(u, v) < 1 && Math.max(u, v) < 13) return [255, 190, 59, 255];
    if (u + v === 12 && Math.min(u, v) > 3) return [66, 205, 206, 255];
    if (tile) return [41, 60, 76, 255];
    const alpha = halo ? Math.max(0, Math.round(215 * (1 - Math.hypot(u, v) / 16) ** 3)) : 0;
    return [255, 105, 18, alpha];
  });
}

const marks = {
  neither: [[39, 177, 100], [17, 25, 21, 19, 17]],
  deferred: [[246, 112, 30], [30, 17, 17, 17, 30]],
  fancy: [[138, 56, 221], [31, 16, 30, 16, 16]],
  both: [[28, 108, 242], [30, 17, 30, 17, 30]],
};
export function badge(name) {
  const [color, rows] = marks[name];
  return png(16, (x, y) => {
    const a = (x - 3) >> 1, b = (y - 3) >> 1;
    if (a >= 0 && a < 5 && rows[b] & (16 >> a)) return [255, 255, 255, 255];
    if (x === 0 || x === 15 || y === 0 || y === 15) return [21, 36, 58, 255];
    return [...color, 255];
  });
}
