import { png } from '../lumen/art.mjs';
import { cube } from '../vane/art.mjs';

const white = [255, 255, 255, 255];
const clear = [0, 0, 0, 0];

function sun(x, y) {
  const dx = x - 32, dy = y - 27, r = Math.hypot(dx, dy);
  if (r < 9) return [255, 244, 171, 255];
  if (r < 12) return [255, 186, 76, 255];
  if (r < 14) return [235, 103, 56, 255];
  const axis = Math.min(Math.abs(dx), Math.abs(dy));
  const diagonal = Math.abs(Math.abs(dx) - Math.abs(dy));
  if (r > 16 && (axis <= 1 && r < 24 || diagonal <= 2 && r < 21)) return [255, 202, 83, 255];
  if (r > 16 && r < 19 && Math.abs(axis - 7) < 1) return [255, 233, 117, 255];
  return clear;
}

function cloud(x, y) {
  const arc = (x, y) => y < 46 && [[15, 41, 6], [23, 37, 8], [33, 34, 11], [44, 38, 7], [50, 42, 5]]
    .some(([cx, cy, r]) => (x - cx) ** 2 + (y - cy) ** 2 < r * r);
  if (arc(x, y)) {
    if (!arc(x, y - 2)) return white;
    if (!arc(x, y + 2)) return [131, 161, 225, 255];
    if (y >= 40 && !arc(x + 6, y - 7)) return [188, 207, 246, 255];
    return [238, 244, 255, 255];
  }
  if (arc(x + 1, y) || arc(x - 1, y) || arc(x, y + 1) || arc(x, y - 1)) return [72, 107, 185, 255];
  for (const [cx, cy] of [[12, 28], [54, 24], [26, 51], [41, 54]]) {
    if (Math.abs(x - cx) + Math.abs(y - cy) <= 1) return white;
  }
  return clear;
}

export function sprite(id, mask) {
  if (id === 'cloud') return png(64, cloud);
  if (id !== 'sun') throw Error('Unknown layer');
  return png(64, (x, y) => mask && (cloud(x, y)[3] || y >= 34) ? clear : sun(x, y));
}

export function lantern(bp, rp, actor, mask) {
  const slot = 'sun';
  actor(bp, rp, 'lantern', [{ name: 'rail', pivot: [0, 0, 0],
    cubes: [cube([-2, 0, -2], [4, 4, 4]), cube([-1, 4, -1], [2, 24, 2]), cube([-3, 28, -3], [6, 6, 6])],
    locators: { tip_sun: [0, 32, 0] },
  }], png(8, (x, y) => x === 0 || x === 7 || y < 2 || y === 7 ?
    [247, 178, 73, 255] : [39, 79, 116, 255]), [{ id: slot }]);
  for (const id of [slot, 'cloud']) {
    const texture = 'textures/particle/cirrus_' + id;
    rp(texture + '.png', sprite(id, mask));
    const effect = {
      description: { identifier: 'cirrus:' + id,
        basic_render_parameters: { material: 'particles_alpha', texture } },
      components: {
        'minecraft:emitter_local_space': { position: true },
        'minecraft:emitter_rate_instant': { num_particles: 1 },
        'minecraft:emitter_lifetime_once': { active_time: 60 },
        'minecraft:emitter_shape_point': { offset: ["-q.property('cirrus:reach')", 0, 0] },
        'minecraft:particle_lifetime_expression': { max_lifetime: 60 },
        'minecraft:particle_appearance_billboard': {
          size: [1.25, 1.25], facing_camera_mode: 'lookat_xyz',
          uv: { texture_width: 64, texture_height: 64, uv: [0, 0], uv_size: [64, 64] },
        },
      },
    };
    if (id === slot) {
      effect.events = { place: { particle_effect: { effect: 'cirrus:cloud', type: 'emitter_bound' } } };
      effect.components['minecraft:particle_lifetime_events'] = { creation_event: 'place' };
    } else {
      effect.curves = { 'variable.day': { type: 'linear', input: 'q.time_of_day', horizontal_range: 1,
        nodes: [0, 0.5, 1, 0.5, 0] } };
      effect.components['minecraft:particle_appearance_tinting'] = { color: [
        '0.28 + 0.72 * v.day', '0.35 + 0.65 * v.day', 1, 1,
      ] };
    }
    rp('particles/' + id + '.particle.json', { format_version: '1.10.0', particle_effect: effect });
  }
}
