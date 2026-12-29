import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { zipSync } from 'fflate';
import { blocks, definition, geometry, sets, skin } from './spec.mjs';

const version = [1, 0, 0];
function pack(name, id, type, module) {
  return { format_version: 2, header: { name: 'Riser ' + name, description: 'Water and steps',
    uuid: id, version, min_engine_version: [1, 26, 70] }, modules: [{ type, uuid: module, version }] };
}

export function build(stage, out) {
  if (!['bench', 'step', 'duplicate'].includes(stage)) throw Error('Choose bench, step or duplicate');
  const duplicate = stage === 'duplicate';
  const demo = stage === 'step';
  mkdirSync(out);
  const zip = {};
  function put(file, value) {
    const path = join(out, file);
    mkdirSync(dirname(path), { recursive: true });
    const bytes = value instanceof Uint8Array ? value : Buffer.from(typeof value === 'string' ? value : JSON.stringify(value, null, 2) + '\n');
    writeFileSync(path, bytes, { flag: 'wx' });
    return bytes;
  }
  const bp = (file, data) => { zip['BP/' + file] = put('behavior_packs/riser/' + file, data); };
  const rp = (file, data) => { zip['RP/' + file] = put('resource_packs/riser/' + file, data); };
  const resource = demo
    ? pack(stage + ' RP', '16cb2390-14cf-45f7-9f3f-60a4eb292e98', 'resources', 'c9cc5405-59cb-4a70-8f6d-66df75b84ce1')
    : pack(stage + ' RP', 'd645ef13-966d-47b5-8c19-4b5dc13f59c9', 'resources', '5736004a-f011-4d7d-a9aa-79a82ab26ec7');
  const behavior = demo
    ? pack(stage + ' BP', 'bce2ccb2-9981-4651-a782-ea8858dd73a6', 'data', '32c6b4fb-7a0f-4201-a643-fed12a21d76b')
    : pack(stage + ' BP', '6a91ce49-74a3-4602-bedc-c25b7b46a1cb', 'data', '5cfa463f-8782-4f33-9bf2-f0fbb4bafa4b');
  if (duplicate) {
    resource.header.uuid = 'fac9e0a0-f8c2-4b37-8c52-b22e46da6418';
    resource.modules[0].uuid = 'f1c1734e-a0e5-4548-bc36-a4fccbfc39e1';
    behavior.header.uuid = '7f69ce8a-fa24-4113-8472-bc47bd5184a0';
    behavior.modules[0].uuid = '791037c6-bb2e-4830-84ce-c79d9fbd656d';
  }
  behavior.dependencies = [{ uuid: resource.header.uuid, version }];
  if (!demo) {
    behavior.modules.push({ type: 'script', language: 'javascript', entry: 'scripts/main.js',
      uuid: duplicate ? '9c892aee-b800-4b92-9569-ff62cd8ba695' : '36ea1196-7391-4918-91d7-f07b49b8e83a', version });
    behavior.dependencies.push({ module_name: '@minecraft/server', version: '2.12.0' });
    bp('scripts/main.js', readFileSync(new URL('main.js', import.meta.url)));
    bp('scripts/sets.js', 'export const sets = ' + JSON.stringify(sets) + ';\n');
  }
  rp('texts/languages.json', ['en_US', 'ko_KR']);
  rp('texts/en_US.lang', 'tile.riser:step.name=Amber Step\n');
  rp('texts/ko_KR.lang', 'tile.riser:step.name=호박빛 계단\n');
  const sounds = { format_version: '1.19.30' }, models = [];
  const entries = demo ? { step: blocks.step } : blocks;
  for (const [id, spec] of Object.entries(entries)) {
    // Deliberately malformed control. Never ship this stage as the example pack.
    const rule = duplicate && id === 'clipped' ? { ...spec, stop: [...spec.stop, 'north'] } : spec;
    bp('blocks/' + id + '.json', definition(id, rule));
    models.push(geometry(id, spec));
    sounds['riser:' + id] = { sound: 'wood' };
  }
  bp('manifest.json', behavior);
  rp('manifest.json', resource);
  rp('blocks.json', sounds);
  rp('models/blocks/riser.geo.json', { format_version: '1.12.0', 'minecraft:geometry': models });
  rp('textures/blocks/riser_wood.png', skin());
  rp('textures/terrain_texture.json', { resource_pack_name: 'riser', texture_name: 'atlas.terrain',
    texture_data: { riser_wood: { textures: 'textures/blocks/riser_wood' } } });
  for (const [name, data] of [['resource', resource], ['behavior', behavior]]) {
    put('world_' + name + '_packs.json', [{ pack_id: data.header.uuid, version }]);
  }
  put('riser-' + stage + '.mcaddon', zipSync(zip));
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  if (process.argv.length !== 4) throw Error('Usage: node build.mjs <bench|step|duplicate> <new-folder>');
  build(process.argv[2], process.argv[3]);
}
