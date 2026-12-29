import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { zipSync } from 'fflate';
import { textures } from './grain.mjs';

const variants = [
  // suffix, side, end, English, Korean
  ['log', 'bark', 'end', '$ Log', '$ 원목'],
  ['stripped_log', 'pale', 'ring', 'Stripped $ Log', '껍질 벗긴 $ 원목'],
  ['wood', 'bark', 'bark', '$ Wood', '$ 목재'],
  ['stripped_wood', 'pale', 'pale', 'Stripped $ Wood', '껍질 벗긴 $ 목재'],
  ['planks', 'planks', null, '$ Planks', '$ 판자'],
  ['mosaic', 'mosaic', null, '$ Mosaic', '$ 모자이크'],
];
const json = data => JSON.stringify(data, null, 2) + '\n';
const version = [1, 0, 0];

function validate(spec) {
  if (!/^[a-z][a-z0-9_]{0,20}:[a-z][a-z0-9_]{0,28}$/.test(spec.id) || spec.id.startsWith('minecraft:')) {
    throw Error('Use a custom lowercase namespace:species');
  }
  for (const key of ['en_US', 'ko_KR']) {
    const name = spec.name?.[key];
    if (typeof name !== 'string' || !name.trim() || /[\r\n=#]/.test(name)) throw Error('Invalid name for ' + key);
  }
  for (const key of ['bark', 'heart']) {
    const row = spec[key];
    if (!Array.isArray(row) || row.length !== 5 || row.some(v => !/^#[0-9a-f]{6}$/i.test(v))) {
      throw Error('Expected five hex colors for ' + key);
    }
  }
}

// Keep identifiers stable on rebuilds. The lab and the playable pack have separate identities.
function uuid(label) {
  const raw = createHash('sha256').update('mcbe-dev/timber/' + label).digest();
  raw[6] = (raw[6] & 15) | 128;
  raw[8] = (raw[8] & 63) | 128;
  const hex = raw.toString('hex', 0, 16);
  return [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20)].join('-');
}

function packManifest(spec, role, lab) {
  const id = key => uuid(spec.id + '/' + (lab ? 'lab/' : 'play/') + key);
  const module = type => ({ type, uuid: id(type), version });
  const header = {
    name: spec.name.en_US + (lab ? ' Lab ' : ' ') + role,
    description: 'Six wood blocks and seven recipes', version, uuid: id(role), min_engine_version: [1, 26, 70],
  };
  if (role === 'RP') return { format_version: 2, header, modules: [module('resources')] };
  return {
    format_version: 2, header,
    modules: [module('data'), { ...module('script'), language: 'javascript', entry: 'scripts/strip.js' }],
    dependencies: [{ module_name: '@minecraft/server', version: '2.12.0' }, { uuid: id('RP'), version }],
  };
}

function makeBlock(identifier, texture, side, end, loot) {
  const description = { identifier, menu_category: { category: 'construction' } };
  const material = key => ({ texture: texture(key), render_method: 'opaque' });
  const faces = { '*': material(side) };
  const block = {
    description,
    components: {
      'minecraft:geometry': { identifier: 'minecraft:geometry.full_block' },
      'minecraft:material_instances': faces,
      'minecraft:destructible_by_mining': { base_time_to_destroy: 1 },
      'minecraft:tags': ['minecraft:is_axe_item_destructible'],
      'minecraft:loot': loot,
    },
  };
  if (end) {
    description.traits = { 'minecraft:placement_position': { enabled_states: ['minecraft:block_face'] } };
    faces.up = faces.down = material(end);
    block.permutations = [['west', 'east', [0, 0, 90]], ['north', 'south', [90, 0, 0]]].map(([a, b, rotation]) => ({
      condition: [a, b].map(value => "q.block_state('minecraft:block_face') == '" + value + "'").join(' || '),
      components: { 'minecraft:transformation': { rotation } },
    }));
  }
  return { format_version: '1.26.70', 'minecraft:block': block };
}

export function build(spec, out, lab = false) {
  validate(spec);
  const [namespace, species] = spec.id.split(':');
  const stem = namespace + '_' + species;
  const texture = suffix => stem + '_' + suffix;
  const ids = Object.fromEntries(variants.map(([key]) => [key, spec.id + '_' + key]));
  const files = {};
  const put = (key, data) => { files[key] = Buffer.isBuffer(data) ? data : Buffer.from(typeof data === 'string' ? data : json(data)); };
  const bp = (path, data) => put('behavior_packs/timber/' + path, data);
  const rp = (path, data) => put('resource_packs/timber/' + path, data);
  for (const [role, write, folder] of [['BP', bp, 'behavior_packs'], ['RP', rp, 'resource_packs']]) {
    const manifest = packManifest(spec, role, lab);
    write('manifest.json', manifest);
    put('world_' + folder + '.json', [{ pack_id: manifest.header.uuid, version }]);
  }
  const script = name => readFileSync(new URL(name + '.js', import.meta.url), 'utf8');
  bp('scripts/species.js', 'export const ids = ' + json(ids).trimEnd() + ';\n');
  bp('scripts/strip.js', script('strip') + (lab ? '\nimport "./lab.js";\n' : ''));
  if (lab) bp('scripts/lab.js', script('lab'));

  const atlas = {}, sounds = { format_version: '1.1.0' };
  for (const [key, pixels] of Object.entries(textures(spec))) {
    const path = 'textures/blocks/' + texture(key);
    rp(path + '.png', pixels);
    atlas[texture(key)] = { textures: path };
  }
  rp('textures/terrain_texture.json', { resource_pack_name: stem, texture_name: 'atlas.terrain', texture_data: atlas });
  const langs = ['en_US', 'ko_KR'];
  rp('texts/languages.json', langs);
  for (const [i, lang] of langs.entries()) {
    const lines = variants.map(v => 'tile.' + ids[v[0]] + '.name=' + v[3 + i].replace('$', () => spec.name[lang]));
    rp('texts/' + lang + '.lang', lines.join('\n') + '\n');
  }
  for (const [key, side, end] of variants) {
    const id = ids[key], loot = 'loot_tables/blocks/' + texture(key) + '.json';
    bp('blocks/' + key + '.json', makeBlock(id, texture, side, end, loot));
    bp(loot, { pools: [{ rolls: 1, entries: [{ type: 'item', name: id, weight: 1 }] }] });
    sounds[id] = { sound: 'wood' };
  }
  rp('blocks.json', sounds);
  function recipe(input, output, count, square) {
    const key = output + '_from_' + input;
    const ingredient = { item: ids[input] };
    const shape = square ? { pattern: ['AA', 'AA'], key: { A: ingredient } } : { ingredients: [ingredient] };
    const kind = square ? 'minecraft:recipe_shaped' : 'minecraft:recipe_shapeless';
    bp('recipes/' + key + '.json', { format_version: '1.20.10', [kind]: {
      description: { identifier: spec.id + '_' + key },
      tags: ['crafting_table'], unlock: { context: 'AlwaysUnlocked' }, ...shape, result: { item: ids[output], count },
    } });
  }
  for (const key of ['log', 'stripped_log', 'wood', 'stripped_wood']) recipe(key, 'planks', 4, false);
  recipe('log', 'wood', 3, true);
  recipe('stripped_log', 'stripped_wood', 3, true);
  recipe('planks', 'mosaic', 4, true);

  mkdirSync(out);
  const archive = {};
  for (const [key, data] of Object.entries(files)) {
    const path = join(out, key);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, data, { flag: 'wx' });
    if (!key.startsWith('world_')) archive[key.replace('behavior_packs/timber/', 'BP/').replace('resource_packs/timber/', 'RP/')] = data;
  }
  if (!lab) writeFileSync(join(out, stem + '.mcaddon'), zipSync(archive), { flag: 'wx' });
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const [file, out, option, ...extra] = process.argv.slice(2);
  if (!file || !out || extra.length || (option && option !== '--lab')) throw Error('Usage: node build.mjs wood.json <new-folder> [--lab]');
  build(JSON.parse(readFileSync(file, 'utf8')), out, option === '--lab');
}
