const state = "q.property('aw:power')";
const rows = [
  ['direct', '(v.actor_flag ?? -1.0)'],
  ['copy', '(v.relay_mark ?? -1.0)', 'v.relay_mark = v.actor_flag ?? -1.0;'],
  ['property', '(v.relay_mark ?? -1.0)', 'v.relay_mark = ' + state + ';'],
  ['live', state],
  ['init', '(v.relay_mark ?? -1.0)'],
  ['update', '(v.relay_mark ?? -1.0)'],
  ['fixed', '(v.relay_mark ?? -1.0)', 'v.relay_mark = 1;'],
  ['map', '(v.relay_mark ?? -1.0)']
];

export function relayEffects(safe = false) {
  const read = safe ? '(q.is_alive ? ' + state + ' : -1.0)' : state;
  const effects = {};
  for (const [row, [name, base]] of rows.entries()) {
    const expr = name === 'live' ? read : base;
    const key = 'relay_' + name;
    effects[key] = {
      format_version: '1.10.0',
      particle_effect: {
        description: { identifier: 'aw:' + key,
          basic_render_parameters: { material: 'particles_alpha', texture: 'textures/aw_relaydot' } },
        components: {
          ...(name === 'init' ? { 'minecraft:emitter_initialization': { creation_expression: 'v.relay_mark = ' + read + ';' } } : {}),
          ...(name === 'update' ? { 'minecraft:emitter_initialization': { per_update_expression: 'v.relay_mark = ' + read + ';' } } : {}),
          'minecraft:emitter_rate_instant': { num_particles: 1 },
          'minecraft:emitter_lifetime_once': { active_time: 90 },
          'minecraft:emitter_shape_point': { offset: [0, 2.55 - row * 0.78, 0] },
          'minecraft:particle_lifetime_expression': { max_lifetime: 90 },
          'minecraft:particle_appearance_billboard': {
            size: [0.42, 0.25], facing_camera_mode: 'lookat_xyz',
            uv: { texture_width: 16, texture_height: 16, uv: [0, 0], uv_size: [16, 16] }
          },
          'minecraft:particle_appearance_tinting': { color: [
            expr + ' > 0.5 ? 0.05 : 1.0', expr + ' < -0.5 ? 0.05 : (' + expr + ' > 0.5 ? 0.9 : 0.58)',
            expr + ' > 0.5 ? 1.0 : (' + expr + ' < -0.5 ? 0.8 : 0.05)', 1
          ] }
        }
      }
    };
  }
  return effects;
}
export function relayEntities() {
  const id = 'aw:relay_marker';
  const power = { type: 'int', range: [0, 1], default: 0, client_sync: true };
  const bp = { 'marker.json': { format_version: '1.21.90', 'minecraft:entity': {
    description: { identifier: id, is_summonable: true, is_spawnable: false, properties: { 'aw:power': power } },
    components: { 'minecraft:physics': { has_gravity: false, has_collision: false },
      'minecraft:collision_box': { width: 0.2, height: 0.2 } }
  } } };
  const rp = {};
  rp['models/entity/marker.geo.json'] = { format_version: '1.12.0', 'minecraft:geometry': [{
    description: { identifier: 'geometry.aw_relay', texture_width: 16, texture_height: 16,
      visible_bounds_width: 4, visible_bounds_height: 9, visible_bounds_offset: [0, 0, 0] },
    bones: [
      { name: 'rod', pivot: [0, 0, 0], cubes: [{ origin: [-8, 51, -1], size: [16, 1, 2], uv: [0, 0] }] },
      { name: 'slider', pivot: [0, 0, 0], cubes: [{ origin: [-1.5, 52, -1.5], size: [3, 3, 3], uv: [0, 0] }] }
    ]
  }] };
  const keys = {}, ids = {};
  for (const [i, [name, , script]] of rows.slice(0, -1).entries()) {
    ids[name] = 'aw:relay_' + name;
    keys[(0.5 + i * 0.2).toFixed(1)] = { effect: name, ...(script ? { pre_effect_script: script } : {}) };
  }
  rp['animations/relay.animation.json'] = { format_version: '1.8.0', animations: {
    'animation.aw.relay': {
      loop: false, animation_length: 100, particle_effects: keys,
      bones: { slider: { position: ['(v.actor_flag - 0.5) * 12', 0, 0] } }
    }
  } };
  rp['entity/marker.entity.json'] = { format_version: '1.10.0', 'minecraft:client_entity': {
    description: { identifier: id, materials: { default: 'entity_alphatest' },
      textures: { default: 'textures/aw_relaydot' }, geometry: { default: 'geometry.aw_relay' },
      particle_effects: ids, animations: { emit: 'animation.aw.relay' },
      scripts: { pre_animation: ['v.actor_flag = 1.0 - ' + state + ';'], animate: ['emit'] },
      render_controllers: ['controller.render.default'] }
  } };
  return { bp, rp };
}
