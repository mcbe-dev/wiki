import { lens, names } from './art.mjs';

// Commands use the block ID. The resource pack only needs the atlas key.
export const rows = [
  ['still', 'iron_block'],
  ['once', 'gold_block'],
  ['variant', 'diamond_block'],
  ['index', 'emerald_block'],
  ['both', 'lapis_block'],
  ['middle', 'coal_block'],
  ['outer', 'cobblestone'],
  ['shuffled', 'obsidian'],
  ['strip', 'brick_block', 'brick'],
  ['plain', 'redstone_block'],
];

export function face(texture) {
  return { 'minecraft:material_instances': { '*': { texture, render_method: 'opaque' } } };
}

export function block(name, texture) {
  return { format_version: '1.26.70', 'minecraft:block': {
    description: { identifier: 'reel:' + name, menu_category: { category: 'construction' } },
    components: { 'minecraft:geometry': 'minecraft:geometry.full_block', ...face(texture) },
  } };
}

export function frame(tile, path, extra = {}) {
  return { flipbook_texture: path, atlas_tile: tile, ticks_per_frame: 12, blend_frames: false, ...extra };
}

export function signal(bp, rp, terrain, flips) {
  const keys = names.map((name, i) => {
    const tile = 'reel_signal_' + name;
    const path = 'textures/blocks/' + tile;
    rp(path + '.png', lens(i));
    rp(path + '_spin.png', lens(i, true));
    terrain[tile] = { textures: path };
    flips.push(frame(tile, path + '_spin'));
    return tile;
  });
  const definition = block('signal', keys[0]);
  const data = definition['minecraft:block'];
  data.description.states = { 'reel:color': [0, 1, 2] };
  data.components['reel:choose'] = {};
  data.permutations = [1, 2].map(i => ({
    condition: "q.block_state('reel:color') == " + i,
    components: face(keys[i]),
  }));
  bp('blocks/signal.json', definition);
  rp('texts/languages.json', ['en_US', 'ko_KR']);
  rp('texts/en_US.lang', 'tile.reel:signal.name=Clockwork Signal\n');
  rp('texts/ko_KR.lang', 'tile.reel:signal.name=태엽 신호등\n');
}

export function row(rp, terrain, flips, mode, tile, label = mode) {
  const indices = mode === 'plain' ? [0] : [0, 1, 2];
  const keys = indices.map(i => 'textures/blocks/reel_' + label + '_' + names[i]);
  const strips = keys.map(key => key + '_spin');
  const files = mode === 'strip' ? strips : keys;
  const variations = files.map(path => ({ path, weight: 1 }));
  terrain[tile] = { textures: mode === 'plain' ? files[0] : mode === 'outer' ? files : { variations } };
  if (mode !== 'strip') keys.forEach((key, i) => rp(key + '.png', lens(i)));
  if (mode === 'still') return;
  const play = mode === 'middle' ? [1] : mode === 'once' ? [0] : mode === 'shuffled' ? [2, 0, 1] : indices;
  for (const i of play) {
    rp(strips[i] + '.png', lens(i, true));
    const extra = {};
    if (['index', 'both', 'outer'].includes(mode)) extra.atlas_index = i;
    if (!['index', 'plain', 'once'].includes(mode)) extra.atlas_tile_variant = i;
    flips.push(frame(tile, strips[i], extra));
  }
}
