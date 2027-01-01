import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { crc32, deflateSync } from 'node:zlib';
import { bp, rp, makeRange, exportRange, files as marks } from './aftermark.mjs';

function apple() {
  const rows = [
    '.........tt.....',
    '.......ttt.gggo.',
    '.......th.gglgo.',
    '....ooo.tooggo..',
    '..oodddoodddoo..',
    '.oduwuussuuuddo.',
    '.ouwwuswwsuuudo.',
    'oduwuswwwusuuudo',
    'oduuswuuuusuuudo',
    'oduddsuuusuddubo',
    'odudddsusuddubo.',
    '.obudddsdddbbbo.',
    '.obbuddddbbbbo..',
    '..obbbdddbbbo...',
    '...oobboobboo...',
    '.....oo..oo.....'
  ];
  const palette = { o: 0x112947, b: 0x195c94, d: 0x20a5ce, u: 0x43eee7, s: 0x96fff1, w: 0xffffff,
    t: 0x754328, h: 0xe89841, g: 0x3ea946, l: 0x9cea43 };
  const word = value => { const b = Buffer.alloc(4); b.writeUInt32BE(value); return b; };
  const chunk = (name, data) => {
    const payload = Buffer.concat([Buffer.from(name), data]);
    return Buffer.concat([word(data.length), payload, word(crc32(payload))]);
  };
  const scan = Buffer.alloc(65 * 16);
  for (const [y, row] of rows.entries()) {
    if (row.length !== 16) throw Error('apple width');
    for (const [x, key] of [...row].entries()) {
      if (key === '.') continue;
      if (!palette[key]) throw Error('apple palette');
      scan.writeUInt32BE(palette[key] * 256 + 255, 65 * y + 1 + 4 * x);
    }
  }
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', Buffer.concat([word(16), word(16), Buffer.from([8, 6, 0, 0, 0])])),
    chunk('IDAT', deflateSync(scan)), chunk('IEND', Buffer.alloc(0))]);
}

export function food(kind) {
  const legacy = kind === 'legacy' || kind === 'baseline';
  const components = {
    'minecraft:icon': legacy ? 'aw_morsel' : { textures: { default: 'aw_morsel' } },
    'minecraft:display_name': { value: kind === 'apple' ? 'Diamond Apple' : 'Control ' + kind },
    'minecraft:max_stack_size': 16,
    'minecraft:use_animation': 'eat',
    'minecraft:food': {
      nutrition: 2, saturation_modifier: legacy ? 'normal' : 0.6, can_always_eat: kind !== 'limited'
    }
  };
  const item = { description: { identifier: 'aw:morsel_' + kind }, components };
  if (legacy) {
    components['minecraft:use_duration'] = 1.6;
  } else {
    components['minecraft:use_modifiers'] = { use_duration: 1.6, movement_modifier: 0.35 };
    if (kind === 'bowl') components['minecraft:food'].using_converts_to = 'minecraft:bowl';
    if (['apple', 'bowl', 'limited'].includes(kind)) components['aw:morsel_finish'] = {};
  }
  if (['legacy', 'port', 'key'].includes(kind))
    components['minecraft:food'].on_consume = { event: 'aw:old', target: 'self' };
  if (['legacy', 'port', 'event'].includes(kind))
    item.events = { 'aw:old': { run_command: { command: ['tag @s add aw_morsel_old'] } } };
  return { format_version: legacy ? '1.16.100' : '1.26.70', 'minecraft:item': item };
}

const controls = ['lab', 'legacy', 'migrate', 'example'];

export function files(demo = false, control = 'lab') {
  if (!controls.includes(control) || (demo && control !== 'lab')) throw Error('Invalid control');
  const example = control === 'example';
  const entry = demo ? 'morsel.js' : example ? 'morsel-pad.js' : 'morsel-lab.js';
  const { put, entries } = makeRange('Morsel', entry);
  for (const key of Object.keys(entries)) if (key.startsWith(rp) &&
    ![rp + 'manifest.json', rp + 'textures/aw/morsel.png'].includes(key)) delete entries[key];
  for (const path of [bp + 'manifest.json', rp + 'manifest.json']) {
    const manifest = JSON.parse(entries[path]);
    manifest.header.description = 'Watch the diamond apple sparkle when you finish eating.';
    put(path, manifest);
  }
  if (example) {
    const doc = readFileSync(new URL('../../src/examples/Morsel.mdx', import.meta.url), 'utf8').replaceAll('\r', '');
    const body = doc.split('\x60\x60\x60').find(part => part.startsWith('js\n'));
    if (!body) throw Error('Missing Morsel example');
    put(bp + 'scripts/' + entry, Buffer.from(body.slice(3)));
  } else {
    put(bp + 'scripts/' + entry, readFileSync(new URL(entry, import.meta.url)));
  }
  put(rp + 'textures/items/aw_morsel.png', apple());
  put(rp + 'textures/item_texture.json', { resource_pack_name: 'morsel', texture_name: 'atlas.items',
    texture_data: { aw_morsel: { textures: 'textures/items/aw_morsel' } } });
  const kinds = demo || example ? ['apple'] : ['apple', 'plain', 'bowl', 'limited'];
  if (control === 'legacy') kinds.push('baseline', 'legacy');
  if (control === 'migrate') kinds.push('key', 'event', 'port');
  for (const kind of kinds) put(bp + 'items/' + kind + '.json', food(kind));
  const sample = marks(true)[rp + 'particles/aftermark_actor.particle.json'];
  const effect = JSON.parse(sample.toString().replaceAll('aw/aftermark', 'aw/morsel'));
  effect.particle_effect.description.identifier = 'aw:morsel_sparkle';
  const comps = effect.particle_effect.components;
  comps['minecraft:particle_appearance_billboard'].uv.uv[1] = 3 * 32;
  comps['minecraft:particle_lifetime_expression'].max_lifetime = 1.3;
  put(rp + 'particles/morsel_sparkle.particle.json', effect);
  return entries;
}

export function generate(out, demo = false, control = 'lab') {
  exportRange(files(demo, control), 'Morsel', out, demo);
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  if (!process.argv[2] || ![undefined, ...controls, 'demo'].includes(process.argv[3]) || process.argv.length > 4)
    throw Error('Use morsel.mjs new-folder [lab|legacy|migrate|example] or Morsel.mcaddon demo');
  generate(process.argv[2], process.argv[3] === 'demo', process.argv[3] === 'demo' ? 'lab' : process.argv[3]);
}
