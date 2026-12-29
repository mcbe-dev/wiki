export const trailModes = ['control', 'finite', 'omitted', 'loop', 'single', 'long', 'steady', 'direct'];

export function trailEffects(includeInvalid = false) {
  const out = {};
  for (const mode of trailModes.slice(1)) {
    if (!includeInvalid && mode === 'omitted') continue;
    const looping = ['loop', 'single', 'long'].includes(mode);
    const direct = mode === 'direct';
    const continuous = mode === 'steady' || direct;
    for (const child of [false, true]) {
      if (child && direct) continue;
      const name = 'vapour_' + mode + (child ? '_mark' : '');
      const width = child || direct ? 0.10 : 0.06;
      out[name] = {
        format_version: '1.10.0',
        particle_effect: {
          description: { identifier: 'aw:' + name,
            basic_render_parameters: { material: 'particles_alpha', texture: 'textures/aw_vapour' } },
          ...(child || direct ? {} : { events: { draw: { particle_effect: { effect: 'aw:' + name + '_mark', type: 'particle' } } } }),
          components: {
            ...(child ? { 'minecraft:emitter_rate_manual': mode === 'omitted' ? {} : { max_particles: 8 } }
              : continuous ? { 'minecraft:emitter_rate_steady': { spawn_rate: 2, max_particles: 8 } }
              : { 'minecraft:emitter_rate_instant': { num_particles: 1 } }),
            ...(!direct && !child ? { 'minecraft:particle_lifetime_events': { expiration_event: 'draw' } } : {}),
            ...(!child && looping ? { 'minecraft:emitter_lifetime_looping': { active_time: 0.5 } }
              : { 'minecraft:emitter_lifetime_once': { active_time: continuous || mode === 'long' ? 70 : 0.25 } }),
            'minecraft:emitter_shape_point': { offset: [0, 0, 0] },
            'minecraft:particle_lifetime_expression': { max_lifetime: child || direct ? 1.25 : 0.08 },
            'minecraft:particle_appearance_billboard': {
              size: [width, width], facing_camera_mode: 'lookat_xyz',
              uv: { texture_width: 16, texture_height: 16, uv: [0, 0], uv_size: [16, 16] }
            },
            'minecraft:particle_appearance_tinting': { color: child || direct ? [0.05, 0.9, 1, 1] : [1, 0.58, 0.05, 1] }
          }
        }
      };
    }
  }
  return out;
}

export function trailEntities(includeInvalid = false) {
  const bp = {}, rp = {}, animations = {};
  rp['models/entity/marker.geo.json'] = { format_version: '1.12.0', 'minecraft:geometry': [{
    description: { identifier: 'geometry.aw_vapour', texture_width: 16, texture_height: 16,
      visible_bounds_width: 4, visible_bounds_height: 4, visible_bounds_offset: [0, 0, 0] },
    bones: [{ name: 'root', pivot: [0, 0, 0], cubes: [{ origin: [-1, -1, -1], size: [2, 2, 2], uv: [0, 0] }] }]
  }] };
  for (const mode of trailModes) {
    if (!includeInvalid && mode === 'omitted') continue;
    const id = 'aw:vapour_' + mode;
    const name = 'animation.aw.vapour_' + mode;
    const draw = mode !== 'control';
    const startOnce = ['single', 'long', 'steady', 'direct'].includes(mode);
    animations[name] = {
      loop: !startOnce, animation_length: startOnce ? 90 : 0.5,
      bones: { root: { rotation: [0, 'q.life_time * 30', 0] } },
      ...(draw ? { particle_effects: { '0.1': { effect: 'trail' } } } : {})
    };
    bp[mode + '.json'] = { format_version: '1.21.90', 'minecraft:entity': {
      description: { identifier: id, is_spawnable: false, is_summonable: true },
      components: { 'minecraft:physics': { has_gravity: false, has_collision: false },
        'minecraft:collision_box': { width: 0.1, height: 0.1 } }
    } };
    rp['entity/' + mode + '.entity.json'] = { format_version: '1.10.0', 'minecraft:client_entity': {
      description: { identifier: id, materials: { default: 'entity_alphatest' },
        textures: { default: 'textures/aw_vapour' }, geometry: { default: 'geometry.aw_vapour' },
        ...(draw ? { particle_effects: { trail: id } } : {}),
        animations: { emit: name }, scripts: { animate: ['emit'] },
        render_controllers: ['controller.render.default'] }
    } };
  }
  rp['animations/trails.animation.json'] = { format_version: '1.8.0', animations };
  return { bp, rp };
}
