import { crc32, deflateSync } from 'node:zlib';

// Hand-designed label colors and record geometry. No game assets are used.
const palettes = {
  ember: ['52243b', 'a33348', 'ff7045', 'ffd86b', 'fff4af'],
  mint: ['202346', '134f62', '219e9b', '71f0c3', 'deffde'],
  iris: ['3a2352', '6938a1', '9e5fff', 'ec9bfc', 'ffdaff'],
};
const word = n => {
  const data = Buffer.alloc(4);
  data.writeUInt32BE(n);
  return data;
};
function chunk(name, data) {
  const body = Buffer.concat([Buffer.from(name), data]);
  return Buffer.concat([word(data.length), body, word(crc32(body))]);
}
export function record(label) {
  const palette = palettes[label];
  if (!palette) throw Error('Unknown label');
  const rows = Buffer.alloc(16 * 65);
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const dx = x - 7.5, dy = y - 7.5;
    const d = Math.hypot(dx, dy);
    if (d > 7.8 || d < 1) continue;
    const shine = Math.abs(dx + 0.65 * dy) < 1.3;
    const tint = d > 6.9 ? 0 : d < 3.3 ? 4 : d < 4.6 ? 1 : (shine ? 4 : d < 5.8 ? 2 : 3);
    rows.writeUInt32BE(parseInt(palette[tint] + 'ff', 16), y * 65 + 1 + x * 4);
  }
  return Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'), chunk('IHDR', Buffer.concat([word(16), word(16), Buffer.from([8, 6, 0, 0, 0])])),
    chunk('IDAT', deflateSync(rows)), chunk('IEND', Buffer.alloc(0)),
  ]);
}
