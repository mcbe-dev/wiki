import { crc32, deflateSync } from 'node:zlib';

// Original 16 × 16 tiles. Palette indices increase from the deepest shadow to the lightest cut.
function tile(at) {
  const bytes = Buffer.alloc(16 * 65);
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    bytes.writeUInt32BE(parseInt(at(x, y).slice(1), 16) * 256 + 255, 65 * y + 1 + x * 4);
  }
  const word = n => {
    const out = Buffer.alloc(4);
    out.writeUInt32BE(n);
    return out;
  };
  const chunk = (key, payload) => {
    const body = Buffer.concat([Buffer.from(key), payload]);
    return Buffer.concat([word(payload.length), body, word(crc32(body))]);
  };
  const header = Buffer.concat([word(16), word(16), Buffer.from([8, 6, 0, 0, 0])]);
  return Buffer.concat([Buffer.from('89504e470d0a1a0a', 'hex'), chunk('IHDR', header),
    chunk('IDAT', deflateSync(bytes)), chunk('IEND', Buffer.alloc(0))]);
}

export function textures({ bark, heart }) {
  const noise = (x, y) => (x * 31 + y * 23 + 17 * x * y + x * x) % 19;
  const stripe = (x, y) => (x + (y > 5 && y < 12 && (x < 6 || x > 10) ? 1 : 0)) % 16;
  const side = (x, y) => {
    const band = [1, 2, 3, 2, 0, 1, 2, 1, 2, 4, 2, 1, 0, 1, 3, 2][stripe(x, y)];
    const fleck = noise(x, Math.floor(y / 3));
    return bark[Math.max(0, Math.min(4, band + (fleck < 3 ? -1 : fleck > 14 ? 1 : 0)))];
  };
  const end = (x, y, rim) => {
    const edge = Math.min(x, y, 15 - x, 15 - y);
    if (rim && edge < 2) return edge === 0 ? bark[1] : side(x + y, x);
    const ring = Math.max(Math.abs(x - 7), Math.abs(y - 8)) + ((x + y) % 7 === 0 ? 1 : 0);
    return heart[[1, 3, 2, 4, 3, 2, 4, 3, 2, 1][ring]];
  };
  const cut = (x, y) => heart[noise(x, y) === 0 ? 4 : [2, 3, 3, 2, 2, 1, 2, 3][stripe(x, y) % 8]];
  function plank(x, y) {
    const joint = (x + 5 * Math.floor(y / 4)) % 16;
    if (y % 4 === 3 || joint === 0) return heart[0];
    if (joint === 1 || y % 4 === 0) return heart[noise(x, y) < 6 ? 3 : 4];
    return heart[noise(x, y) < 5 ? 2 : 3];
  }
  function mosaic(x, y) {
    const u = x % 8, v = y % 8;
    if (u === 0 || v === 0) return bark[0];
    if (u === 1 || v === 1) return heart[4];
    if (u === 7 || v === 7) return heart[1];
    return (x < 8) === (y < 8) ? cut(x, y) : cut(y, x);
  }
  return {
    bark: tile(side), end: tile((x, y) => end(x, y, true)),
    pale: tile(cut), ring: tile((x, y) => end(x, y, false)),
    planks: tile(plank), mosaic: tile(mosaic),
  };
}
