import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const [, , vanilla, out] = process.argv;
const write = (file, data) => {
  const target = path.join(out, file);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, typeof data === 'string' || Buffer.isBuffer(data) ? data : JSON.stringify(data, null, 2) + '\n');
};

const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc = (buf) => {
  let c = 0xffffffff;
  for (const b of buf) c = crcTable[(c ^ b) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
function png(width, height, pixel) {
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) Buffer.from(pixel(x, y)).copy(raw, y * (width * 4 + 1) + 1 + x * 4);
  const chunk = (type, data) => {
    const body = Buffer.concat([Buffer.from(type), data]);
    const head = Buffer.alloc(4);
    head.writeUInt32BE(data.length);
    const tail = Buffer.alloc(4);
    tail.writeUInt32BE(crc(body));
    return Buffer.concat([head, body, tail]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr.set([8, 6, 0, 0, 0], 8);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}

const FONT = ['7/5/5/5/7', '2/6/2/2/7', '7/1/7/4/7', '7/1/7/1/7', '5/5/7/1/1', '7/4/7/1/7', '7/4/7/5/7', '7/1/1/2/2', '7/5/7/5/7', '7/5/7/1/7'];
const dot = '0/0/0/0/2';
const glyph = (rows) => {
  const bits = rows.split('/').map(Number);
  return png(8, 8, (x, y) => {
    const on = y >= 1 && y <= 5 && x >= 2 && x <= 4 && (bits[y - 1] >> (4 - x)) & 1;
    return on ? [255, 255, 255, 255] : [20, 20, 20, 255];
  });
};
FONT.forEach((g, i) => write(`textures/combat_overlay/d${i}.png`, glyph(g)));
write('textures/combat_overlay/dot.png', glyph(dot));
write('textures/combat_overlay/near.png', png(8, 8, () => [60, 255, 90, 255]));
write('textures/combat_overlay/far.png', png(8, 8, () => [255, 255, 255, 255]));

const uv = Object.fromEntries(['north', 'south', 'east', 'west', 'up', 'down'].map((f) => [f, { uv: [0, 0], uv_size: [8, 8] }]));
const bones = [{ name: 'co_root', pivot: [0, 0, 0] }, { name: 'co_tag', pivot: [0, 0, 0] }];
const pose = { co_root: { rotation: [0, 'v.co_yaw', 0] }, co_tag: { position: [0, '16.0 * v.co_h + 8.0', 0], rotation: ['v.co_bill_x', 'v.co_bill_y', 0] } };
const T = 0.3;
for (const a of [-1, 1])
  for (const b of [-1, 1]) {
    const edges = [
      ['y', [-T / 2, 0, -T / 2], [T, 16, T], [`${8 * a} * v.co_w`, 0, `${8 * b} * v.co_w`], [1, 'v.co_h', 1]],
      ['x', [-8, -T / 2, -T / 2], [16, T, T], [0, b > 0 ? '16.0 * v.co_h' : 0, `${8 * a} * v.co_w`], ['v.co_w', 1, 1]],
      ['z', [-T / 2, -T / 2, -8], [T, T, 16], [`${8 * a} * v.co_w`, b > 0 ? '16.0 * v.co_h' : 0, 0], [1, 1, 'v.co_w']],
    ];
    for (const [axis, origin, size, position, scale] of edges) {
      const name = `co_${axis}${a > 0 ? 1 : 0}${b > 0 ? 1 : 0}`;
      bones.push({ name, parent: 'co_root', pivot: [0, 0, 0], cubes: [{ origin, size, uv }] });
      pose[name] = { position, scale };
    }
  }
const slots = { hp_h: [0, 0], hp_t: [1, 0], hp_o: [2, 0], ds_t: [0, 1], ds_o: [1, 1], ds_p: [2, 1], ds_d: [3, 1], fp_h: [0, 2], fp_t: [1, 2], fp_o: [2, 2] };
for (const [name, [col, row]] of Object.entries(slots))
  bones.push({ name: `co_${name}`, parent: 'co_tag', pivot: [0, 0, 0], cubes: [{ origin: [-8 + col * 4, 10 - row * 5, 0], size: [4, 4, 0], uv: { north: { uv: [1, 0], uv_size: [5, 7] } } }] });

write('models/entity/combat_overlay.geo.json', {
  format_version: '1.16.0',
  'minecraft:geometry': [{ description: { identifier: 'geometry.combat_overlay', texture_width: 8, texture_height: 8, visible_bounds_width: 4, visible_bounds_height: 5, visible_bounds_offset: [0, 1, 0] }, bones }],
});
write('animations/combat_overlay.animation.json', { format_version: '1.8.0', animations: { 'animation.combat_overlay.pose': { loop: true, bones: pose } } });

const digits = FONT.map((_, i) => `Texture.co_d${i}`);
const controllers = {
  'controller.render.combat_overlay.box': {
    arrays: { textures: { 'Array.co_state': ['Texture.co_far', 'Texture.co_near'] } },
    geometry: 'Geometry.combat_overlay',
    materials: [{ '*': 'Material.combat_overlay' }],
    textures: ['Array.co_state[v.co_reach <= 3.0]'],
    part_visibility: [{ '*': false }, { 'co_x*': true }, { 'co_y*': true }, { 'co_z*': true }],
    ignore_lighting: true,
  },
};
const value = {
  hp_h: 'math.mod(math.floor(v.co_hp / 100.0), 10.0)', hp_t: 'math.mod(math.floor(v.co_hp / 10.0), 10.0)', hp_o: 'math.mod(v.co_hp, 10.0)',
  ds_t: 'math.mod(math.floor(v.co_ds / 100.0), 10.0)', ds_o: 'math.mod(math.floor(v.co_ds / 10.0), 10.0)', ds_d: 'math.mod(v.co_ds, 10.0)',
  fp_h: 'math.mod(math.floor(v.co_fps / 100.0), 10.0)', fp_t: 'math.mod(math.floor(v.co_fps / 10.0), 10.0)', fp_o: 'math.mod(v.co_fps, 10.0)',
};
for (const name of Object.keys(slots))
  controllers[`controller.render.combat_overlay.${name}`] = {
    arrays: { textures: { 'Array.co_digits': digits } },
    geometry: 'Geometry.combat_overlay',
    materials: [{ '*': 'Material.combat_overlay' }],
    textures: [name === 'ds_p' ? 'Texture.co_dot' : `Array.co_digits[${value[name]}]`],
    part_visibility: [{ '*': false }, { [`co_${name}`]: true }],
    ignore_lighting: true,
  };
write('render_controllers/combat_overlay.render_controllers.json', { format_version: '1.8.0', render_controllers: controllers });

const sizes = { cow: [0.9, 1.3, 0.45, 0.65], zombie: [0.6, 1.9, 0.49, 0.98], player: [0.6, 1.8] };
for (const [name, [w, h, ...baby]] of Object.entries(sizes)) {
  const file = JSON.parse(fs.readFileSync(path.join(vanilla, `${name}.entity.json`), 'utf8'));
  const d = file['minecraft:client_entity'].description;
  const modelScale = name === 'player' ? 0.9375 : 1;
  d.materials.combat_overlay = 'entity_alphatest';
  d.geometry.combat_overlay = 'geometry.combat_overlay';
  FONT.forEach((_, i) => (d.textures[`co_d${i}`] = `textures/combat_overlay/d${i}`));
  Object.assign(d.textures, { co_dot: 'textures/combat_overlay/dot', co_near: 'textures/combat_overlay/near', co_far: 'textures/combat_overlay/far' });
  if (file.format_version !== '1.8.0') delete d.animation_controllers;
  d.animations = { ...d.animations, co_pose: 'animation.combat_overlay.pose' };
  d.scripts.animate = [...(d.scripts.animate ?? []), 'co_pose'];
  const fixed = (n) => (Number.isInteger(n) ? n.toFixed(1) : String(n));
  const [bw, bh] = name === 'player' ? [fixed(w), 'q.is_sneaking ? 1.49 : 1.8'] : [`q.is_baby ? ${fixed(baby[0])} : ${fixed(w)}`, `q.is_baby ? ${fixed(baby[1])} : ${fixed(h)}`];
  d.scripts.pre_animation = [
    ...(d.scripts.pre_animation ?? []),
    `v.co_bw = ${bw}; v.co_bh = ${bh}; v.co_w = v.co_bw / ${fixed(modelScale)}; v.co_h = v.co_bh / ${fixed(modelScale)};`,
    'v.co_yaw = q.body_y_rotation; v.co_bill_x = -q.camera_rotation(0); v.co_bill_y = q.camera_rotation(1) - q.body_y_rotation + 180.0;',
    't.d = q.distance_from_camera; t.p = q.rotation_to_camera(0); t.y = q.rotation_to_camera(1);',
    `t.x = math.max(math.abs(t.d * math.sin(t.y) * math.cos(t.p)) - v.co_bw * 0.5, 0.0); t.z = math.max(math.abs(t.d * math.cos(t.y) * math.cos(t.p)) - v.co_bw * 0.5, 0.0);`,
    `t.h = -t.d * math.sin(t.p); t.v = math.max(math.max(t.h - v.co_bh, -t.h), 0.0);`,
    'v.co_reach = math.sqrt(t.x * t.x + t.z * t.z + t.v * t.v); v.co_ds = math.floor(v.co_reach * 10.0);',
    'v.co_hp = math.ceil(q.health); v.co_fps = math.round(1.0 / math.max(q.average_frame_time(20), 0.001));',
  ];
  const show = name === 'player' ? 'q.is_on_screen && !v.is_first_person && !q.is_in_ui' : 'q.is_on_screen';
  const list = ['box', ...Object.keys(slots)].map((n) => ({ [`controller.render.combat_overlay.${n}`]: show }));
  d.render_controllers = [...d.render_controllers, ...list];
  write(`entity/${name}.entity.json`, file);
}
write('manifest.json', {
  format_version: 2,
  header: { name: '[mcbe-dev-wiki]combat-overlay-rp_v1.0.0', description: 'v1.0.0 - Hitbox, health, distance and FPS drawn over mobs by a resource pack', uuid: '10c9c833-373b-4c9f-86b3-7cf886a01360', version: [1, 0, 0], min_engine_version: [1, 26, 60] },
  modules: [{ type: 'resources', uuid: '5505c46c-2b34-4ef1-a0fa-79193ec9e190', version: [1, 0, 0] }],
});
