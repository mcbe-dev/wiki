import { badge } from '../pennant/art.mjs';

export const heights = [3.03, 1.88, 0.73, -0.42, -1.57, -2.72];
export const stations = ['plain', 'open', 'plain', 'open'];

export function labels(rp) {
  for (const id of 'abcd123456') {
    rp('textures/particle/braid_' + id + '.png', badge(id.toUpperCase()));
    rp('particles/label_' + id + '.particle.json', {
      format_version: '1.10.0',
      particle_effect: {
        description: {
          identifier: 'braid:label_' + id,
          basic_render_parameters: { material: 'particles_alpha', texture: 'textures/particle/braid_' + id },
        },
        components: {
          'minecraft:emitter_rate_instant': { num_particles: 1 },
          'minecraft:emitter_lifetime_once': { active_time: 300 },
          'minecraft:emitter_shape_point': { offset: [0, 0, 0] },
          'minecraft:particle_lifetime_expression': { max_lifetime: 300 },
          'minecraft:particle_appearance_billboard': {
            size: [0.33, 0.33],
            facing_camera_mode: 'lookat_xyz',
            uv: { texture_width: 16, texture_height: 16, uv: [0, 0], uv_size: [16, 16] },
          },
        },
      },
    });
  }
}

export function chart(bp, rp, bright = false) {
  const board = [
    'tp @s 0.5 82 0.5 0 0',
    'fill -13 81 -13 13 107 13 black_concrete hollow',
    ...(bright ? ['fill -10 88 -7 -10 100 7 sea_lantern'] : []),
    'hud @s hide all',
    'camera @s set minecraft:free pos -8.5 ' + (bright ? '94.78' : '94') + ' 0.5 rot 0 -90',
  ];
  const emit = (id, y, z) =>
    board.push('particle braid:label_' + id + ' 0.5 ' + (94 + y).toFixed(3) + ' ' + (z + 0.5).toFixed(3));
  labels(rp);
  const states = [[], []];
  for (const [i, id] of stations.entries()) {
    const z = (i - 1.5) * 3.45;
    board.push('summon braid:' + id + ' 0.5 94.0 ' + (z + 0.5).toFixed(3) + ' 0 0');
    emit('abcd'[i], bright ? 4.58 : 3.95, z);
    const select = '@e[type=braid:' + id + ',x=0.5,y=94,z=' + (z + 0.5).toFixed(3) + ',r=0.8]';
    for (let j = 0; j < 2; j++)
      states[j].push('event entity ' + select + ' braid:' + (i < 2 !== !!j ? 'positive' : 'negative'));
  }
  for (let r = 0; r < 6; r++)
    for (const z of [-7.4, 7.4]) emit(r + 1, heights[r] + (bright ? 0.33 : -0.33), z);
  for (const [n, lines] of Object.entries({
    board,
    first: states[0],
    swap: states[1],
    on: ['event entity @e[family=braid] braid:on'],
    off: ['event entity @e[family=braid] braid:off'],
  })) {
    bp('functions/braid/' + n + '.mcfunction', lines.join('\n') + '\n');
  }
}
