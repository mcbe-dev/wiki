// Original pixel art and solid colors for the comparison board. No game files are read.
import { crc32, deflateSync } from 'node:zlib';

function png(rows, colors) {
  const height = rows.length, width = rows[0].length;
  const pixels = Buffer.alloc(height * (width * 4 + 1));
  rows.forEach((row, y) => {
    if (row.length !== width) throw Error('Uneven sprite row');
    [...row].forEach((key, x) => {
      if (key === '.') return;
      if (!colors[key]) throw Error('Unknown pixel');
      pixels.writeUInt32BE(parseInt(colors[key] + 'ff', 16), y * (width * 4 + 1) + 1 + x * 4);
    });
  });
  const word = n => {
    const data = Buffer.alloc(4);
    data.writeUInt32BE(n);
    return data;
  };
  function chunk(key, data) {
    const body = Buffer.concat([Buffer.from(key), data]);
    return Buffer.concat([word(data.length), body, word(crc32(body))]);
  }
  return Buffer.concat([Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([word(width), word(height), Buffer.from([8, 6, 0, 0, 0])])),
    chunk('IDAT', deflateSync(pixels)), chunk('IEND', Buffer.alloc(0))]);
}

export const solid = hex => png(['x'], { x: hex });
export const sun = png([
  '................', '.......00.......', '......0440......', '.....045340.....',
  '....04553230....', '...0455532230...', '..045555322130..', '.04444443322210.',
  '.02333331111110.', '..023322111110..', '...0232211110...', '....02221110....',
  '.....022110.....', '......0210......', '.......00.......', '................',
], ['481934', 'af3451', 'ef6241', 'ff9e39', 'ffe66d', 'fffae0']);

export const question = png([
  '................', '................', '.....111111.....', '....11111111....',
  '...111....111...', '...111....111...', '.........111....', '........111.....',
  '......1111......', '......111.......', '................', '......111.......',
  '......111.......', '................', '................', '................',
], { 1: 'ffd97a' });

export function ore(top) {
  const row = y => Array.from({ length: 16 }, (_, x) => {
    const d = top ? Math.max(Math.abs(x - 7), Math.abs(y - 8)) : y - Math.floor((x + 2) / 4);
    const k = (d + 16) % 8;
    if (k === 0 || k === 1 || k === 7) return k === 0 ? '5' : k === 1 ? '3' : '4';
    return String((x * 5 + 3 * y + (y * x % 5)) % 3);
  }).join('');
  return png(Array.from({ length: 16 }, (_, y) => row(y)),
    ['252744', '364766', '445c73', '2986a1', '46c9bc', 'affcf0']);
}
