import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { zipSync } from 'fflate';
import { art } from './art.mjs';

const [out, mode = 'demo'] = process.argv.slice(2);
if (!out || !['demo', 'survey', 'lab'].includes(mode)) throw Error('Use NEW_DIRECTORY [demo|survey|lab]');
const survey = mode === 'survey';
const lab = mode !== 'demo';
const name = survey ? 'SplitstoneSurvey' : lab ? 'SplitstoneLab' : 'Splitstone';
const version = [1, 0, 0];
const uuid = i => '36d2199b-fe12-4eb8-b678-693b1b7ac7' + (survey ? '1' : lab ? '2' : '3') + i;
const header = (role, index) => ({
  name: name + ' ' + role, uuid: uuid(index), version, min_engine_version: [1, 26, 70],
  description: lab ? 'For disposable flat test worlds.' : 'Mine a gilded tile to salvage its amethyst or recover the full jewel with Silk Touch.',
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


function pool(name, condition) {
  return { rolls: 1, ...(condition && { conditions: [condition] }),
    entries: [{ type: 'item', name, weight: 1 }] };
}
const pick = { condition: 'match_tool', count: 1, 'minecraft:match_tool_filter_all': ['minecraft:is_pickaxe'] };
const enchanted = enchantment => ({ condition: 'match_tool', count: 1,
  enchantments: [{ enchantment, levels: { min: 1 } }] });
const pools = {
  pick: [pool('minecraft:amethyst_shard', pick)],
  ...(survey && {
    empty: [],
    fixed: [pool('minecraft:quartz')],
    test: [pool('minecraft:amethyst_shard', pick), pool('minecraft:emerald', enchanted('silk_touch')),
      pool('minecraft:gold_nugget', enchanted('fortune'))],
  }),
};
for (const [key, value] of Object.entries(pools)) {
  bp['loot_tables/blocks/splitstone/' + key + '.json'] = { pools: value };
}

const cases = survey ? {
  basic: null, plain: 'empty', empty: 'empty', fixed: 'fixed', test: 'test',
  air: 'empty', late: 'empty', stop: 'empty', swap: 'empty',
} : { inlay: 'pick' };
for (const [key, loot] of Object.entries(cases)) {
  const components = {
    'minecraft:display_name': survey ? key : 'splitstone.inlay',
    'minecraft:geometry': 'minecraft:geometry.full_block',
    'minecraft:material_instances': { '*': { texture: 'splitstone_inlay', render_method: 'opaque' } },
    'minecraft:destructible_by_mining': { base_time_to_destroy: 0.6 },
    ...(!['basic', 'plain'].includes(key) && { 'minecraft:tags': ['minecraft:is_pickaxe_item_destructible'] }),
    ...(loot && { 'minecraft:loot': 'loot_tables/blocks/splitstone/' + loot + '.json' }),
    ...(key === 'air' && { 'splitstone:clear': {} }),
  };
  bp['blocks/' + key + '.json'] = {
    format_version: '1.26.70',
    'minecraft:block': {
      description: { identifier: 'splitstone:' + key, menu_category: { category: 'construction' } },
      components,
    },
  };
}
rp['blocks.json'] = { format_version: '1.1.0' };
for (const key of Object.keys(cases)) rp['blocks.json']['splitstone:' + key] = { sound: 'stone' };
art(rp);
bp['items/jewel.json'] = {
  format_version: '1.26.70',
  'minecraft:item': {
    description: { identifier: 'splitstone:jewel', menu_category: { category: 'items' } },
    components: { 'minecraft:display_name': { value: 'splitstone.jewel' }, 'minecraft:icon': 'splitstone_jewel' },
  },
};
const words = { en_US: ['Gilded Amethyst Tile', 'Gilded Amethyst'], ko_KR: ['금테 자수정 타일', '금테 자수정'] };
rp['texts/languages.json'] = Object.keys(words);
for (const [language, [tile, insert]] of Object.entries(words)) {
  rp['texts/' + language + '.lang'] = 'splitstone.inlay=' + tile + '\nsplitstone.jewel=' + insert + '\n';
}
if (lab) bp['scripts/lab.js'] = source('lab.js').replace('SS_READY', survey ? 'SS_SURVEY' : 'SS_LAB')
  .replace('/*SURVEY*/true', String(survey));
if (survey) bp['scripts/main.js'] = "import './lab.js';\n";
else {
  bp['scripts/main.js'] = source('main.js') + (lab ? "\nimport './lab.js';\n" : '');
  for (const [recipe, ingredients] of [
    ['gild', ['minecraft:amethyst_shard', 'minecraft:gold_nugget']],
    ['restore', ['splitstone:jewel']],
  ]) {
    bp['recipes/' + recipe + '.json'] = {
      format_version: '1.26.70', 'minecraft:recipe_shapeless': {
        description: { identifier: 'splitstone:' + recipe }, tags: ['crafting_table'],
        ingredients: ['minecraft:stone', ...ingredients].map(item => ({ item })),
        unlock: [{ item: ingredients[0] }], result: { item: 'splitstone:inlay', count: 1 },
      },
    };
  }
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
