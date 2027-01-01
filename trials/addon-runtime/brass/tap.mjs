import { actor, body, client, draw, state } from './bench.mjs';
import { cube, dot } from '../vane/art.mjs';
import { jet, off, stop, writeParticle } from './effects.mjs';

export function tap(bp, rp, stage) {
  rp('textures/particle/brass_dot.png', dot());
  const controller = 'controller.animation.brass.tap';
  const effects = [{ effect: 'stream', locator: 'spout' }];
  draw(rp, { cap: { position: [0, off + ' ? -3 : 2', 0] } }, { [controller]: state(effects, true) });
  body(rp, [
    {
      name: 'base',
      pivot: [0, 0, 0],
      cubes: [cube([-5, 0, -5], [10, 3, 10]), cube([-3, 3, -3], [6, 4, 6])],
      locators: { spout: [0, 10, 0] },
    },
    { name: 'cap', pivot: [0, 7, 0], cubes: [cube([-4, 7, -4], [8, 2, 8])] },
  ]);
  for (const [id, color] of [
    ['manual', [255, 178, 48]],
    ['tagged', [26, 245, 221]],
  ]) {
    actor(bp, id, true);
    client(rp, id, { stream: 'brass:' + id }, { pose: 'animation.brass.pose', tap: controller });
    const p = jet({ id, kill: stop }, color, true);
    const c = p.particle_effect.components;
    c['minecraft:emitter_shape_point'].direction = [0, stage === 'fountain' ? -1 : 1, 0];
    c['minecraft:particle_initial_speed'] = 0.56;
    c['minecraft:particle_appearance_billboard'].size = [0.07, 0.07];
    writeParticle(rp, p);
  }
}
