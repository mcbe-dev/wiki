export function cage() {
  const pose = [
    'v.step = math.floor(v.particle_lifetime + 0.5) - 64;',
    'v.edge = math.floor(v.step / 16);',
    'v.along = math.mod(v.step, 16) / 15 - 0.5;',
    'v.bit0 = math.mod(v.edge, 2) - 0.5;',
    'v.bit1 = math.mod(math.floor(v.edge / 2), 2) - 0.5;',
    'v.x0 = v.edge < 4 ? v.along : v.bit0;',
    'v.y0 = v.edge < 4 ? v.bit0 : (v.edge < 8 ? v.along : v.bit1);',
    'v.z0 = v.edge < 8 ? v.bit1 : v.along;',
    'v.a = v.particle_age * 24;',
    'v.size0 = 2.3 + 0.45 * math.sin(90 * v.particle_age);',
    'v.rise = 0.17 * math.cos(90 * v.particle_age);',
    'return v.size0 * (v.x0 * math.cos(v.a) - v.z0 * math.sin(v.a));',
  ].join(' ');
  return {
    format_version: '1.10.0',
    particle_effect: {
      description: {
        identifier: 'skein:cage',
        basic_render_parameters: { material: 'particles_alpha', texture: 'textures/particle/skein_glint' },
      },
      components: {
        'minecraft:emitter_local_space': { position: true },
        'minecraft:emitter_initialization': { creation_expression: 'v.i = -1;' },
        'minecraft:emitter_rate_instant': { num_particles: 192 },
        'minecraft:emitter_lifetime_once': { active_time: 26 },
        'minecraft:emitter_shape_point': { offset: [0, 0, 0] },
        'minecraft:particle_lifetime_expression': {
          max_lifetime: 'v.i = v.i + 1; return 64 + v.i;',
          expiration_expression: 'v.particle_age >= 24',
        },
        'minecraft:particle_motion_parametric': {
          relative_position: [
            pose,
            'v.size0 * v.y0 + v.rise',
            'v.size0 * (v.x0 * math.sin(v.a) + v.z0 * math.cos(v.a))',
          ],
        },
        'minecraft:particle_appearance_billboard': {
          size: [0.055, 0.055],
          facing_camera_mode: 'lookat_xyz',
          uv: { texture_width: 16, texture_height: 16, uv: [0, 0], uv_size: [16, 16] },
        },
        'minecraft:particle_appearance_tinting': {
          color: [
            'v.particle_lifetime < 128 ? 1 : 0.16',
            'v.particle_lifetime < 128 ? 0.62 : (v.particle_lifetime < 192 ? 1 : 0.59)',
            'v.particle_lifetime < 128 ? 0.17 : 1',
            1,
          ],
        },
      },
    },
  };
}
