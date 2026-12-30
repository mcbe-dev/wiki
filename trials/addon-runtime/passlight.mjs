import { randomUUID } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { zipSync } from 'fflate';
import { files as shutterFiles, projectile } from './shutter.mjs';

const version = [1, 0, 0];
const bp = 'behavior_packs/probe/';
const rp = 'resource_packs/probe/';
const header = side => ({
  name: 'Passlight ' + side, description: 'Watch a projectile cross a tagged player.',
  uuid: randomUUID(), min_engine_version: [1, 26, 70], version
});
export const shots = {
  bolt: {}, other: {}, arrow: { runtime: 'arrow' }, single: { multiple: false },
  strict: { strict: true }, remove: { remove: true }, ignore: { ignore: ['minecraft:player'] },
  raw: { stick: false }, singlearrow: { runtime: 'arrow', multiple: false },
  arrowremove: { runtime: 'arrow', remove: true }, arrowstrict: { runtime: 'arrow', strict: true },
  arrowignore: { runtime: 'arrow', ignore: ['minecraft:player'] }, arrowraw: { runtime: 'arrow', stick: false }
};
const id = kind => 'aw:passlight_' + kind;

export function actor(kind) {
  const shot = shots[kind];
  const description = { identifier: id(kind), is_spawnable: false, is_summonable: true };
  if (shot?.runtime) description.runtime_identifier = 'minecraft:' + shot.runtime;
  const components = {
    'minecraft:type_family': { family: ['aw_passlight_' + (shot ? 'shot' : kind)] },
    'minecraft:collision_box': shot ? { width: 0.16, height: 0.16 } : { width: 1, height: 2 },
    'minecraft:health': { value: 40, max: 40 },
    'minecraft:physics': { has_gravity: !shot }, 'minecraft:transient': {}
  };
  if (shot) {
    const data = projectile({ multiple: true, destroy: true, stick: true, ...shot });
    data.on_hit.impact_damage.damage = { min: 1, max: 1 };
    components['minecraft:projectile'] = data;
    components['minecraft:timer'] = { looping: false, time: { min: 3, max: 3 },
      time_down_event: { event: 'aw:passlight_end', target: 'self' } };
  }
  const entity = { description, components };
  if (shot) {
    entity.component_groups = { 'aw:passlight_gone': { 'minecraft:instant_despawn': {} } };
    entity.events = { 'aw:passlight_end': { add: { component_groups: ['aw:passlight_gone'] } } };
  }
  return { format_version: '1.26.70', 'minecraft:entity': entity };
}

export function files(lab) {
  const entries = {};
  const file = (path, data) => {
    entries[path] = Buffer.isBuffer(data) ? data : Buffer.from(JSON.stringify(data, null, 2) + '\n');
  };
  const b = header('BP'), r = header('RP');
  const entry = lab ? 'passlight-lab.js' : 'passlight.js';
  file(bp + 'manifest.json', {
    format_version: 2, header: b, modules: [
      { type: 'data', uuid: randomUUID(), version },
      { type: 'script', language: 'javascript', entry: 'scripts/' + entry, uuid: randomUUID(), version }
    ], dependencies: [{ uuid: r.uuid, version }, { module_name: '@minecraft/server', version: '2.12.0' }]
  });
  file(rp + 'manifest.json', { format_version: 2, header: r, modules: [{ type: 'resources', uuid: randomUUID(), version }] });
  file('world_behavior_packs.json', [{ pack_id: b.uuid, version }]);
  file('world_resource_packs.json', [{ pack_id: r.uuid, version }]);
  for (const script of ['passlight-filter.js', entry])
    file(bp + 'scripts/' + script, readFileSync(new URL(script, import.meta.url)));

  // Reuse only the painted targets and mesh assets. Keep all identifiers distinct.
  const assets = shutterFiles(false);
  for (const key of ['shutter', 'shutter_hit'])
    file(rp + 'textures/aw/' + key.replace('shutter', 'passlight') + '.png', assets[rp + 'textures/aw/' + key + '.png']);
  const renamed = p => JSON.parse(assets[rp + p].toString().replaceAll('aw_sg', 'aw_passlight').replaceAll('shutter', 'passlight'));
  for (const shape of ['mark', 'teal', 'bolt'])
    file(rp + 'models/entity/passlight_' + shape + '.geo.json', renamed('models/entity/' + shape + '.geo.json'));
  const rc = renamed('render_controllers/shutter.json');
  rc.render_controllers['controller.render.aw_passlight'].textures = ['query.health < 40 ? Texture.hit : Texture.base'];
  file(rp + 'render_controllers/passlight.json', rc);
  for (const kind of ['mark', 'gun', ...(lab ? Object.keys(shots) : ['bolt'])]) {
    const model = { mark: 'target', gun: 'allyStick' }[kind] ?? 'stickArrow';
    const visual = renamed('entity/' + model + '.entity.json');
    visual['minecraft:client_entity'].description.identifier = id(kind);
    file(bp + 'entities/passlight_' + kind + '.json', actor(kind));
    file(rp + 'entity/passlight_' + kind + '.entity.json', visual);
  }
  return entries;
}

export function generate(out, demo = false) {
  const entries = files(!demo);
  if (demo) {
    const archive = {};
    for (const [side, prefix] of [['BP', bp], ['RP', rp]]) {
      const pack = Object.fromEntries(Object.entries(entries).filter(([key]) => key.startsWith(prefix))
        .map(([key, data]) => [key.slice(prefix.length), data]));
      archive['Passlight-' + side + '.mcpack'] = zipSync(pack);
    }
    writeFileSync(out, zipSync(archive), { flag: 'wx' });
    return;
  }
  mkdirSync(out);
  for (const [path, data] of Object.entries(entries)) {
    const dest = join(out, path);
    mkdirSync(dirname(dest), { recursive: true });
    writeFileSync(dest, data, { flag: 'wx' });
  }
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  if (!process.argv[2] || (process.argv[3] && process.argv[3] !== '--demo') || process.argv.length > 4)
    throw Error('Use passlight.mjs new-folder or passlight.mjs Passlight.mcaddon --demo');
  generate(process.argv[2], process.argv[3] === '--demo');
}
