import { crc32, deflateSync } from 'node:zlib';

// Each cube uses one of sixteen swatches from the same atlas as the bell icon.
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

const bell = [
  '................', '......0000......', '.....053350.....', '.....03..30.....',
  '.....066660.....', '....09888760....', '...0988888760...', '...0987788760...',
  '...0988788760...', '..098888887760..', '..067777777660..', '.05555555553330.',
  '.03333333333330.', '..000044440000..', '......0330......', '.......00.......',
];
const swatch = index => ({ uv: [8 + index % 4 * 32, 8 + (index >> 2) * 32], uv_size: [16, 16] });
const cube = (origin, size, color, top = color) => ({ origin, size, uv: {
  north: swatch(color), south: swatch(color), east: swatch(color), west: swatch(color),
  down: swatch(color), up: swatch(top),
} });
const bone = (name, pivot, cubes) => ({ name, pivot, cubes, ...(name === 'body' ? {} : { parent: 'body' }) });
const end = {
  format_version: '1.16.0',
  'minecraft:geometry': [{
    description: { identifier: 'geometry.trailbell.pin', texture_width: 128, texture_height: 128,
      visible_bounds_width: 2, visible_bounds_height: 3, visible_bounds_offset: [0, 0.7, 0] },
    bones: [bone('body', [0, 0, 0], [
      cube([-3, 0, -3], [6, 1.5, 6], 0, 3), cube([-1, 1.5, -1], [2, 17, 2], 2),
      cube([-1.5, 18.5, -1.5], [3, 3, 3], 3, 5), cube([-2.1, 20, -2.1], [4.2, 1, 4.2], 9),
      cube([1, 10, -0.5], [5, 8, 1], 8), cube([6, 11, -0.5], [3, 6, 1], 7),
      cube([9, 12, -0.5], [2, 4, 1], 6), cube([2.5, 12.5, -0.6], [3, 3, 1.2], 5),
    ])],
  }],
};
function walker() {
  const parts = [bone('body', [0, 5, 0], [
    cube([-4, 3, -3], [8, 6, 8], 2, 3), cube([-4.6, 6, -1.5], [9.2, 3, 6], 7, 8),
    cube([-3, 9, 0], [6, 1.5, 4], 9), cube([-1, 3.6, 4.8], [2, 2, 1], 4),
    cube([-4.5, 5, -7], [9, 7, 6], 8, 9), cube([-4, 6, -7.2], [8, 4, 1], 0),
    cube([-1, 5, -8], [2, 1, 1], 4), cube([-5.5, 4, -1], [1, 3, 4], 4), cube([4.5, 4, -1], [1, 3, 4], 4),
  ])];
  const bones = {};
  const amplitude = ' * math.min(32, q.modified_move_speed * 120)';
  for (const side of [-1, 1]) {
    const x = side < 0 ? -3.5 : 1.6;
    parts[0].cubes.push(cube([x, 7.1, -7.4], [1.9, 1.9, 0.5], 5), cube([x, 11, -5], [1.9, 3, 3], 1, 3));
    parts[0].cubes.push(cube([x - 0.3, 13.4, -5.4], [2.5, 1.7, 3.6], 4, 5));
    for (const end of [-1, 1]) {
      const leg = (side < 0 ? 'left' : 'right') + (end < 0 ? '_front' : '_back');
      const dx = side * 3, dz = end * 3;
      parts.push(bone(leg, [dx, 4, dz], [
        cube([dx - 1, 1, dz - 1], [2, 3, 2], 1),
        cube([dx - 1.4, 0, dz - 2], [2.8, 1.7, 3.4], 6, 3),
      ]));
      bones[leg] = { rotation: [(side === end ? '' : '-') + 'math.sin(q.modified_distance_moved * 210)' + amplitude, 0, 0] };
    }
  }
  const model = {
    format_version: '1.16.0',
    'minecraft:geometry': [{
      description: { identifier: 'geometry.trailbell.guide', texture_width: 128, texture_height: 128,
        visible_bounds_width: 2, visible_bounds_height: 2, visible_bounds_offset: [0, 0.5, 0] },
      bones: parts,
    }],
  };
  const motion = {
    format_version: '1.8.0',
    animations: { 'animation.trailbell.walk': { loop: true, bones } },
  };
  return { model, motion };
}

export function visuals(rp, colors) {
  const { model, motion } = walker();
  rp['animations/trailbell.animation.json'] = motion;
  rp['models/entity/trailbell.geo.json'] = model;
  rp['models/entity/trailbell_pin.geo.json'] = end;
  const atlas = {};
  colors.forEach((color, index) => {
    const palette = [0x171835, 0x393752, 0x6b4436, 0xbb7240, 0xffbf58, 0xfff6c4,
      ...(index === 0 ? [0x903626, 0xdc521f, 0xff8625, 0xffcf5a] : [0x12516b, 0x15819b, 0x17c5c8, 0x95fff2])];
    const path = 'textures/trailbell/' + color;
    const icon = 'textures/items/trailbell_' + color;
    atlas['trailbell_' + color] = { textures: icon };
    rp[path + '.png'] = png(128, (x, y) => palette[(x >> 5) + 4 * (y >> 5)] ?? palette[0]);
    rp[icon + '.png'] = png(16, (x, y) => palette[Number(bell[y][x])]);
    for (const kind of ['guide', 'pin']) {
      const key = color + '_' + kind;
      rp['entity/' + key + '.entity.json'] = {
        format_version: '1.26.0',
        'minecraft:client_entity': {
          description: {
            identifier: 'trailbell:' + key, materials: { default: 'entity_alphatest' },
            textures: { default: path }, geometry: { default: 'geometry.trailbell.' + kind },
            render_controllers: ['controller.render.default'],
            ...(kind === 'guide' ? { animations: { step: 'animation.trailbell.walk' }, scripts: { animate: ['step'] } } : {}),
          },
        },
      };
    }
  });
  rp['textures/item_texture.json'] = { resource_pack_name: 'trailbell', texture_name: 'atlas.items', texture_data: atlas };
}
