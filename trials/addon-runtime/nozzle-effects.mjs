const white = [1, 1, 1, 1], aqua = [0.05, 0.9, 1, 1], gold = [1, 0.58, 0.05, 1];

export function nozzleEffects() {
  const effects = {};
  function create(name, { color = white, size = 0.115, offset = [0, 0, 0], count = 1, cap,
    event, expiry = false, lifetime = 10, speed = 0, dynamic = false } = {}) {
    effects[name] = {
      format_version: '1.10.0',
      particle_effect: {
        description: { identifier: 'aw:' + name,
          basic_render_parameters: { material: 'particles_alpha', texture: 'textures/aw_nozzle' } },
        ...(event ? { events: { send: { particle_effect: event } } } : {}),
        components: {
          ...(event ? (expiry ? { 'minecraft:particle_lifetime_events': { expiration_event: 'send' } }
            : { 'minecraft:emitter_lifetime_events': { creation_event: 'send' } }) : {}),
          'minecraft:emitter_initialization': { creation_expression: 'v.i = 0;' },
          ...(cap === undefined ? { 'minecraft:emitter_rate_instant': { num_particles: count } }
            : { 'minecraft:emitter_rate_manual': { max_particles: cap } }),
          'minecraft:emitter_lifetime_once': { active_time: 10 },
          ...(offset === null ? {} : { 'minecraft:emitter_shape_point': { offset, direction: [0, 1, 0] } }),
          ...(dynamic && speed !== null ? { 'minecraft:particle_initial_speed': speed } : {}),
          ...(dynamic ? { 'minecraft:particle_motion_dynamic': {} } : {}),
          'minecraft:particle_lifetime_expression': { max_lifetime: lifetime },
          'minecraft:particle_appearance_billboard': {
            size: [size, size], facing_camera_mode: 'lookat_xyz',
            uv: { texture_width: 16, texture_height: 16, uv: [0, 0], uv_size: [16, 16] }
          },
          'minecraft:particle_appearance_tinting': { color }
        }
      }
    };
  }
  const spacing = (mid, pitch) => ['v.i = v.i + 1; return (v.i - ' + mid + ') * ' + pitch + ';', 0, 0];
  const pin = { offset: [0, 0.66, 0], size: 0.07 };
  create('noz_pin', pin);
  for (const row of [0, 1]) {
    for (const [col, type] of ['direct', 'emitter', 'emitter_bound', 'particle', 'particle_with_velocity'].entries()) {
      const name = 'noz_' + row + '_' + col;
      create(name, row === 0 ? { color: aqua, cap: 8 } : { color: gold, count: 3, offset: spacing(2, 0.4) });
      if (col) create(name + '_parent', { ...pin, event: { type, effect: 'aw:' + name } });
    }
  }
  for (const [row, type] of ['particle', 'emitter'].entries()) {
    for (const cap of [1, 2, 4, 8]) {
      const key = 'noz_limit_' + row + '_' + cap;
      create(key, { color: aqua, cap, size: 0.11 });
      create(key + '_source', { color: gold, count: 5, offset: spacing(3, 0.4), lifetime: 2.5, expiry: true,
        event: { type, effect: 'aw:' + key } });
    }
  }
  for (const [i, type] of ['particle', 'particle_with_velocity'].entries()) {
    const key = 'noz_move_' + i;
    create(key, { color: aqua, cap: 8, dynamic: true, size: 0.16 });
    create(key + '_source', { color: gold, speed: 1, dynamic: true, lifetime: 1.5, expiry: true,
      event: { type, effect: 'aw:' + key }, size: 0.16 });
  }
  for (const [row, type] of ['particle', 'particle_with_velocity'].entries()) {
    for (const [i, speed] of [0, null, null, [0.5, 0, 0]].entries()) {
      const key = 'noz_flow_' + row + '_' + i;
      create(key, { color: aqua, cap: 8, speed, dynamic: true, size: 0.16,
        offset: i === 2 ? null : [0, 0, 0] });
      create(key + '_source', { color: gold, speed: 1, dynamic: true, lifetime: 1, expiry: true,
        event: { type, effect: 'aw:' + key }, size: 0.16 });
    }
  }
  for (const cap of [999, 1000, 1001, 1500, 1999, 2000, 2001, 2400]) {
    const key = 'noz_many_' + cap;
    create(key, { color: aqua, cap, size: 0.028, lifetime: 10 });
    create(key + '_source', { color: gold, lifetime: 0.25, size: 0.028, expiry: true,
      offset: [
        'v.n = v.i; v.i = v.i + 1; return (29.5 - math.mod(v.n, 60)) * 0.18;',
        '(19.5 - math.floor(v.n / 60)) * 0.16', 0
      ],
      event: { type: 'particle', effect: 'aw:' + key } });
    const c = effects[key + '_source'].particle_effect.components;
    delete c['minecraft:emitter_rate_instant'];
    c['minecraft:emitter_rate_steady'] = { spawn_rate: 400, max_particles: 450 };
    c['minecraft:emitter_lifetime_once'].active_time = 6;
  }
  return effects;
}
