import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { zipSync } from 'fflate';
import { badge, crystal, png } from './art.mjs';
import { demos, effect, inks, layer, levels, matrix, ramp, samples } from './probes.mjs';
import { routes } from './paths.mjs';

const version = [1, 0, 0];
function manifest(role, uuid, modules) {
  return { format_version: 2, header: { name: 'Lumen ' + role, description: 'Crystal light comparison',
    uuid, version, min_engine_version: [1, 26, 70] }, modules: modules.map(m => ({ ...m, version })) };
}

function indicator(bp, rp) {
  const identifier = 'lumen:indicator';
  bp('entities/indicator.json', { format_version: '1.26.70', 'minecraft:entity': {
    description: { identifier, is_summonable: true, is_spawnable: false }, components: {
      'minecraft:collision_box': { width: 0.1, height: 0.1 },
      'minecraft:physics': { has_collision: false, has_gravity: false }, 'minecraft:persistent': {},
    },
  } });
  const labels = ['neither', 'deferred', 'fancy', 'both'];
  const textures = {};
  for (const name of labels) {
    textures[name] = 'textures/entity/lumen_' + name;
    rp(textures[name] + '.png', badge(name));
  }
  rp('entity/indicator.entity.json', { format_version: '1.10.0', 'minecraft:client_entity': {
    description: { identifier, materials: { default: 'entity_alphatest' }, textures,
      geometry: { default: 'geometry.lumen.indicator' }, render_controllers: ['controller.render.lumen.indicator'] },
  } });
  rp('render_controllers/indicator.json', { format_version: '1.8.0', render_controllers: {
    'controller.render.lumen.indicator': {
      arrays: { textures: { 'Array.mode': labels.map(key => 'Texture.' + key) } },
      geometry: 'Geometry.default', materials: [{ '*': 'Material.default' }],
      textures: ["Array.mode[q.graphics_mode_is_any('deferred') + 2 * q.graphics_mode_is_any('fancy')]"],
    },
  } });
  const uv = Object.fromEntries(['north', 'east', 'south', 'west', 'up', 'down'].map(face =>
    [face, { uv: [0, 0], uv_size: [16, 16] }]));
  rp('models/entity/indicator.geo.json', { format_version: '1.12.0', 'minecraft:geometry': [{
    description: { identifier: 'geometry.lumen.indicator', texture_width: 16, texture_height: 16,
      visible_bounds_width: 4, visible_bounds_height: 4, visible_bounds_offset: [0, 1, 0] },
    bones: [{ name: 'panel', cubes: [{ origin: [-12, 0, -1], size: [24, 24, 2], uv }] }],
  }] });
}

function tiles(bp, rp) {
  const terrain = {}, blocks = { format_version: '1.19.30' };
  for (const name of ['zero', 'hot']) {
    const id = 'lumen:' + name, key = 'lumen_' + name;
    blocks[id] = { sound: 'metal' };
    bp('blocks/' + name + '.json', { format_version: '1.26.70', 'minecraft:block': {
      description: { identifier: id }, components: {
        'minecraft:light_emission': 0,
        'minecraft:geometry': 'minecraft:geometry.full_block',
        'minecraft:material_instances': { '*': { texture: key, render_method: 'opaque' } },
      },
    } });
    const path = 'textures/blocks/' + key;
    terrain[key] = { textures: path };
    rp(path + '.png', crystal(false, true));
    rp(path + '.texture_set.json', layer(key, inks[name]));
  }
  rp('blocks.json', blocks);
  rp('textures/terrain_texture.json', { resource_pack_name: 'lumen', texture_name: 'atlas.terrain', texture_data: terrain });
}

export function build(stage, out) {
  if (!['room', 'sparks', 'paths', 'noflag'].includes(stage)) throw Error('Choose room, sparks, paths or noflag');
  const lab = stage !== 'sparks';
  mkdirSync(out);
  const files = {};
  function write(relative, data) {
    const path = join(out, relative);
    mkdirSync(dirname(path), { recursive: true });
    const bytes = data instanceof Uint8Array ? data : Buffer.from(typeof data === 'string' ? data : JSON.stringify(data, null, 2) + '\n');
    writeFileSync(path, bytes, { flag: 'wx' });
    return bytes;
  }
  const bp = (file, data) => { files['BP/' + file] = write('behavior_packs/lumen/' + file, data); };
  const rp = (file, data) => { files[(lab ? 'RP/' : '') + file] = write('resource_packs/lumen/' + file, data); };
  const resource = manifest(lab ? 'room RP' : 'sparks', lab ? '2c9eed78-5a0e-4e59-9328-045fd87d3659' :
    'e2e9005b-4c41-419d-9dba-1b82d6af494b', [
    { type: 'resources', uuid: lab ? '850d9e6b-2b0c-4d40-ad45-0e9f6cb62288' : '65af1685-93de-4bfc-8b3e-3448333bda3d' },
  ]);
  if (stage !== 'noflag') resource.capabilities = ['pbr'];
  rp('manifest.json', resource);
  write('world_resource_packs.json', [{ pack_id: resource.header.uuid, version }]);
  const layers = { ...inks, halo: inks.hot };
  if (lab) {
    const behavior = manifest('room BP', 'f28a3fff-c088-4945-b386-e957a98bd416', [
      { type: 'data', uuid: '6a1aecc0-0aff-4075-bf35-d02f4bb2c0fd' },
      { type: 'script', language: 'javascript', entry: 'scripts/main.js', uuid: '70618974-4c3a-4f71-b2b4-c355e32c400f' },
    ]);
    behavior.dependencies = [{ uuid: resource.header.uuid, version }, { module_name: '@minecraft/server', version: '2.12.0' }];
    write('world_behavior_packs.json', [{ pack_id: behavior.header.uuid, version }]);
    bp('manifest.json', behavior);
    bp('scripts/main.js', readFileSync(new URL('main.js', import.meta.url)));
    const tables = { matrix: stage === 'paths' ? routes(rp) : matrix, ramp, demos: Object.keys(demos) };
    bp('scripts/chart.js', 'export const chart = ' + JSON.stringify(tables) + ';\n');
    indicator(bp, rp);
    tiles(bp, rp);
    for (const n of levels) layers['g' + n] = [0, n, 0];
    for (const [key, data] of Object.entries(samples())) rp('particles/' + key + '.json', data);
  } else {
    write('world_behavior_packs.json', []);
    for (const [id, [material, name, light, count]] of Object.entries(demos)) {
      rp('particles/' + id + '.json', effect(id, material, name, light, 1.15, count));
    }
  }
  for (const [ink, mer] of Object.entries(layers)) {
    if (!lab && !Object.values(demos).some(([, name]) => name === ink)) continue;
    const color = 'lumen_' + ink, path = 'textures/particle/' + color;
    rp(path + '.png', crystal(ink === 'halo'));
    if (mer != null) rp(path + '.texture_set.json', layer(color, mer));
    if (typeof mer === 'string') rp('textures/particle/' + mer + '.png', png(32, () => inks.hot, 3));
  }
  write('lumen-' + stage + (lab ? '.mcaddon' : '.mcpack'), zipSync(files));
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  if (process.argv.length !== 4) throw Error('Usage: node build.mjs <room|sparks|paths|noflag> <new-folder>');
  build(process.argv[2], process.argv[3]);
}
