import { effect as badgeEffect } from '../pennant/effects.mjs';
import { badge } from '../pennant/art.mjs';
import { dot } from '../vane/art.mjs';

export const off = "q.property('brass:off')";
export const stop = 'q.is_alive ? ' + off + ' : 1';
export const colors = [
  [255, 185, 45],
  [245, 97, 171],
  [67, 203, 252],
  [128, 255, 148],
  [214, 144, 255],
  [44, 252, 221],
  [255, 122, 80],
];
export const rows = [
  { id: 'raw', kill: "q.any_tag('off')" },
  { id: 'drop', kill: stop },
  { id: 'emitter', end: stop },
  { id: 'both', kill: stop, end: stop },
  { id: 'gate', state: true },
  { id: 'gate_kill', state: true, kill: stop },
  { id: 'pause', run: 'q.is_alive ? !' + off + ' : 0', kill: stop },
];
export function jet({ id, kill, end, run }, color, local = false) {
  const c = {
    ...(run || end
      ? {
          'minecraft:emitter_lifetime_expression': {
            activation_expression: run ?? 1,
            expiration_expression: end ?? 0,
          },
        }
      : { 'minecraft:emitter_lifetime_looping': { active_time: 30 } }),
    'minecraft:emitter_rate_steady': { spawn_rate: 6, max_particles: 36 },
    'minecraft:emitter_shape_point': { offset: [0, 0, 0], direction: [0, 0, 1] },
    ...(local && { 'minecraft:emitter_local_space': { position: true } }),
    'minecraft:particle_initial_speed': 0.92,
    'minecraft:particle_motion_dynamic': { linear_acceleration: [0, 0, 0] },
    'minecraft:particle_lifetime_expression': {
      max_lifetime: 5,
      ...(kill && { expiration_expression: kill }),
    },
    'minecraft:particle_appearance_billboard': {
      size: [0.078, 0.078],
      facing_camera_mode: 'lookat_xyz',
      uv: { texture_width: 16, texture_height: 16, uv: [0, 0], uv_size: [16, 16] },
    },
    'minecraft:particle_appearance_tinting': { color: [...color.map((n) => n / 255), 1] },
  };
  return {
    format_version: '1.10.0',
    particle_effect: {
      description: {
        identifier: 'brass:' + id,
        basic_render_parameters: { material: 'particles_alpha', texture: 'textures/particle/brass_dot' },
      },
      components: c,
    },
  };
}
export function writeParticle(rp, spec) {
  const id = spec.particle_effect.description.identifier.split(':')[1];
  rp('particles/' + id + '.particle.json', spec);
}
export function labels(rp) {
  rp('textures/particle/brass_dot.png', dot());
  for (const t of 'ab1234567') {
    const id = 'label_' + t;
    rp('textures/particle/brass_' + id + '.png', badge(t.toUpperCase()));
    const spec = badgeEffect(id, 'particles_alpha', { mode: 'rotate_xyz', badge: id, life: 600 });
    const d = spec.particle_effect.description;
    d.identifier = 'brass:' + id;
    d.basic_render_parameters.texture = 'textures/particle/brass_' + id;
    writeParticle(rp, spec);
  }
}

// A white child requests a separate, short-lived mark at each birth.
// Compare local and world parents before using the child as a visible counter.
export function observe(spec, stage) {
  const effect = spec.particle_effect;
  effect.events = {
    birth: {
      particle_effect: { type: stage === 'bound' ? 'emitter_bound' : 'particle', effect: 'brass:witness' },
    },
  };
  effect.components['minecraft:particle_lifetime_events'] = { creation_event: 'birth' };
  return spec;
}
export function witness(rp, stage) {
  const p = jet({ id: 'witness' }, [255, 255, 255]);
  const c = p.particle_effect.components;
  delete c['minecraft:emitter_rate_steady'];
  delete c['minecraft:emitter_lifetime_looping'];
  c['minecraft:emitter_lifetime_once'] = { active_time: stage === 'long' ? 120 : 1 };
  if (stage === 'bound') c['minecraft:emitter_rate_instant'] = { num_particles: 1 };
  else c['minecraft:emitter_rate_manual'] = { max_particles: 10 };
  c['minecraft:emitter_shape_point'] = { offset: [0, 0.29, 0], direction: [0, 0, 1] };
  c['minecraft:particle_initial_speed'] = 0.92;
  c['minecraft:particle_lifetime_expression'] = { max_lifetime: 0.7 };
  c['minecraft:particle_appearance_billboard'].size = [0.066, 0.066];
  writeParticle(rp, p);
}
