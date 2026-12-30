export const setup = [
  'tp @s 0.5 82 0.5 0 0',
  'fill -13 81 -13 13 107 13 black_concrete hollow',
  'hud @s hide all',
  'camera @s set minecraft:free pos 0.5 94 9.5 rot 0 180',
];

export function effect(id, parts, style = {}) {
  const size = style.size ?? [0.105, 0.105];
  return {
    format_version: '1.10.0',
    particle_effect: {
      description: {
        identifier: 'skein:' + id,
        basic_render_parameters: {
          material: 'particles_alpha',
          texture: 'textures/particle/skein_' + (style.badge || 'glint'),
        },
      },
      components: {
        'minecraft:emitter_rate_instant': { num_particles: style.count ?? 1 },
        'minecraft:emitter_lifetime_once': { active_time: style.life ?? 300 },
        ...parts,
        'minecraft:particle_appearance_billboard': {
          size,
          facing_camera_mode: 'emitter_transform_xy',
          uv: { texture_width: 16, texture_height: 16, uv: [0, 0], uv_size: [16, 16] },
        },
        ...(style.color && { 'minecraft:particle_appearance_tinting': { color: style.color } }),
      },
    },
  };
}

const slot = '(v.particle_lifetime - 182.5) * 0.34';
const color = [
  'v.particle_lifetime < 182 ? 1 : 0.18',
  '0.3 + (v.particle_lifetime - 180) * 0.12',
  'v.particle_lifetime > 183 ? 1 : 0.18',
  1,
];
export function probe(col, row) {
  const key = 'abcd'[col] + row;
  const spread = 'v.i = v.i + 1; return (v.i - 2.5) * 0.34;';
  const counter = 'v.k = v.k + 1; return 180 + v.k;';
  const motion = (x) => ({ relative_position: [x, 0, 0] });
  const sources = [slot, 'v.sim', 'v.draw', '(v.i - 2.5) * 0.34'];
  const c = {
    'minecraft:emitter_initialization': {
      creation_expression: 'v.i = -1; v.k = -1; v.sim = 1.2; v.draw = -1.2;',
    },
    'minecraft:emitter_local_space': { position: true },
    'minecraft:emitter_shape_point': {
      offset: [row === 3 || row === 5 ? 'v.i = v.i + 1; return 0;' : spread, 0, 0],
    },
    'minecraft:particle_lifetime_expression': { max_lifetime: counter },
    'minecraft:particle_initialization': {
      per_update_expression: 'v.sim = ' + slot + ';',
      per_render_expression: 'v.draw = ' + slot + ';',
    },
  };
  if (row === 1) {
    if (col === 1) c['minecraft:particle_motion_parametric'] = motion(0);
    if (col === 2) c['minecraft:particle_motion_parametric'] = motion(0.42);
    if (col === 3) c['minecraft:particle_motion_parametric'] = motion('-' + slot);
  } else c['minecraft:particle_motion_parametric'] = motion(sources[col]);
  if (row === 4 || row === 5) {
    const first = c['minecraft:particle_initialization'];
    delete c['minecraft:particle_initialization'];
    c['minecraft:particle_initialization'] = first;
  }
  if (row === 6) delete c['minecraft:emitter_local_space'];
  if (row === 7) c['minecraft:emitter_local_space'] = { position: false };
  return effect(key, c, { count: 6, color });
}

export function board(bp, rp, badge) {
  const lines = [...setup];
  const put = (id, data) => rp('particles/' + id + '.particle.json', data);
  const spawn = (id, x, y) =>
    lines.push('particle skein:' + id + ' ' + (x + 0.5).toFixed(3) + ' ' + (y + 94).toFixed(3) + ' 0.5');
  for (const ch of 'abcd1234567') {
    const id = 'label_' + ch;
    rp('textures/particle/skein_' + id + '.png', badge(ch.toUpperCase()));
    put(
      id,
      effect(
        id,
        {
          'minecraft:emitter_shape_point': { offset: [0, 0, 0] },
          'minecraft:particle_lifetime_expression': { max_lifetime: 300 },
        },
        { size: [0.36, 0.36], badge: id },
      ),
    );
  }
  for (let col = 0; col < 4; col++) {
    const x = (col - 1.5) * 3.45;
    spawn('label_' + 'abcd'[col], x, 3.95);
    for (let row = 1; row <= 7; row++) {
      const id = 'abcd'[col] + row;
      put(id, probe(col, row));
      spawn(id, x, (4 - row) * 1.05);
    }
  }
  for (let row = 1; row <= 7; row++) for (const x of [-7.4, 7.4]) spawn('label_' + row, x, (4 - row) * 1.05);
  bp('functions/skein/board.mcfunction', lines.join('\n') + '\n');
}
