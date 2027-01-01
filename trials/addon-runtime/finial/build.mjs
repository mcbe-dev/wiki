import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { zipSync } from 'fflate';
import { art } from './art.mjs';

const [out, mode = 'demo'] = process.argv.slice(2);
if (!out || !['demo', 'survey', 'lab'].includes(mode)) throw Error('Use NEW_DIRECTORY [demo|survey|lab]');
const survey = mode === 'survey';
const lab = mode !== 'demo';
const name = survey ? 'FinialSurvey' : lab ? 'FinialLab' : 'Finial';
const version = [1, 0, 0];
const uuid = i => '6e5e4675-b5c3-44a1-ba1d-a377f355d9' + (survey ? '1' : lab ? '2' : '3') + i;
const header = (role, index) => ({
  name: name + ' ' + role, uuid: uuid(index), version, min_engine_version: [1, 26, 70],
  description: lab ? 'For disposable flat test worlds.' : 'Place a small owl on a block. Break it to pick it up.',
});
const data = { type: 'data', uuid: uuid(1), version };
const script = { type: 'script', language: 'javascript', entry: 'scripts/main.js', uuid: uuid(2), version };
const resources = { type: 'resources', uuid: uuid(4), version };
const api = { module_name: '@minecraft/server', version: '2.12.0' };
const bp = {
  'manifest.json': { format_version: 2, header: header('BP', 0),
    modules: [data, script], dependencies: [{ uuid: uuid(3), version }, api] },
};
const rp = { 'manifest.json': { format_version: 2, header: header('RP', 3), modules: [resources] } };
const source = file => readFileSync(new URL(file, import.meta.url), 'utf8').replaceAll('\r\n', '\n');

const axis = { 'minecraft:rotation_axis_aligned': {} };
const body = { 'minecraft:body_rotation_axis_aligned': {} };
const hold = { 'minecraft:body_rotation_blocked': {} };
const cases = survey ? {
  free: {}, axis, body, held: hold, fixed: { ...axis, ...hold }, latch: { ...body, ...hold },
  legacy: axis, alternate: body,
} : { owl: axis };
for (const [key, rotation] of Object.entries(cases)) {
  const id = 'finial:' + key;
  const format = ['legacy', 'alternate'].includes(key) ? '1.21.90' : '1.26.70';
  const table = 'loot_tables/entities/' + key + '.json';
  bp['entities/' + key + '.json'] = {
    format_version: format,
    'minecraft:entity': {
      description: { identifier: id, is_spawnable: false, is_summonable: true },
      components: {
        'minecraft:type_family': { family: ['finial_ornament'] },
        'minecraft:health': { value: 1, max: 1 },
        'minecraft:physics': { has_gravity: false, has_collision: true },
        'minecraft:persistent': {},
        'minecraft:collision_box': { width: 0.9, height: 0.95 },
        'minecraft:is_collidable': {},
        'minecraft:loot': { table },
        ...rotation,
      },
    },
  };
  bp[table] = { pools: [{ rolls: 1, entries: [{ type: 'item', name: id, weight: 1 }] }] };
  bp['items/' + key + '.json'] = {
    format_version: '1.26.70',
    'minecraft:item': {
      description: { identifier: id, menu_category: { category: 'items' } },
      components: {
        'minecraft:icon': 'finial_owl',
        'minecraft:display_name': { value: survey ? key : 'finial.owl' },
        'minecraft:max_stack_size': 16,
        'minecraft:entity_placer': { entity: id },
      },
    },
  };
}
const ids = Object.keys(cases);
if (mode === 'lab') {
  // Compare old and current spellings on either side of the format transition.
  for (const [tag, format] of Object.entries({
    90: '1.21.90', 99: '1.21.99', 100: '1.21.100', 110: '1.21.110', now: '1.26.70',
  })) {
    for (const [key, value] of Object.entries({ axis, body })) {
      const id = key + tag;
      ids.push(id);
      bp['entities/' + id + '.json'] = { format_version: format, 'minecraft:entity': {
        description: { identifier: 'finial:' + id, is_spawnable: false, is_summonable: true },
        components: { 'minecraft:physics': {}, ...value },
      } };
    }
  }
}
art(rp, ids);
const words = { en_US: 'Compass Owl', ko_KR: '나침반 부엉이' };
rp['texts/languages.json'] = Object.keys(words);
for (const [language, text] of Object.entries(words)) {
  rp['texts/' + language + '.lang'] = 'finial.owl=' + text + '\nentity.finial:owl.name=' + text + '\n';
}
if (survey) bp['scripts/main.js'] = source('survey.js');
else {
  bp['scripts/main.js'] = source('main.js') + (lab ? "\nimport './lab.js';\n" : '');
  bp['scripts/snap.js'] = source('snap.js');
  if (lab) bp['scripts/lab.js'] = source('lab.js');
}
if (!survey) {
  bp['recipes/finial.json'] = {
    format_version: '1.26.70',
    'minecraft:recipe_shapeless': {
      description: { identifier: 'finial:owl' }, tags: ['crafting_table'],
      ingredients: [{ item: 'minecraft:oak_planks' }, { item: 'minecraft:feather' }],
      unlock: [{ item: 'minecraft:feather' }],
      result: { item: 'finial:owl', count: 2 },
    },
  };
}

const zip = files => zipSync(files, { level: 9, mtime: new Date(2026, 0, 1) });
const archive = {};
mkdirSync(dirname(out), { recursive: true });
mkdirSync(out);
for (const [kind, tag, files] of [['behavior_packs', 'BP', bp], ['resource_packs', 'RP', rp]]) {
  const header = files['manifest.json'].header;
  const pack = {};
  for (const [file, content] of Object.entries(files)) {
    const target = join(out, kind, name + tag, file);
    const bytes = Buffer.isBuffer(content) ? content : Buffer.from(typeof content === 'string' ? content : JSON.stringify(content, null, 2));
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, bytes);
    pack[file] = bytes;
  }
  writeFileSync(join(out, 'world_' + kind + '.json'), JSON.stringify([{ pack_id: header.uuid, version }]));
  archive[name + tag + '.mcpack'] = zip(pack);
}
if (!lab) writeFileSync(join(out, name + '.mcaddon'), zip(archive));
