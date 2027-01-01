import { effect, setup } from './board.mjs';

const phase = 'math.floor(math.mod(v.particle_age, 18) / 6)';

export function precision(bp, rp, badge) {
  const lines = [...setup];
  const put = (id, data, x, y) => {
    rp('particles/' + id + '.particle.json', data);
    lines.push('particle skein:' + id + ' ' + (x + 0.5).toFixed(3) + ' ' + (y + 94).toFixed(3) + ' 0.5');
  };
  for (let j = 0; j < 3; j++) {
    const id = 'phase_' + 'abc'[j];
    rp('textures/particle/skein_' + id + '.png', badge('ABC'[j]));
    const value = '(' + phase + ' == ' + j + ') ? 1 : 0.18';
    put(
      id,
      effect(
        id,
        {
          'minecraft:emitter_shape_point': { offset: [0, 0, 0] },
          'minecraft:particle_lifetime_expression': { max_lifetime: 64 },
        },
        { size: [0.4, 0.4], badge: id, color: [value, value, value, 1] },
      ),
      (j - 1) * 1.2,
      3.83,
    );
  }
  for (let i = 64; i < 256; i++) {
    const id = 'sec_' + i;
    const term =
      'v.phase = ' +
      phase +
      '; v.raw = v.particle_lifetime; v.result = v.phase == 0 ? v.raw : (v.phase == 1 ? math.floor(v.raw) : math.floor(v.raw + 0.5));';
    const color = [
      'v.result < ' + i + ' ? 1 : 0.16',
      'v.result == ' + i + ' ? 0.85 : 0.22',
      'v.result > ' + i + ' ? 1 : 0.22',
      1,
    ];
    put(
      id,
      effect(
        id,
        {
          'minecraft:emitter_initialization': { creation_expression: 'v.i = -1;' },
          'minecraft:emitter_shape_point': { offset: [0, 0, 0] },
          'minecraft:particle_lifetime_expression': {
            max_lifetime: 'v.i = v.i + 1; return ' + i + ' + v.i;',
          },
          'minecraft:particle_initialization': { per_render_expression: term },
        },
        { size: [0.18, 0.18], color },
      ),
      ((i % 16) - 7.5) * 0.78,
      (5.5 - Math.floor((i - 64) / 16)) * 0.6 - 0.36,
    );
  }
  bp('functions/skein/precision.mcfunction', lines.join('\n') + '\n');
}
