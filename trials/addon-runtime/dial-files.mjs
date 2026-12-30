import { digits } from './clock-files.mjs';

// Both dials are on the same actor. Orange follows a local query, cyan a synced step.
export function dialFiles() {
  const id = 'aw:two_dials';
  const bp = { 'dials.json': { format_version: '1.21.90', 'minecraft:entity': {
    description: { identifier: id, is_summonable: true, is_spawnable: false, properties: {
      'aw:step': { type: 'int', range: [0, 59], default: 0, client_sync: true },
      'aw:hold': { type: 'bool', default: false, client_sync: true },
      'aw:sweep': { type: 'bool', default: false, client_sync: true }
    } },
    components: { 'minecraft:physics': { has_gravity: false, has_collision: false },
      'minecraft:collision_box': { width: 0.1, height: 0.1 }, 'minecraft:persistent': {} }
  } } };
  const rp = {}, bones = [], animated = {}, fixed = [];
  const cube = (x, y, z, w, h, d, band) => ({
    origin: [x - w / 2, y - h / 2, z - d / 2], size: [w, h, d], uv: [0, band * 32]
  });
  const mark = (cx, cy, r, angle, band, major) => ({
    ...cube(cx, cy + r, -2.9, major ? 1.6 : 0.75, major ? 4 : 1.75, 0.5, band),
    pivot: [cx, cy, 0], rotation: [0, 0, angle]
  });
  const segments = [[0, 5, 4, 1], [2.5, 2.5, 1, 4], [2.5, -2.5, 1, 4],
    [0, -5, 4, 1], [-2.5, -2.5, 1, 4], [-2.5, 2.5, 1, 4], [0, 0, 4, 1]];
  const pre = [
    'v.local = v.locked ? v.local : math.floor(math.mod(q.time_stamp, 1200) / 20);',
    "v.locked = q.property('aw:hold');",
    "v.shared = q.property('aw:step');",
    "v.sweep = q.property('aw:sweep') && !v.locked;",
    'v.fraction = v.sweep && (v.shared == v.previous) ? math.min(1, v.fraction + q.delta_time) : 0;',
    'v.previous = v.shared;',
    'v.orange = v.sweep ? math.mod(q.time_stamp, 1200) / 20 : v.local;',
    'v.cyan = v.shared + v.fraction;'
  ];
  for (const [i, value] of ['v.local', 'v.shared'].entries()) {
    const cx = i ? 35 : -35, cy = 6, band = i ? 5 : 4;
    for (let row = -7; row <= 7; row++) {
      const w = 2 * Math.floor(Math.sqrt(30 ** 2 - (row * 4) ** 2));
      fixed.push(cube(cx, cy + row * 4, 0, w, 4, 3, 7));
      if (w > 12) fixed.push(cube(cx, cy + row * 4, -1.8, w - 5, 4, 1.25, 1));
    }
    for (let j = 0; j < 60; j++) {
      const major = j % 5 === 0;
      fixed.push(mark(cx, cy, major ? 23 : 24, j * 6 - 180, j % 15 === 0 ? band : major ? 0 : 7, major));
    }
    fixed.push(cube(cx, cy, -4.7, 5, 5, 1, 0), cube(cx, cy, -5.4, 3, 3, 0.75, 1));
    const hand = 'hand' + i;
    bones.push({ name: hand, pivot: [cx, cy, 0], cubes: [
      cube(cx, cy + 7.5, -3.8, 1.85, 24, 0.9, band),
      cube(cx, cy + 18, -3.85, 3.4, 3.4, 0.9, band),
      cube(cx, cy + 18, -4.37, 1.4, 1.4, 0.3, 6)
    ] });
    animated[hand] = { rotation: [0, 0, i ? '6 * v.cyan' : '6 * v.orange'] };
    fixed.push(cube(cx, -31.5, -3, 27, 15, 1.5, 7), cube(cx, -31.5, -4.1, 25, 13, 1, 1));
    for (let j = 0; j < 2; j++) {
      const digit = 'v.d' + i + '_' + j;
      pre.push(digit + ' = math.mod(math.floor(' + value + ' / ' + (j ? 1 : 10) + '), 10);');
      for (const [s, [dx, dy, w, h]] of segments.entries()) {
        const name = 'segment' + i + '_' + j + '_' + s;
        const x = cx + (j ? 4 : -4) + dx, y = -31.5 + dy;
        bones.push({ name, pivot: [x, y, -5], cubes: [cube(x, y, -5, w, h, 0.5, band)] });
        const hide = digits.flatMap((pattern, d) => pattern[s] === '0' ? [digit + ' == ' + d] : []);
        animated[name] = { scale: '(' + hide.join(' || ') + ') ? 0 : 1' };
      }
    }
  }
  // The body and the hands occupy separate depth planes.
  bones.unshift({ name: 'body', pivot: [0, 0, 0], cubes: fixed });
  rp['models/entity/dials.geo.json'] = { format_version: '1.12.0', 'minecraft:geometry': [{
    description: { identifier: 'geometry.aw_dials', texture_width: 128, texture_height: 256,
      visible_bounds_width: 10, visible_bounds_height: 7, visible_bounds_offset: [0, 0, 0] }, bones
  }] };
  rp['animations/dials.animation.json'] = { format_version: '1.8.0', animations: {
    'animation.aw.dials': { loop: true, animation_length: 1, bones: animated }
  } };
  rp['entity/dials.entity.json'] = { format_version: '1.10.0', 'minecraft:client_entity': {
    description: { identifier: id, materials: { default: 'entity_alphatest' },
      textures: { default: 'textures/aw_twodials' }, geometry: { default: 'geometry.aw_dials' },
      animations: { dials: 'animation.aw.dials' }, scripts: {
        initialize: ['v.locked = 0; v.local = 0; v.previous = -1; v.fraction = 0;'], pre_animation: pre, animate: ['dials']
      }, render_controllers: ['controller.render.default'] }
  } };
  return { bp, rp };
}
