import { crc32, deflateSync } from 'node:zlib';

// A 16 pixel margin lets every layer slide inside a 112 × 144 window.
const w = 144, h = 176;
function png(pixels) {
  const word = n => {
    const b = Buffer.alloc(4);
    b.writeUInt32BE(n);
    return b;
  };
  const chunk = (key, bytes) => {
    const pair = Buffer.concat([Buffer.from(key), bytes]);
    return Buffer.concat([word(bytes.length), pair, word(crc32(pair))]);
  };
  const header = Buffer.concat([word(w), word(h), Buffer.from([8, 6, 0, 0, 0])]);
  return Buffer.concat([Buffer.from('89504e470d0a1a0a', 'hex'), chunk('IHDR', header),
    chunk('IDAT', deflateSync(pixels)), chunk('IEND', Buffer.alloc(0))]);
}

function canvas() {
  const pixels = Buffer.alloc((w * 4 + 1) * h);
  const point = (x, y, rgb) => {
    if (x >= 0 && y >= 0 && x < w && y < h) pixels.writeUInt32BE(rgb * 256 + 255, 1 + y * (w * 4 + 1) + x * 4);
  };
  const rect = (x, y, width, height, color) => {
    for (let j = y; j < y + height; j++) for (let i = x; i < x + width; i++) point(i, j, color);
  };
  const disc = (x, y, r, color) => {
    for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (i * i + j * j <= r * r) point(x + i, y + j, color);
  };
  return { point, rect, disc, render: () => png(pixels) };
}
function random(seed) {
  return max => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return Math.floor(seed * max / 4294967296);
  };
}
function pine(surface, x, y, size, color) {
  surface.rect(x, y - size, 2, size, color);
  for (let j = 1; j < size - 2; j++) {
    const radius = Math.floor((j + 1) / 5 + (j % 6) / 2);
    surface.rect(x - radius, y - size + j, radius * 2 + 1, 1, color);
  }
}

export function valleyTextures() {
  const sky = canvas(), far = canvas(), near = canvas(), roll = random(512);
  const tones = [0x1b2347, 0x242c58, 0x303569, 0x41447c, 0x55528b, 0x705e94,
    0x916898, 0xb27699, 0xd38295, 0xf0998a, 0xffb888, 0xffd590];
  for (let y = 0; y < h; y++) sky.rect(0, y, w, 1, tones[Math.min(11, Math.floor(y / 9))]);
  for (let i = 0; i < 68; i++) sky.point(roll(w), roll(69), i % 4 ? 0xc6b7e4 : 0xffefd5);
  for (const [x, y] of [[45, 52], [72, 29], [25, 35], [112, 65]]) {
    sky.rect(x - 1, y, 3, 1, 0xffebd6);
    sky.rect(x, y - 1, 1, 3, 0xffebd6);
  }
  sky.disc(93, 46, 13, 0xffbf8e);
  sky.disc(93, 45, 12, 0xfff0b7);
  for (const [x, y, n] of [[76, 55, 33], [92, 57, 29], [23, 65, 36], [17, 67, 21], [59, 74, 19]]) {
    sky.rect(x, y, n, 1, 0xf19ba2);
  }
  for (let x = 0; x < w; x++) {
    const edge = Math.round(76 + 7 * Math.sin(x * 0.12) + 4 * Math.sin(x * 0.19) + roll(3));
    far.rect(x, edge, 1, 120 - edge, 0x79618b);
    const ridge = Math.round(92 - 10 * Math.cos((x - 32) * 0.082) + 6 * Math.sin(x * 0.056) + roll(4));
    far.rect(x, ridge, 1, 121 - ridge, 0x3b3d6c);
    if (x % 4 === 1) pine(far, x, ridge + 3, roll(6) + 7, 0x3b3d6c);
  }
  far.rect(0, 109, w, h - 109, 0x60649c);
  for (let y = 109; y < h; y += 2) {
    far.rect(roll(w), y, roll(30), 1, 0x8580ad);
    far.rect(79 + roll(17), y, roll(17) + 1, 1, y < 119 ? 0xffbf8e : 0xf69891);
  }
  far.rect(40, 77, 7, 23, 0x292f59);
  far.rect(38, 75, 11, 2, 0x292f59);
  far.rect(40, 69, 7, 6, 0x372e56);
  far.rect(41, 70, 5, 4, 0xffdc8b);
  for (let j = 0; j < 6; j++) far.rect(43 - j, 64 + j, 1 + 2 * j, 1, 0x25264c);
  far.rect(0, 132, w, 46, 0x203054);
  for (let x = 0; x < w; x += 4) {
    pine(far, x, 141, 9 + roll(12) + Math.floor(Math.abs(x - 84) * 0.25), 0x203054);
  }
  for (let x = 0; x < w; x++) {
    const edge = 147 + Math.floor(5 * Math.sin(x * 0.047)) - roll(3);
    near.rect(x, edge, 1, h - edge, 0x0e192f);
  }
  for (const [x, size] of [[5, 72], [21, 87], [37, 42], [115, 47], [131, 81], [140, 52]]) {
    pine(near, x, 154, size, 0x0e192f);
  }
  near.rect(52, 118, 3, 38, 0x101629);
  near.rect(50, 119, 23, 3, 0x101629);
  near.rect(67, 120, 1, 7, 0x101629);
  near.rect(63, 126, 9, 13, 0x131d37);
  near.rect(64, 128, 7, 8, 0xff9b4a);
  near.rect(65, 129, 5, 6, 0xffef94);
  near.rect(67, 131, 1, 3, 0xfffbd9);
  for (let i = 0; i < 15; i++) near.point(36 + roll(71), 106 + roll(39), 0xf6ae56);
  return { sky: sky.render(), far: far.render(), near: near.render() };
}
