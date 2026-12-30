import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { zipSync } from 'fflate';
import { record } from './art.mjs';

export const stages = [
  'base', 'rare', 'epic', 'modern', 'legacy-icon', 'alias-icon', 'modern-icon',
  'key', 'atlas', 'file', 'release', 'early', 'edge', 'pair',
];
const version = [1, 0, 0];
const disc = 'music_disc_lava_chicken';
const tile = 'record_lava_chicken';

function uuid(value) {
  const hash = createHash('sha256').update('mcbe-dev/disc-label/' + value).digest();
  hash[6] = (hash[6] & 15) | 128;
  hash[8] = (hash[8] & 63) | 128;
  const hex = hash.toString('hex', 0, 16);
  return [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20)].join('-');
}
function manifest(stage, role) {
  const name = stage === 'release' ? 'Ember Label' : 'Disc ' + stage + ' ' + role;
  const module = type => ({ type, uuid: uuid(stage + type), version });
  const header = { name, description: 'An original disc icon and label', uuid: uuid(stage + role), version, min_engine_version: [1, 26, 70] };
  const modules = role === 'RP' ? [module('resources')] : [module('data'),
    { ...module('script'), language: 'javascript', entry: 'scripts/inspect.js' }];
  return { format_version: 2, header, modules };
}

export function build(stage, out) {
  if (!stages.includes(stage)) throw Error('Use one of ' + stages.join(', '));
  const lab = stage !== 'release';
  mkdirSync(out);
  function put(name, data) {
    const bytes = data instanceof Uint8Array ? data : Buffer.from(typeof data === 'string' ? data : JSON.stringify(data, null, 2) + '\n');
    const file = join(out, name);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, bytes, { flag: 'wx' });
    return bytes;
  }
  const archive = {};
  const bp = (path, obj) => put('behavior_packs/disc/' + path, obj);
  const rp = (path, obj) => { archive[path] = put('resource_packs/disc/' + path, obj); };
  const resource = manifest(stage, 'RP');
  rp('manifest.json', resource);
  put('world_resource_packs.json', [{ pack_id: resource.header.uuid, version }]);
  put('world_behavior_packs.json', lab ? [{ pack_id: uuid(stage + 'BP'), version }] : []);
  const atlas = {};
  function image(name, palette) {
    const path = 'textures/items/' + name;
    rp(path + '.png', record(palette));
    return { textures: path };
  }
  if (lab) {
    const behavior = manifest(stage, 'BP');
    behavior.dependencies = [{ uuid: resource.header.uuid, version }, { module_name: '@minecraft/server', version: '2.12.0' }];
    bp('manifest.json', behavior);
    const inspect = readFileSync(new URL('inspect.js', import.meta.url), 'utf8');
    bp('scripts/inspect.js', inspect + (stage === 'pair' ? '\n' + readFileSync(new URL('pair.js', import.meta.url), 'utf8') : ''));
    bp('scripts/stage.js', 'export const stage = ' + JSON.stringify(stage) + ';\n');
    for (const [rarity, color] of [['common', 'mint'], ['rare', 'ember'], ['epic', 'iris'], ['uncommon', 'ember']]) {
      const key = 'press_' + rarity;
      atlas[key] = image(key, color);
      bp('items/' + rarity + '.json', {
        format_version: '1.26.70', 'minecraft:item': {
          description: { identifier: 'press:' + rarity, menu_category: { category: 'items' } },
          components: { 'minecraft:rarity': rarity, 'minecraft:icon': key, 'minecraft:display_name': { value: 'Press ' + rarity } },
        },
      });
    }
  }

  if (['rare', 'epic', 'modern', 'legacy-icon', 'alias-icon', 'modern-icon', 'early', 'edge'].includes(stage)) {
    const format = { early: '1.16.0', edge: '1.16.100' }[stage] ?? (stage.startsWith('modern') ? '1.21.30' : '1.10');
    const id = stage === 'alias-icon' ? tile : disc;
    const fields = stage.endsWith('-icon') ? { 'minecraft:icon': 'press_epic' }
      : { 'minecraft:rarity': stage === 'rare' ? 'rare' : 'epic' };
    rp('items/' + disc + '.json', {
      format_version: format, 'minecraft:item': { description: { identifier: 'minecraft:' + id }, components: fields },
    });
  }

  if (stage === 'pair') {
    const legacy = (identifier, components) => ({
      format_version: '1.10', 'minecraft:item': { description: { identifier }, components },
    });
    const purple = { 'minecraft:icon': 'press_epic', 'minecraft:rarity': 'epic' };
    for (const variant of ['plain', 'purple']) {
      const id = 'press:' + variant;
      bp('items/' + variant + '.json', legacy(id, { 'minecraft:max_stack_size': 1 }));
      rp('items/' + variant + '.json', legacy(id, variant === 'plain' ? { 'minecraft:icon': 'press_common' } : purple));
    }
    rp('items/' + disc + '.json', legacy('minecraft:' + disc, purple));
  }

  if (stage === 'key') atlas[disc] = image('press_candidate', 'mint');
  if (stage === 'atlas' || !lab) atlas[tile] = image('press_ember', 'ember');
  if (stage === 'file') image(disc, 'mint');
  if (stage === 'key' || stage === 'atlas' || stage === 'file' || !lab) {
    rp('texts/languages.json', ['en_US', 'ko_KR']);
    for (const locale of ['en_US', 'ko_KR']) {
      const ko = locale === 'ko_KR';
      const fields = stage === 'key' ? {
        'item.music_disc_lava_chicken.name': 'ID TITLE',
        'item.music_disc_lava_chicken.desc': 'ID TRACK',
        'item.record_lava_chicken.name': 'KEY TITLE',
      } : stage === 'file' ? { 'item.record.name': ko ? '공통 표지' : 'Shared label' }
        : { 'item.record_lava_chicken.desc': ko ? '§6불씨 레이블§r' : '§6Ember Label§r' };
      rp('texts/' + locale + '.lang', Object.entries(fields).map(([k, v]) => k + '=' + v).join('\n') + '\n');
    }
  }
  rp('textures/item_texture.json', { resource_pack_name: 'press', texture_name: 'atlas.items', texture_data: atlas });
  if (!lab) put('ember-label.mcpack', zipSync(archive));
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const [stage, out, ...extra] = process.argv.slice(2);
  if (!out || extra.length) throw Error('Usage: node build.mjs <stage> <new folder>');
  build(stage, out);
}
