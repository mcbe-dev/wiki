import { crc32, deflateSync } from 'node:zlib';

export const names = ['zinc', 'amber', 'iris'];
const colors = [[22, 198, 210], [252, 133, 28], [170, 75, 238]];
const corners = [[3, 3], [12, 3], [12, 12], [3, 12]];
const word = n => { const b = Buffer.alloc(4); b.writeUInt32BE(n); return b; };

function chunk(name, data) {
  const bytes = Buffer.concat([Buffer.from(name), data]);
  return Buffer.concat([word(data.length), bytes, word(crc32(bytes))]);
}

// Every face has a solid colored lens. Only the strip has a moving white corner.
export function lens(index, strip = false) {
  const height = strip ? 64 : 16;
  const rgb = colors[index];
  const data = Buffer.alloc(height * 65);
  for (let row = 0; row < height; row++) for (let x = 0; x < 16; x++) {
    const y = row % 16, [cx, cy] = corners[row >> 4];
    const u = Math.abs(x - 7.5), v = Math.abs(y - 7.5);
    let color = [19, 25, 45];
    if (Math.max(u, v) === 7.5) color = [6, 12, 27];
    if (Math.max(u, v) === 6.5) color = [62, 74, 90];
    if (Math.min(u, v) === 0.5 && Math.max(u, v) === 5.5) color = rgb;
    if (u + v <= 5) color = rgb.map(n => Math.round(n * 0.55));
    if (u + v <= 4) color = rgb;
    if (u + v === 3 && y < 7) color = rgb.map(n => Math.round(n * 0.68 + 81));
    if (strip && Math.abs(x - cx) <= 1 && Math.abs(y - cy) <= 1) color = [254, 254, 254];
    data.set([...color, 255], row * 65 + 1 + x * 4);
  }
  return Buffer.concat([Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([word(16), word(height), Buffer.from([8, 6, 0, 0, 0])])),
    chunk('IDAT', deflateSync(data)), chunk('IEND', Buffer.alloc(0))]);
}
