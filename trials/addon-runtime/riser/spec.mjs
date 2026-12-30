import { png } from '../lumen/art.mjs';

export const skin = () => png(16, (x, y) => {
  const grain = (x * 5 + y * 9 + ((x + y) % 3) * 3) % 12;
  if (y % 8 === 7) return [134, 48, 25, 255];
  if (y % 8 === 0) return [255, 206, 121, 255];
  return [244 - grain, 139 - grain, 51 + grain, 255];
});

const foot = { min: [0, 0, 0], max: [16, 8, 16] };
const high = { min: [0, 8, 0], max: [16, 16, 8] };
const half = { min: [0, 0, 0], max: [16, 16, 8] };
const unit = { min: [0, 0, 0], max: [16, 16, 16] };
const post = { min: [4, 0, 0], max: [12, 16, 16] };
const spans = { step: [foot, high], half: [half], unit: [unit], slab: [foot], post: [post] };

export function geometry(id, { shape = 'step', inflate = 0, lip = 0 }) {
  const cubes = spans[shape].map(({ min, max }) => {
    const [x, y, z] = min, [w, h, d] = max.map((n, i) => n - min[i]);
    const uv = {};
    for (const face of ['north', 'south', 'east', 'west', 'up', 'down']) {
      const top = face === 'up' || face === 'down';
      const side = face === 'east' || face === 'west';
      uv[face] = { uv: [0, 0], uv_size: [side ? d : w, top ? d : h] };
    }
    return { origin: [x - 8, y, z - 8 - lip], size: [w, h, d + lip], uv, ...(inflate ? { inflate } : {}) };
  });
  return { description: { identifier: 'geometry.riser.' + id, texture_width: 16, texture_height: 16,
    visible_bounds_width: 2, visible_bounds_height: 2, visible_bounds_offset: [0, 0.5, 0] },
    bones: [{ name: 'wood', cubes }] };
}

const sealed = ['north', 'south', 'west', 'east', 'up', 'down'];
export function detection({ stop = sealed, reaction = 'no_reaction', clip }) {
  const rule = { liquid_type: 'water', can_contain_liquid: true, on_liquid_touches: reaction };
  if (stop.length) rule.stops_liquid_flowing_from_direction = stop;
  if (clip !== undefined) rule.use_liquid_clipping = clip;
  return { detection_rules: [rule] };
}

export function definition(id, settings) {
  const { shape = 'step', collider = shape, turn = 0, material = 'opaque' } = settings;
  const components = {
    'minecraft:geometry': 'geometry.riser.' + id,
    'minecraft:material_instances': { '*': { texture: 'riser_wood', render_method: material } },
    'minecraft:collision_box': spans[collider],
    'minecraft:liquid_detection': detection(settings),
  };
  if (turn) components['minecraft:transformation'] = { rotation: [0, turn, 0] };
  const description = { identifier: 'riser:' + id, menu_category: { category: 'construction' } };
  const data = { description, components };
  if (id === 'step') {
    const state = 'minecraft:cardinal_direction';
    description.traits = { 'minecraft:placement_direction': { enabled_states: [state] } };
    data.permutations = [['south', 180], ['west', 90], ['east', -90]].map(([back, y]) => ({
      condition: "q.block_state('" + state + "') == '" + back + "'",
      components: {
        'minecraft:transformation': { rotation: [0, y, 0] },
        'minecraft:liquid_detection': detection({ ...settings, stop: [back, 'down'] }),
      },
    }));
    components['minecraft:destructible_by_mining'] = { base_time_to_destroy: 1 };
    components['minecraft:display_name'] = 'tile.riser:step.name';
  }
  return { format_version: '1.26.70', 'minecraft:block': data };
}

const profiles = {
  step: {}, half: { shape: 'half' }, trim: { collider: 'half' }, full: { shape: 'half', collider: 'unit' },
  slab: { shape: 'slab' }, post: { shape: 'post' },
};
export const blocks = {};
export const sets = {};
for (const [mode, clip] of [['omit', undefined], ['off', false], ['on', true]]) {
  sets[mode] = Object.keys(profiles).map(key => {
    const id = key + '_' + mode;
    blocks[id] = { ...profiles[key], clip };
    return id;
  });
}
for (const [id, variant] of Object.entries({
  micro: { inflate: 0.001 }, small: { inflate: 0.03 }, large: { inflate: 0.125 }, lip: { lip: 0.125 },
  alpha: { material: 'alpha_test' }, blend: { material: 'blend' },
})) blocks[id] = { clip: true, ...variant };
sets.edges = ['step_off', 'step_on', 'micro', 'small', 'large', 'lip'];
sets.paint = ['step_off', 'step_on', 'alpha', 'blend', 'trim_on', 'half_on'];

const north = ['north', 'down'];
const south = ['south', 'down'];
const flow = {
  open: { stop: [], clip: true },
  shut: { clip: true },
  backed: { stop: north, clip: false },
  clipped: { stop: north, clip: true },
  turned: { stop: north, clip: true, turn: 180 },
  corrected: { stop: south, clip: true, turn: 180 },
  westward: { stop: north, clip: true, turn: 90 },
  alternate: { stop: ['west', 'down'], clip: true, turn: 90 },
  solid: { stop: north, clip: true, reaction: 'blocking' },
  gate: { stop: north, clip: true, shape: 'half' },
  loose: { stop: [], clip: false, shape: 'half' },
  tight: { stop: [], clip: true, shape: 'half' },
};
Object.assign(blocks, flow);
blocks.step = { stop: north, clip: true };
sets.flow = [...Object.keys(flow), 'step_north', 'step_south', 'step_west', 'step_east',
  'oak_0', 'oak_2', 'oak_3', 'air'];
