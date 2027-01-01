import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { png } from '../r161-190/art.mjs';
import { bp, rp, exportRange } from './aftermark.mjs';
import { faces, pipe } from './elbow-repair.mjs';

const palette = { body: [24, 101, 128], rim: [241, 151, 47], tube: [65, 217, 211], inset: [11, 49, 74] };
const mapping = (make) => Object.fromEntries(faces.map(([key]) => [key, make(key)]));
function cube(center, size, material_instance) {
  const origin = center.map((v, i) => v - size[i] / 2);
  const uv = mapping(() => ({ uv: [0, 0], uv_size: [16, 16], material_instance }));
  return { origin, size, uv };
}
function geometry() {
  const bones = [{ name: 'joint', pivot: [0, 8, 0], cubes: [
    cube([0, 8, 0], [9, 9, 9], 'body'), cube([0, 8, 0], [6, 9.5, 6], 'rim'),
    cube([0, 8, 0], [9.5, 6, 6], 'rim'), cube([0, 8, 0], [6, 6, 9.5], 'rim')
  ] }];
  for (const [name, x, y, z] of faces) {
    const axis = [-x, y, z];
    const leg = (d, width, length, material) => cube(
      axis.map((v, i) => v * d + (i === 1 ? 8 : 0)),
      axis.map(v => v ? length : width), material);
    bones.push({ name, pivot: [0, 8, 0], cubes: [
      leg(6.25, 5.5, 3.5, 'tube'), leg(5.28, 7, 0.94, 'inset'), leg(5.97, 6.5, 0.44, 'rim')
    ] });
  }
  return { format_version: '1.21.0', 'minecraft:geometry': [{
    description: { identifier: 'geometry.aw_elbow', texture_width: 16, texture_height: 16 }, bones
  }] };
}

export function files(demo = false) {
  const entries = {}, version = [1, 0, 0];
  const put = (name, data) => {
    entries[name] = Buffer.isBuffer(data) ? data : Buffer.from(
      typeof data === 'string' ? data : JSON.stringify(data, null, 2) + '\n');
  };
  const entry = demo ? 'elbow.js' : 'elbow-lab.js';
  const manifest = type => ({ format_version: 2, header: {
    name: 'Elbow ' + (demo ? '' : 'Lab ') + (type === 'data' ? 'BP' : 'RP'),
    description: 'Rebuild six pipe faces after rotating a structure.',
    uuid: randomUUID(), version, min_engine_version: [1, 26, 70]
  }, modules: [{ type, uuid: randomUUID(), version }] });
  const b = manifest('data'), r = manifest('resources');
  b.modules.push({ type: 'script', uuid: randomUUID(), version, entry: 'scripts/' + entry, language: 'javascript' });
  b.dependencies = [{ uuid: r.header.uuid, version }, { module_name: '@minecraft/server', version: '2.12.0' }];
  for (const [prefix, m] of [[bp, b], [rp, r]]) {
    put(prefix + 'manifest.json', m);
    put('world_' + prefix.split('/')[0] + '.json', [{ pack_id: m.header.uuid, version }]);
  }
  put(bp + 'scripts/elbow-repair.js', readFileSync(new URL('./elbow-repair.mjs', import.meta.url)));
  for (const name of [entry, 'elbow-shape.js'])
    put(bp + 'scripts/' + name, readFileSync(new URL('./' + name, import.meta.url)));
  const terrain = { resource_pack_name: 'elbow', texture_name: 'atlas.terrain', padding: 8,
    num_mip_levels: 4, texture_data: {} };
  const materials = { '*': { texture: 'aw_elbow_body', render_method: 'opaque' } };
  for (const [name, color] of Object.entries(palette)) {
    const key = 'aw_elbow_' + name;
    materials[name] = { texture: key, render_method: 'opaque' };
    terrain.texture_data[key] = { textures: 'textures/blocks/' + key };
    put(rp + 'textures/blocks/' + key + '.png', png(16, 16, (x, y) => {
      const light = x === 0 || y === 0 ? 1.1 : x === 15 || y === 15 ? 0.76 : 1;
      return color.map(v => Math.min(255, Math.round(v * light)));
    }));
  }
  put(rp + 'textures/terrain_texture.json', terrain);
  put(rp + 'models/blocks/elbow.geo.json', geometry());
  put(rp + 'texts/languages.json', ['en_US', 'ko_KR']);
  for (const [language, name] of [['en_US', 'Elbow Pipe'], ['ko_KR', '엘보 파이프']])
    put(rp + 'texts/' + language + '.lang', 'tile.' + pipe + '.name=' + name + '\n');
  const states = Object.fromEntries(faces.map(([key]) => ['aw:' + key, [false, true]]));
  const components = {
    'minecraft:geometry': { identifier: 'geometry.aw_elbow',
      bone_visibility: mapping(key => "q.block_state('aw:" + key + "')") },
    'minecraft:material_instances': materials,
    'minecraft:selection_box': { origin: [-5, 3, -5], size: [10, 10, 10] },
    'minecraft:collision_box': false, 'minecraft:light_dampening': 0
  };
  if (!demo) components['aw:elbow_watch'] = {};
  put(bp + 'blocks/elbow.json', { format_version: '1.26.70',
    'minecraft:block': { description: { identifier: pipe, states }, components } });
  return entries;
}

export function generate(out, demo = false) { exportRange(files(demo), 'Elbow', out, demo); }
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  if (!process.argv[2] || ![undefined, 'lab', 'demo'].includes(process.argv[3]) || process.argv.length > 4)
    throw Error('Use elbow.mjs new-folder [lab] or Elbow.mcaddon demo');
  generate(process.argv[2], process.argv[3] === 'demo');
}
