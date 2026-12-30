import { effect, setup } from './board.mjs';

const horizontal = '(math.floor(v.particle_lifetime + 0.5) - 182.5) * 0.34';
const vertical = '(math.floor(v.particle_lifetime + 0.5) - 182.5) * 0.245';
const flip = '(math.mod(v.particle_age, 12) < 6 ? 1 : -1)';
export function chart(col, row) {
  const key = 'abcd'[col] + row;
  const reverse = row === 2 ? '-1' : row === 1 ? '1' : flip;
  const x = '(' + horizontal + ') * ' + reverse;
  const update = 'v.early = ' + x + ';';
  const draw = 'v.late = ' + x + ';';
  const c = {
    'minecraft:emitter_initialization': {
      creation_expression: 'v.seq = -1; v.late = -1.28; v.early = 1.28; v.turn = 0;',
    },
    'minecraft:emitter_local_space': { position: true },
    'minecraft:emitter_shape_point': { offset: [0, 0, 0] },
    'minecraft:particle_lifetime_expression': { max_lifetime: 'v.seq = v.seq + 1; return 180 + v.seq;' },
    'minecraft:particle_initialization': { per_update_expression: update, per_render_expression: draw },
    'minecraft:particle_motion_parametric': {
      relative_position: [
        [x, 'v.early', 'v.late', 'v.turn = ' + horizontal + '; return v.turn * ' + reverse + ';'][col],
        col === 3 ? 'v.turn * 0.245 / 0.34' : vertical,
        0,
      ],
    },
  };
  if (row === 4) {
    const init = c['minecraft:particle_initialization'];
    delete c['minecraft:particle_initialization'];
    c['minecraft:particle_initialization'] = init;
  }
  const color = [
    'v.particle_lifetime < 182 ? 1 : 0.18',
    '0.3 + (v.particle_lifetime - 180) * 0.12',
    'v.particle_lifetime > 183 ? 1 : 0.18',
    1,
  ];
  return effect(key, c, { count: 6, color, size: [0.085, 0.085] });
}

export function dial(bp, rp, badge) {
  const lines = [...setup];
  const put = (id, data) => rp('particles/' + id + '.particle.json', data);
  const spawn = (id, x, y) =>
    lines.push('particle skein:' + id + ' ' + (x + 0.5).toFixed(3) + ' ' + (y + 94).toFixed(3) + ' 0.5');
  for (const ch of 'abcd1234') {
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
    for (let row = 1; row <= 4; row++) {
      const id = 'abcd'[col] + row;
      put(id, chart(col, row));
      spawn(id, x, (2.5 - row) * 1.9);
    }
  }
  for (let row = 1; row <= 4; row++) for (const x of [-7.4, 7.4]) spawn('label_' + row, x, (2.5 - row) * 1.9);
  bp('functions/skein/dial.mcfunction', lines.join('\n') + '\n');
}
