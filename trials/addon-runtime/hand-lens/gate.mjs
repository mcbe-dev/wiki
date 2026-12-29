import { badge, lamp } from './card.mjs';

// Entirely data driven. The player is the other actor on an interaction with the lamp.
export const interactions = ['accept', 'reject'].map((event, i) => ({
  on_interact: {
    filters: {
      test: 'has_item_with_component', subject: 'other',
      operator: i ? '!=' : 'equals', value: 'minecraft:damage',
    },
    event: 'latch:' + event, target: 'self',
  },
  swing: true,
}));

export function gate(bp, rp) {
  const atlas = {};
  for (const [index, id] of ['mark', 'blade'].entries()) {
    const key = 'latch_' + id;
    const flag = id === 'mark' ? { 'minecraft:tags': { tags: ['latch:marked'] } } : { 'minecraft:damage': 7 };
    bp('items/' + id + '.json', { format_version: '1.26.70', 'minecraft:item': {
      description: { identifier: 'latch:' + id, menu_category: { category: 'items' } },
      components: {
        'minecraft:icon': key, 'minecraft:display_name': { value: 'Latch ' + id },
        'minecraft:allow_off_hand': true, 'minecraft:max_stack_size': 1, ...flag,
      },
    } });
    atlas[key] = { textures: 'textures/items/' + key };
    rp(atlas[key].textures + '.png', badge(index + 1));
  }
  rp('textures/item_texture.json', { resource_pack_name: 'latch', texture_name: 'atlas.items', texture_data: atlas });
  bp('entities/lamp.json', { format_version: '1.21.130', 'minecraft:entity': {
    description: {
      identifier: 'latch:lamp', is_summonable: true, is_spawnable: false,
      properties: { 'latch:result': { type: 'int', range: [0, 2], default: 0, client_sync: true } },
    },
    components: {
      'minecraft:physics': { has_gravity: false },
      'minecraft:collision_box': { width: 1.6, height: 2 },
      'minecraft:interact': { interactions },
    },
    events: {
      'latch:accept': { set_property: { 'latch:result': 1 } },
      'latch:reject': { set_property: { 'latch:result': 2 } },
      'latch:reset': { set_property: { 'latch:result': 0 } },
    },
  } });
  const names = ['idle', 'yes', 'no'];
  const textures = Object.fromEntries(names.map((key, i) => {
    const path = 'textures/entity/latch_' + key;
    rp(path + '.png', lamp(i));
    return [key, path];
  }));
  rp('entity/lamp.entity.json', { format_version: '1.10.0', 'minecraft:client_entity': {
    description: {
      identifier: 'latch:lamp', materials: { default: 'entity_alphatest' }, textures,
      geometry: { default: 'geometry.latch.lamp' }, render_controllers: ['controller.render.latch.lamp'],
    },
  } });
  rp('render_controllers/lamp.json', { format_version: '1.10.0', render_controllers: {
    'controller.render.latch.lamp': {
      arrays: { textures: { 'Array.states': names.map(name => 'Texture.' + name) } },
      geometry: 'Geometry.default', materials: [{ '*': 'Material.default' }],
      textures: ["Array.states[q.property('latch:result')]"],
    },
  } });
  const uv = Object.fromEntries(['north', 'south', 'east', 'west', 'up', 'down'].map(face =>
    [face, { uv: [0, 0], uv_size: [16, 16] }]));
  rp('models/entity/lamp.geo.json', { format_version: '1.12.0', 'minecraft:geometry': [{
    description: {
      identifier: 'geometry.latch.lamp', texture_width: 16, texture_height: 16,
      visible_bounds_width: 4, visible_bounds_height: 4, visible_bounds_offset: [0, 1, 0],
    },
    bones: [{ name: 'frame', cubes: [{ origin: [-16, 0, -4], size: [32, 32, 8], uv }] }],
  }] });
}
