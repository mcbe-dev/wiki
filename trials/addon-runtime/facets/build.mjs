import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { zipSync } from 'fflate';
import { harden } from './harden.mjs';
import { crc32, deflateSync } from 'node:zlib';

// A 16x16 PNG, either a single color or four equal vertical bands for baked face contrast.
function stripes(...colors) {
  const scanlines = Buffer.alloc(16 * 65);
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const color = colors[Math.floor(x * colors.length / 16)];
    scanlines.writeUInt32BE(parseInt(color + 'ff', 16), y * 65 + x * 4 + 1);
  }
  const word = n => {
    const data = Buffer.alloc(4);
    data.writeUInt32BE(n);
    return data;
  };
  function chunk(type, data) {
    const body = Buffer.concat([Buffer.from(type), data]);
    return Buffer.concat([word(data.length), body, word(crc32(body))]);
  }
  return Buffer.concat([Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([word(16), word(16), Buffer.from([8, 6, 0, 0, 0])])),
    chunk('IDAT', deflateSync(scanlines)), chunk('IEND', Buffer.alloc(0))]);
}

const version = [1, 0, 0];
const manifest = (type, uuid, moduleId) => ({
  format_version: 2,
  header: { name: 'Facets ' + type, description: 'Face normals on a plain box', version, uuid, min_engine_version: [1, 26, 70] },
  modules: [{ type, uuid: moduleId, version }],
});
const rp = manifest('resources', 'b64525a9-6dbe-494a-80c3-c6efcfa676d5', '991d286f-309e-4fe4-91ab-0135e5b8c684');
const bp = manifest('data', '0ee91d48-e22a-4853-a58f-466bf24239c7', '0966c79e-5558-4247-a075-ac69f8e3269e');
bp.dependencies = [{ uuid: rp.header.uuid, version }];

export const variants = [
  'cube', 'smooth', 'flat', 'split', 'up', 'reverse', 'inward', 'triangles', 'tri3', 'paint',
  'tilt_cube', 'tilt_mesh', 'tilt_back', 'tilt_stale',
];

export function geometry(kind) {
  if (!variants.includes(kind)) throw Error('Unknown variant');
  const description = {
    identifier: 'geometry.facet.' + kind, texture_width: 128, texture_height: 64,
    visible_bounds_width: 5, visible_bounds_height: 5, visible_bounds_offset: [0, 1, 0],
  };
  const bone = { name: 'body', pivot: [0, 0, 0] };
  const model = { format_version: '1.12.0', 'minecraft:geometry': [{ description, bones: [bone] }] };
  if (kind === 'cube' || kind === 'tilt_cube') {
    bone.cubes = [{ origin: [-16, 0, -16], size: [32, 32, 32], uv: [0, 0] }];
    if (kind === 'tilt_cube') Object.assign(bone.cubes[0], { pivot: [0, 16, 0], rotation: [0, 0, 30] });
    return model;
  }
  const positions = [0, 32].flatMap(y => [[-16, y, -16], [16, y, -16], [16, y, 16], [-16, y, 16]]);
  const normals = positions.map(([x, y, z]) => [x, y - 16, z].map(n => Math.sign(n) / Math.sqrt(3)));
  const faces = [[0, 4, 5, 1], [3, 2, 6, 7], [0, 3, 7, 4], [1, 5, 6, 2], [4, 7, 6, 5], [0, 1, 2, 3]];
  const polys = faces.map(face => face.map((p, uv) => [p, p, uv]));
  const mesh = bone.poly_mesh = { normalized_uvs: true, positions, normals, uvs: [[0, 0], [0, 1], [1, 1], [1, 0]], polys };
  if (kind === 'split') {
    mesh.positions = polys.flat().map(([p], i) => {
      polys[Math.floor(i / 4)][i % 4][0] = i;
      return positions[p];
    });
  }
  if (kind === 'up') mesh.normals = normals.map(() => [0, 1, 0]);
  if (kind === 'triangles' || kind === 'tri3') {
    mesh.polys = polys.flatMap(([a, b, c, d]) => [[a, b, c], [[...a], [...c], d]]);
  }
  if (kind.startsWith('tilt_')) {
    const angle = Math.PI / 6 * (kind === 'tilt_back' ? -1 : 1);
    const cos = Math.cos(angle), sin = Math.sin(angle);
    mesh.positions = positions.map(([x, y, z]) =>
      [x * cos - (y - 16) * sin, 16 + x * sin + (y - 16) * cos, z]);
    const result = harden(model);
    if (kind === 'tilt_stale') {
      result['minecraft:geometry'][0].bones[0].poly_mesh.normals = geometry('flat')['minecraft:geometry'][0].bones[0].poly_mesh.normals;
    }
    return result;
  }
  if (['flat', 'inward', 'reverse', 'triangles', 'tri3', 'paint'].includes(kind)) {
    const result = harden(model);
    const flat = result['minecraft:geometry'][0].bones[0].poly_mesh;
    if (kind === 'tri3') for (const face of flat.polys) face.pop(); // Negative control only.
    if (kind === 'inward') flat.normals = flat.normals.map(v => v.map(n => -n));
    if (kind === 'reverse') for (const face of flat.polys) face.reverse();
    if (kind === 'paint') {
      flat.uvs = [0, 1, 2, 3].flatMap(i => mesh.uvs.map(([u, v]) => [(i + 0.25 + 0.5 * u) / 4, v]));
      flat.polys.forEach((face, i) => {
        for (const corner of face) corner[2] += 4 * [1, 1, 2, 2, 0, 3][i];
      });
    }
    return result;
  }
  return model;
}

