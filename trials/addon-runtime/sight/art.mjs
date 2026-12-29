import { crc32, deflateSync } from 'node:zlib';

function tile(index) {
  return Object.fromEntries(['north', 'east', 'south', 'west', 'up', 'down'].map(face =>
    [face, { uv: [8 * index, 0], uv_size: [8, 8] }]));
}
const cube = (origin, size, i) => ({ origin, size, uv: tile(i) });
const base = [
  cube([-5, 5, -3], [10, 10, 6], 0),
  cube([-4, 7, -4], [8, 6, 8], 1),
  cube([-3, 8, -4.5], [6, 4, 9], 2),
  cube([-7, 14, -5], [14, 8, 10], 1),
  cube([-6, 15, -6], [12, 6, 12], 0),
  cube([-5, 16, -6.5], [10, 4, 13], 2),
  cube([-4, 22, -3], [8, 1, 6], 3),
  cube([-1, 23, -1], [2, 2, 2], 2),
];
for (const sign of [-1, 1]) {
  base.push(cube([sign < 0 ? -5 : 1, 0, -3], [4, 5, 6], 1));
  base.push(cube([sign < 0 ? -5 : 1, 0, -3.5], [4, 2, 7], 0));
  base.push(cube([sign < 0 ? -7 : 5, 6, -2], [2, 7, 4], 3));
  base.push(cube([sign < 0 ? -7 : 5, 6, -2.5], [2, 2, 5], 2));
}

export const geometry = { format_version: '1.12.0', 'minecraft:geometry': [{
  description: { identifier: 'geometry.sight.sentry', texture_width: 32, texture_height: 8,
    visible_bounds_width: 3, visible_bounds_height: 3, visible_bounds_offset: [0, 1, 0] },
  bones: [{ name: 'body', cubes: base }],
}] };

export const render = { format_version: '1.8.0', render_controllers: {
  'controller.render.sight': { geometry: 'Geometry.default', materials: [{ '*': 'Material.default' }],
    textures: ["q.property('sight:lock') ? Texture.alert : Texture.default"] },
} };

export function client(name) {
  return { format_version: '1.10.0', 'minecraft:client_entity': { description: {
    identifier: 'sight:' + name, materials: { default: 'entity_alphatest' },
    textures: { default: 'textures/entity/sight_idle', alert: 'textures/entity/sight_alert' },
    geometry: { default: 'geometry.sight.sentry' }, render_controllers: ['controller.render.sight'],
  } } };
}

export function skin(locked) {
  const word = n => { const b = Buffer.alloc(4); b.writeUInt32BE(n); return b; };
  const chunk = (name, body) => {
    const data = Buffer.concat([Buffer.from(name), body]);
    return Buffer.concat([word(body.length), data, word(crc32(data))]);
  };
  const image = Buffer.alloc(129 * 8);
  const plates = locked ? [[0x541e34, 0xb84c37], [0x7f311f, 0xff682d], [0xffbe45, 0xffffd1], [0xc0591c, 0xffbe51]]
    : [[0x112039, 0x213857], [0x1a5168, 0x367992], [0x04a5b8, 0x80f4ea], [0x895340, 0xc48c5a]];
  for (let y = 0; y < 8; y++) for (let x = 0; x < 32; x++) {
    const dark = y === 0 || y === 7 || x % 8 === 0 || x % 8 === 7;
    image.writeUInt32BE(plates[x >> 3][dark ? 0 : 1] * 256 + 255, 129 * y + 4 * x + 1);
  }
  return Buffer.concat([Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([word(32), word(8), Buffer.from([8, 6, 0, 0, 0])])),
    chunk('IDAT', deflateSync(image)), chunk('IEND', Buffer.alloc(0))]);
}
