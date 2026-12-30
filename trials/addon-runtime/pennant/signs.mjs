import { effect } from './effects.mjs';

export function signs(rp, delayed) {
  const put = (name, data) => rp('particles/' + name + '.particle.json', data);
  const life = 240;
  const fixed = (name, material, vector) => effect(name, material, { mode: 'direction_z', vector, life });
  const axes = { south: [0, 0, 1], north: [0, 0, -1], east: [1, 0, 0], west: [-1, 0, 0] };
  for (const [name, vector] of Object.entries(axes)) {
    put(name, fixed(name, 'particles_alpha', vector));
  }
  put('mirror', fixed('mirror', 'particles_blend', axes.south));
  put('look', effect('look', 'particles_alpha', { mode: 'lookat_xyz', life }));
  put('angle', fixed('angle', 'particles_blend', ['math.sin(40)', 0, 'math.cos(40)']));
  put('random', fixed('random', 'particles_blend', [
    'math.sin(360 * v.particle_random_1)', 0, 'math.cos(360 * v.particle_random_1)',
  ]));
  for (const [name, front, back] of [['pair', 'south', 'north'], ['cross', 'east', 'west']]) {
    const data = fixed(name, 'particles_alpha', axes[front]);
    const parent = data.particle_effect;
    parent.events = { reverse: { particle_effect: { effect: 'pennant:' + back, type: 'emitter' } } };
    parent.components['minecraft:particle_lifetime_events'] = delayed ?
      { timeline: { '0.1': 'reverse' } } : { creation_event: 'reverse' };
    put(name, data);
  }
}
