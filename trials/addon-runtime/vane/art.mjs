import { crc32, deflateSync } from 'node:zlib';

function png(w, h, pixel) {
  const word = n => { const bytes = Buffer.alloc(4); bytes.writeUInt32BE(n); return bytes; };
  function chunk(name, data) {
    const raw = Buffer.concat([Buffer.from(name), data]);
    return Buffer.concat([word(data.length), raw, word(crc32(raw))]);
  }
  const stride = 1 + 4 * w, bytes = Buffer.alloc(stride * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const color = pixel(x, y);
    if (color !== null) bytes.writeUInt32BE(color * 256 + 255, stride * y + 4 * x + 1);
  }
  return Buffer.concat([Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([word(w), word(h), Buffer.from([8, 6, 0, 0, 0])])),
    chunk('IDAT', deflateSync(bytes)), chunk('IEND', Buffer.alloc(0))]);
}

export const dot = () => png(16, 16, (x, y) => {
  const d = Math.abs(x - 7.5) + Math.abs(y - 7.5);
  return d <= 7 && d > 1 ? 0xffffff : null;
});
const letters = ['25755', '65656', '34443', '65556', '74647', '74644', '34553'];
export function panel(rows) {
  return png(160, 112, (x, y) => {
    const i = y >> 4, h = y % 16;
    if (x === 0 || x === 159 || y === 0 || y === 111) return 0x6291b3;
    if (h === 15 || x === 18 || x === 141) return 0x365069;
    if ((x >= 6 && x < 12 || x >= 148 && x < 154) && h >= 3 && h < 13) {
      const col = x >= 148 ? x - 148 : x - 6;
      if (+letters[i][(h - 3) >> 1] & (4 >> (col >> 1))) return rows[i].color;
    }
    if ((x - 32) % 16 === 0 && x > 20 && x < 140 && h === 7) return 0x547489;
    return i % 2 === 0 ? 0x142337 : 0x102033;
  });
}

export const marker = () => png(8, 8, (x, y) => y < 2 || x === 0 || x === 7 ? 0xffffff : 0x87a4b7);

export function cube(origin, size, w = 8, h = 8) {
  const uv = Object.fromEntries(['east', 'west', 'up', 'down', 'north', 'south'].map(face =>
    [face, { uv: [0, 0], uv_size: [w, h] }]));
  return { origin, size, uv };
}

export function geometry(id, bones, w = 8, h = 8) {
  return { format_version: '1.12.0', 'minecraft:geometry': [{
    description: {
      identifier: 'geometry.vane.' + id, texture_width: w, texture_height: h,
      visible_bounds_width: 20, visible_bounds_height: 14, visible_bounds_offset: [0, 3.5, 0],
    },
    bones,
  }] };
}
