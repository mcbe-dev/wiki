import { png } from '../lumen/art.mjs';
import { cube } from '../vane/art.mjs';
import { client, geometryFor, particle, put } from './art.mjs';
import { echo, target } from './cast.mjs';
import { dual, safe } from './dual.mjs';
import { rgba } from './rows.mjs';

const lamp = { id: 'prism', input: [26, 231, 155, 255], rgb: [26, 231, 155] };
function brass() {
  return png(8, (x, y) => {
    const edge = Math.min(x, 7 - x, y, 7 - y);
    return edge === 0 ? [79, 42, 30, 255] : edge === 1 ? [255, 201, 108, 255] : [183, 113, 62, 255];
  });
}
function lens(star) {
  return png(16, (x, y) => {
    const dx = Math.abs(x - 7.5),
      dy = Math.abs(y - 7.5);
    const d = dx + dy;
    if (star) {
      if (d > 8 || (Math.min(dx, dy) > 1.5 && d > 4)) return [255, 255, 255, 0];
      return [255, 255, 255, 255];
    }
    if (d > 9 || Math.max(dx, dy) > 6) return [255, 255, 255, 0];
    const v = d <= 5 ? 255 : d <= 8 ? 217 : 167;
    return [v, v, v, 255];
  });
}

export function beacon(bp, rp) {
  bp('entities/prism.json', dual(lamp, true));
  bp('entities/dummy.json', target(true));
  for (const id of ['prism', 'prism_rose']) {
    bp('entities/echo_' + id + '.json', echo(id));
    client(rp, 'echo_' + id, 'small');
  }
  rp('textures/entity/gleam_brass.png', brass());
  rp('textures/particle/gleam_lens.png', lens(false));
  rp('textures/particle/gleam_star.png', lens(true));
  const textures = { default: 'textures/entity/gleam_brass' };
  // Leave the lens centres clear even when the goal turns the actor sideways.
  const band = (y, r, h) => [
    cube([-r, y, 3 - r], [2 * r, h, 2 * r - 6]),
    cube([3 - r, y, -r], [2 * r - 6, h, 3]),
    cube([3 - r, y, r - 3], [2 * r - 6, h, 3]),
  ];
  const foot = [...band(0, 11, 3), ...band(3, 8, 2)];
  const bars = [...band(5, 9, 2), ...band(24.5, 8, 2.5), ...band(44, 9, 2), ...band(46, 6, 2)];
  geometryFor(rp, 'prism', [
    {
      name: 'body',
      pivot: [0, 0, 0],
      cubes: [...foot, ...bars],
      locators: { lower: [0, 16, 0], upper: [0, 35, 0], crown: [0, 54, 0] },
    },
  ]);
  geometryFor(rp, 'dummy', [
    {
      name: 'body',
      pivot: [0, 0, 0],
      cubes: [cube([-5, 0, -5], [10, 2, 10]), cube([-2, 2, -2], [4, 6, 4]), cube([-4, 8, -4], [8, 3, 8])],
    },
  ]);
  client(rp, 'dummy', 'dummy', { textures });
  const effects = {};
  const list = [];
  for (const [id, colors, size] of [
    ['upper', rgba.map((q) => 'q.is_alive ? ' + q + ' : 0'), 0.49],
    ['lower', [...safe, 1], 0.49],
    ['crown', [1, 0.84, 0.29, 'q.is_casting'], 0.33],
  ]) {
    const spec = particle(
      { id, color: colors, material: 'particles_blend', texture: id === 'crown' ? 'star' : 'lens' },
      size,
    );
    spec.particle_effect.components['minecraft:particle_appearance_billboard'].facing_camera_mode =
      'lookat_xyz';
    put(rp, spec);
    effects[id] = 'gleam:' + id;
    list.push({ effect: id, locator: id });
  }
  const name = 'controller.animation.gleam.prism';
  rp('animation_controllers/prism.json', {
    format_version: '1.10.0',
    animation_controllers: {
      [name]: {
        initial_state: 'idle',
        states: { idle: { transitions: [{ active: '1.0' }] }, active: { particle_effects: list } },
      },
    },
  });
  client(rp, 'prism', 'prism', {
    textures,
    animations: { show: name },
    scripts: { animate: ['show'] },
    particle_effects: effects,
  });
}
