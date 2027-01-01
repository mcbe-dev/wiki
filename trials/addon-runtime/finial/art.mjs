import { crc32, deflateSync } from 'node:zlib';

// Resource-pack PNGs are generated locally with the model.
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


const palette = [
  0x192133, 0x37344b, 0x64402c, 0x9f623c,
  0xd48a4c, 0xffbf60, 0xffedbc, 0xfffcf2,
  0xd62547, 0xff3350, 0xff8490, 0xe38c38,
  0x007698, 0x00e5ff, 0x75f8ff, 0x2489a6,
];
const icon = [
  '................', '...00......00...', '...0500000050...', '..045555555540..',
  '..040000000040..', '..006660066600..', '..060166661060..', '..060166661060..',
  '..006669966600..', '...0444994440...', '...0246556420...', '....02655620....',
  '...0055005500...', '..055555555550..', '..022222222220..', '...0000000000...',
];
const face = i => ({ uv: [i % 4 * 16 + 4, (i >> 2) * 16 + 4], uv_size: [8, 8] });
const box = (origin, size, i, top = i) => ({ origin, size, uv: {
  north: face(i), south: face(i), east: face(i), west: face(i), up: face(top), down: face(i),
} });
const cubes = [
  box([-5, 0, -5], [10, 1, 10], 1, 4),
  box([-4, 1, -4], [8, 1.5, 8], 3, 5),
  box([-3, 2.5, -2.8], [6, 6, 6], 3, 4),
  box([-2.5, 3.5, -3.2], [5, 4.6, 1], 6),
  box([-4.5, 7.2, -4], [9, 5.8, 8], 4, 5),
  box([-4.1, 7.7, -4.2], [8.2, 4.6, 1.5], 1),
  // Crimson beak and cyan tail make the facing visible from above.
  box([-1.7, 8.5, -6.1], [3.4, 1.6, 2], 8, 9),
  box([-1.0, 8.8, -7.5], [2, 1.2, 1.4], 8, 9),
  box([-2.0, 5.7, 3.2], [4, 1.2, 3.6], 12, 13),
];
for (const side of [-1, 1]) {
  const x = side * 2;
  cubes.push(
    box([x - 1.25, 2.5, -3.9], [2.5, 1.25, 2.1], 11, 5),
    box([side * 3.45 - 1.0, 4, -1.7], [2, 4.5, 4.4], 2, 4),
    box([side * 3.5 - 0.9, 13, -2.7], [1.8, 1.8, 3.2], 2, 4),
    box([x - 1.8, 8.3, -4.5], [3.6, 3.6, 1], 6),
    box([x - 0.85, 8.8, -4.7], [1.7, 2.6, 1], 0),
    box([x - 0.65, 10.3, -4.8], [0.6, 0.7, 0.4], 7),
  );
}

export function art(rp, ids) {
  rp['models/entity/finial.geo.json'] = {
    format_version: '1.16.0',
    'minecraft:geometry': [{
      description: { identifier: 'geometry.finial.owl', texture_width: 64, texture_height: 64,
        visible_bounds_width: 2, visible_bounds_height: 2, visible_bounds_offset: [0, 0.5, 0] },
      bones: [{ name: 'body', pivot: [0, 0, 0], cubes }],
    }],
  };
  rp['textures/entity/finial.png'] = png(64, (x, y) => palette[(x >> 4) + 4 * (y >> 4)]);
  rp['textures/items/finial.png'] = png(16, (x, y) => palette[parseInt(icon[y][x], 16)]);
  rp['textures/item_texture.json'] = {
    resource_pack_name: 'finial', texture_name: 'atlas.items',
    texture_data: { finial_owl: { textures: 'textures/items/finial' } },
  };
  for (const key of ids) {
    rp['entity/' + key + '.entity.json'] = {
      format_version: '1.26.0',
      'minecraft:client_entity': { description: {
        identifier: 'finial:' + key, materials: { default: 'entity_alphatest' },
        textures: { default: 'textures/entity/finial' },
        geometry: { default: 'geometry.finial.owl' }, render_controllers: ['controller.render.default'],
      } },
    };
  }
}