export function build(out) {
  mkdirSync(out);
  const files = {};
  function write(name, object) {
    const bytes = object instanceof Uint8Array ? object : Buffer.from(JSON.stringify(object, null, 2) + '\n');
    const path = join(out, name);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, bytes, { flag: 'wx' });
    return bytes;
  }
  const behavior = (name, data) => { files['BP/' + name] = write('behavior_packs/facets/' + name, data); };
  const resource = (name, data) => { files['RP/' + name] = write('resource_packs/facets/' + name, data); };
  for (const [kind, pack] of [['behavior', bp], ['resource', rp]]) {
    write('world_' + kind + '_packs.json', [{ pack_id: pack.header.uuid, version }]);
  }
  behavior('manifest.json', bp);
  resource('manifest.json', rp);
  resource('textures/entity/facets.png', stripes('64d8ca'));
  resource('textures/entity/facets_paint.png', stripes('b5f4df', '64d8ca', '329699', '214955'));
  resource('materials/entity.material', { materials: {
    version: '1.0.0',
    'facet_plus:entity_alphatest': { '+defines': ['FANCY'] },
    'facet_minus:entity_alphatest': { '-defines': ['FANCY'] },
  } });
  const probe = { neither: '52d540', deferred: 'ff8619', fancy: 'b34def', both: 'ffffff' };
  const swatches = {};
  for (const [key, color] of Object.entries(probe)) {
    swatches[key] = 'textures/entity/facets_' + key;
    resource(swatches[key] + '.png', stripes(color));
  }
  resource('render_controllers/facet.json', { format_version: '1.8.0', render_controllers: {
    'controller.render.facet.mode': {
      arrays: { textures: { 'Array.mode': Object.keys(probe).map(k => 'Texture.' + k) } },
      geometry: 'Geometry.default', materials: [{ '*': 'Material.default' }],
      textures: ["Array.mode[q.graphics_mode_is_any('deferred') + 2 * q.graphics_mode_is_any('fancy')]"],
    },
  } });
  function entity(name, shape, material) {
    const identifier = 'facet:' + name;
    behavior('entities/' + name + '.json', { format_version: '1.21.90', 'minecraft:entity': {
      description: { identifier, is_spawnable: false, is_summonable: true },
      components: {
        'minecraft:physics': { has_gravity: false, has_collision: false },
        'minecraft:collision_box': { width: 0.1, height: 0.1 }, 'minecraft:persistent': {},
      },
    } });
    resource('entity/' + name + '.entity.json', { format_version: '1.10.0', 'minecraft:client_entity': {
      description: {
        identifier, materials: { default: material },
        textures: name === 'mode' ? swatches : { default: 'textures/entity/facets' + (shape === 'paint' ? '_paint' : '') },
        geometry: { default: 'geometry.facet.' + shape },
        render_controllers: [name === 'mode' ? 'controller.render.facet.mode' : 'controller.render.default'],
      },
    } });
  }
  entity('mode', 'cube', 'entity_alphatest');
  for (const name of variants) {
    resource('models/entity/' + name + '.geo.json', geometry(name));
    entity('plus_' + name, name, 'facet_plus');
    if (['cube', 'smooth', 'flat', 'paint'].includes(name)) entity(name, name, 'entity_alphatest');
    if (['cube', 'smooth', 'flat'].includes(name)) entity('minus_' + name, name, 'facet_minus');
  }
  write('facets.mcaddon', zipSync(files));
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  if (process.argv.length !== 3) throw Error('Usage: node build.mjs <new-folder>');
  build(process.argv[2]);
}
