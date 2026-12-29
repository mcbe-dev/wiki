// A control pair, two motion probes and an original layered particle ornament.
// All coordinates are in blocks. MoLang angles are in degrees.
export function gateEffects(includeCompact = false) {
  const out = {};
  const aqua = [0.05, 0.9, 1, 1], gold = [1, 0.58, 0.05, 1], ivory = [1, 0.94, 0.82, 1];
  function add(name, count, xyz, size, color, { life = 18, motion, children, local } = {}) {
    const key = 'gate_' + name;
    out[key] = {
      format_version: '1.10.0',
      particle_effect: {
        description: { identifier: 'aw:' + key,
          basic_render_parameters: { material: 'particles_alpha', texture: 'textures/aw_arcgate' } },
        ...(children ? { events: { open: { sequence: children.map(k =>
          ({ particle_effect: { type: 'emitter', effect: 'aw:gate_' + k } })) } } } : {}),
        components: {
          ...(children ? { 'minecraft:emitter_lifetime_events': { creation_event: 'open' } } : {}),
          ...(local ? { 'minecraft:emitter_local_space': { position: true } } : {}),
          'minecraft:emitter_initialization': { creation_expression: 'v.i = -1;' },
          'minecraft:emitter_rate_instant': { num_particles: count },
          'minecraft:emitter_lifetime_once': { active_time: 1 },
          'minecraft:emitter_shape_point': { offset: xyz, direction: [0, 1, 0] },
          'minecraft:particle_lifetime_expression': { max_lifetime: life },
          ...(motion ? { 'minecraft:particle_motion_parametric': { relative_position: motion } } : {}),
          'minecraft:particle_appearance_billboard': {
            size: [size, size], facing_camera_mode: 'lookat_xyz',
            uv: { texture_width: 16, texture_height: 16, uv: [0, 0], uv_size: [16, 16] }
          },
          'minecraft:particle_appearance_tinting': { color }
        }
      }
    };
  }
  function ring(setup, z) {
    return ['v.i = v.i + 1; ' + setup + ' return v.r * math.cos(v.a);', 'v.r * math.sin(v.a)', z];
  }
  // Equal XY in both controls. In the flat case each pair occupies the same point.
  for (const deep of [false, true]) {
    add(deep ? 'deep' : 'flat', 8, [
      'v.i = v.i + 1; return math.mod(v.i, 2) * 3 - 1.5;',
      'math.mod(math.floor(v.i / 2), 2) * 3 - 1.5',
      deep ? 'math.floor(v.i / 4) * 3 - 1.5' : 0
    ], 0.065, aqua, { life: 13 });
  }
  const move = [
    '1.1 * math.cos(45 * v.particle_age)',
    '0.6 * math.sin(45 * v.particle_age)',
    '0.92 * math.sin(45 * v.particle_age)'
  ];
  for (const local of [false, true]) {
    add(local ? 'local' : 'motion', 1, [0, 0, 0], 0.09, gold, { motion: move, local, life: 13 });
  }
  // A single emitter with two complete rings at different depths.
  add('halo', 144, ring('v.a = math.mod(v.i, 72) * 5; v.r = 2;', 'math.floor(v.i / 72) * 1.6 - 0.8'), 0.047, aqua);
  add('back', 144, ring('v.a = v.i * 2.5; v.r = 2.18;', 0.8), 0.043, [0.29, 0.42, 1, 1]);
  add('rim', 288, ring('v.a = math.mod(v.i, 144) * 2.5; v.t = 12 * v.a + 180 * math.floor(v.i / 144); ' +
    'v.r = 2.18 + 0.105 * math.sin(v.t);', '-0.8 + 0.095 * math.cos(v.t)'), 0.037, gold);
  add('ribs', 240, ring('v.u = math.mod(v.i, 20) / 19; v.a = math.floor(v.i / 20) * 30 + 30 * v.u; ' +
    'v.r = 2.18 - 0.38 * math.sin(180 * v.u);', '1.6 * v.u - 0.8'), 0.032, aqua);
  add('petals', 144, ring('v.a = v.i * 2.5; v.r = 1.25 + 0.33 * math.cos(6 * v.a);',
    '0.48 * math.sin(6 * v.a)'), 0.038, [0.85, 0.4, 1, 1]);
  add('spokes', 72, ring('v.u = math.mod(v.i, 6) / 5; v.a = math.floor(v.i / 6) * 30; v.r = 2.35 + v.u * 0.44;',
    '-0.8 + v.u * 0.8'), 0.035, ivory);
  add('stars', 12, ring('v.a = v.i * 30; v.r = 2.91;', 0), 0.076, ivory);
  add('core', 72, ring('v.a = v.i * 5; v.r = 0.56 + 0.12 * math.cos(6 * v.a);',
    '0.56 * math.sin(3 * v.a)'), 0.042, ivory);
  add('spark', 1, [0, 0, 0], 0.11, aqua, { motion: move });
  add('ornament', 1, [0, 0, 0], 0.135, gold,
    { children: ['back', 'rim', 'ribs', 'petals', 'spokes', 'stars', 'core', 'spark'] });
  if (includeCompact) {
    add('wave', 72, ring('v.a = v.i * 5; v.r = 2.15 + 0.2 * math.cos(6 * v.a);',
      '0.6 * math.sin(6 * v.a)'), 0.059, gold);
    add('crest', 60, ring('v.a = v.i * 6; v.r = 1.3 + 0.41 * math.cos(6 * v.a);',
      '-0.6 * math.sin(6 * v.a)'), 0.055, aqua);
    add('dial', 24, ring('v.a = v.i * 15; v.r = 0.6;', '0.4 * math.cos(3 * v.a)'), 0.045, ivory);
    add('compact', 1, [0, 0, 0], 0.11, gold, { children: ['wave', 'crest', 'dial', 'stars'] });
  }
  return out;
}
