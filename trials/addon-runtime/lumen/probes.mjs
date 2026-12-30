export const inks = {
  bare: null, zero: [0, 0, 0], hot: [0, 255, 0], map: 'lumen_map_mer',
  subsurface: [0, 255, 0, 0], rough: [0, 255, 255],
};
export const levels = [0, 1, 4, 15, 64, 128, 255];
const materials = ['alpha', 'blend', 'add', 'opaque'];
export const variants = materials.flatMap(material => [false, true].map(light => ({ material, light })));
export const matrix = variants.map(({ material, light }) =>
  Object.keys(inks).map(ink => [material, light ? 'light' : 'plain', ink].join('_')));
export const ramp = variants.map(({ material, light }) =>
  levels.map(level => [material, light ? 'light' : 'plain', 'g' + level].join('_')));

export function layer(color, mer) {
  const key = mer?.length === 4 ? 'metalness_emissive_roughness_subsurface' : 'metalness_emissive_roughness';
  return { format_version: '1.21.30', 'minecraft:texture_set': { color, [key]: mer } };
}

export function effect(name, material, ink, light, size, count = 1, time = 16) {
  const unit = [size, size];
  return { format_version: '1.10.0', particle_effect: {
    description: { identifier: 'lumen:' + name, basic_render_parameters: {
      material: 'particles_' + material, texture: 'textures/particle/lumen_' + ink,
    } },
    components: {
      'minecraft:emitter_lifetime_once': { active_time: 1 },
      'minecraft:emitter_rate_instant': { num_particles: count },
      'minecraft:emitter_shape_point': { offset: [0, 0, 0], direction: [0, 1, 0] },
      'minecraft:particle_initial_speed': 0,
      'minecraft:particle_lifetime_expression': { max_lifetime: time },
      'minecraft:particle_appearance_billboard': { size: unit, facing_camera_mode: 'rotate_xyz',
        uv: { texture_width: 32, texture_height: 32, uv: [0, 0], uv_size: [32, 32] } },
      ...(light ? { 'minecraft:particle_appearance_lighting': {} } : {}),
    },
  } };
}

export const demos = {
  control: ['alpha', 'zero', false],
  ember: ['alpha', 'hot', false],
  shade: ['alpha', 'hot', true],
  star: ['add', 'hot', false],
  halo: ['add', 'halo', false],
  stack: ['add', 'halo', false, 6],
};

export function samples() {
  const effects = {};
  for (const [index, { material, light }] of variants.entries()) {
    for (const [j, name] of matrix[index].entries()) {
      effects[name] = effect(name, material, Object.keys(inks)[j], light, 0.52);
    }
    for (const [j, name] of ramp[index].entries()) {
      effects[name] = effect(name, material, 'g' + levels[j], light, 0.52);
    }
  }
  for (const [name, [material, ink, light, count]] of Object.entries(demos)) {
    effects[name] = effect(name, material, ink, light, 1.15, count);
  }
  return effects;
}
