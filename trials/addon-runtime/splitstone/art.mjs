import { crc32, deflateSync } from 'node:zlib';

// Resource-pack PNGs are generated locally for both the tile and its recoverable insert.
function png(size, sample) {
  const word = number => { const bytes = Buffer.alloc(4); bytes.writeUInt32BE(number); return bytes; };
  function chunk(type, data) {
    const body = Buffer.concat([Buffer.from(type), data]);
    return Buffer.concat([word(data.length), body, word(crc32(body))]);
  }
  const pixels = Buffer.alloc(size * (4 * size + 1));
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const color = sample(x, y);
      pixels.writeUInt32BE(color === undefined ? 0 : color * 256 + 255, y * (4 * size + 1) + 1 + x * 4);
    }
  }
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', Buffer.concat([word(size), word(size), Buffer.from([8, 6, 0, 0, 0])])),
    chunk('IDAT', deflateSync(pixels)), chunk('IEND', Buffer.alloc(0))]);
}
const shades = [
  0x130f23, 0x24203a, 0x342e49, 0x4c4761, 0x6a6980,
  0x8f4d27, 0xd88231, 0xffc14d, 0xffef9a,
  0x56328f, 0x9859ec, 0xd298ff, 0xfbdeff,
];

function design(x, y, loose) {
  const u = Math.min(x, 15 - x), v = Math.min(y, 15 - y);
  const d = 14 - u - v;
  const top = y < 8;
  if (d < 4) return shades[d < 1 ? 12 : (x < 8 && top ? 12 : top ? 11 : x < 8 ? 10 : 9)];
  if (d === 4) return shades[top ? 8 : 6];
  if (d === 5) return shades[top ? 6 : 5];
  if (Math.max(u, v) === 7 && d === 6) return shades[8];
  if (loose) return;
  if (u + v < 2) return shades[6];
  if (u + v === 2) return shades[7];
  if (!u || !v) return shades[x === 0 || y === 0 ? 3 : 0];
  if (d === 6 || d === 7) return shades[d === 6 ? 0 : 3];
  return shades[1 + ((x * 5 + y * 13 + x * y) % 3)];
}

export function art(rp) {
  const path = 'textures/blocks/splitstone_inlay';
  const item = 'textures/items/splitstone_jewel';
  rp[path + '.png'] = png(16, (x, y) => design(x, y, false));
  rp[item + '.png'] = png(16, (x, y) => design(x, y, true));
  rp['textures/terrain_texture.json'] = { resource_pack_name: 'splitstone', texture_name: 'atlas.terrain',
    padding: 8, num_mip_levels: 4, texture_data: { splitstone_inlay: { textures: path } } };
  rp['textures/item_texture.json'] = { resource_pack_name: 'splitstone', texture_name: 'atlas.items',
    texture_data: { splitstone_jewel: { textures: item } } };
}
