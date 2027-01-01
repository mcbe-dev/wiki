import { randomUUID } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { crc32, deflateSync } from 'node:zlib';
import { zipSync } from 'fflate';

const version = [1, 0, 0];
const bp = 'behavior_packs/probe/', rp = 'resource_packs/probe/';
const id = key => 'aw:leafmask_' + key;
const geo = key => 'geometry.aw_leafmask.' + key;
const rc = key => 'controller.render.aw_leafmask.' + key;
const sides = ['north', 'east', 'south', 'west', 'up', 'down'];
const grass = ['north', 'east', 'up'];
const soil = [0x634637, 0x86593d, 0x966746, 0x704735, 0xaf835c, 0xb09678, 0x76503d];
const leaves = [0x83c348, 0x95da4b, 0x69ae43, 0x52a346, 0x6cbe4e, 0x96cd42, 0x83c845];
const gray = [0xb7b7b7, 0xcad0c9, 0xa9a9a9, 0x8c918b, 0xb4b4b4, 0xdbdbdb, 0xc3c3c3];
const edge = [5, 4, 5, 6, 8, 5, 4, 4, 5, 7, 6, 5, 5, 4, 7, 5];

export function texture(key) {
  const size = key === 'baked' ? 32 : 16;
  const word = n => { const b = Buffer.alloc(4); b.writeUInt32BE(n); return b; };
  const chunk = (name, body) => {
    const data = Buffer.concat([Buffer.from(name), body]);
    return Buffer.concat([word(body.length), data, word(crc32(data))]);
  };
  const stride = size * 4 + 1;
  const rows = Buffer.alloc(size * stride);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const u = x % 16, v = y % 16;
    const role = key === 'baked' ? (y >= 16 ? 'top' : x >= 16 ? 'side' : 'soil') : key;
    const mask = role === 'mask' || role === 'graymask';
    if (mask && v >= edge[u]) continue;
    const turf = role === 'top' || mask || (role === 'side' && v < edge[u]);
    const palette = role === 'graymask' || role === 'gray' ? gray : turf ? leaves : soil;
    const n = (u * 17 + v * 31 + u * v * 13 + (v ^ u) * 5 + (u >> 1) * 3) % palette.length;
    const rgb = v === edge[u] && !turf && role === 'side' ? soil[0] : palette[n];
    rows.writeUInt32BE(rgb * 256 + 255, stride * y + x * 4 + 1);
  }
  return Buffer.concat([Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([word(size), word(size), Buffer.from([8, 6, 0, 0, 0])])),
    chunk('IDAT', deflateSync(rows)), chunk('IEND', Buffer.alloc(0))]);
}

export function model(shape, rig = 'same') {
  const baked = shape === 'baked';
  const selected = shape === 'mask' ? ['north', 'east'] : shape === 'top' ? ['up'] :
    shape === 'soil' ? ['south', 'west', 'down'] : shape === 'side' ? ['north', 'east'] :
      shape === 'open' ? sides.filter(s => s !== 'up') : sides;
  const faces = Object.fromEntries(selected.map(face => {
    const uv = !baked || !grass.includes(face) ? [0, 0] : face === 'up' ? [0, 16] : [16, 0];
    return [face, { uv, uv_size: [16, 16] }];
  }));
  const y = rig === 'same' ? 24 : 0;
  const cube = { origin: [-6, y - 1.5, -6], size: [12, 12, 12], uv: faces };
  if (shape === 'mask') cube.inflate = 0.08;
  const bone = { name: rig === 'same' ? 'head' : 'leaf_crown', pivot: [0, y, 0], cubes: [cube] };
  if (rig !== 'same') bone.binding = rig === 'slot' ? 'q.item_slot_to_bone_name(c.item_slot)' : "'head'";
  const size = baked ? 32 : 16;
  return { format_version: '1.16.0', 'minecraft:geometry': [{
    description: { identifier: geo(shape + '_' + rig), texture_width: size, texture_height: size,
      visible_bounds_width: 4, visible_bounds_height: 5, visible_bounds_offset: [0, 1, 0] },
    bones: [bone]
  }] };
}

export const cases = {
  baked: {}, bound: { rig: 'bound' }, slot: { rig: 'slot' }, armor: { material: 'armor' },
  plain: { base: 'gray' }, overlay: { base: 'gray', tint: 'overlay_color' }, color: { base: 'gray', tint: 'color' },
  blanket: { base: 'soil', tint: 'overlay_color' },
  armplain: { base: 'gray', material: 'armor' },
  armoverlay: { base: 'gray', material: 'armor', tint: 'overlay_color' },
  armcolor: { base: 'gray', material: 'armor', tint: 'color' },
  bare: { base: 'soil' }, split: { layer: 'mask' }, neutral: { layer: 'graymask' },
  paint: { layer: 'graymask', tint: 'overlay_color' }, multiply: { layer: 'graymask', tint: 'color' },
  armsplit: { layer: 'mask', material: 'armor' }, applied: { layer: 'graymask', tint: 'overlay_color', material: 'armor' },
  car: { builtin: 'grass_side_carried' }, raw: { builtin: 'grass_side' }
};
const shade = { r: 0.08, g: 1, b: 0.24, a: 1 };

function manifest(type) {
  return { format_version: 2, header: { name: 'Leafmask ' + type, description: 'Choose grass faces for a headpiece.',
    uuid: randomUUID(), version, min_engine_version: [1, 26, 70] },
    modules: [{ type, uuid: randomUUID(), version }] };
}

export function files(mode = 'lab') {
  if (!['lab', 'demo', 'vanilla', 'match', 'grass'].includes(mode)) throw Error('unknown Leafmask mode');
  const entries = {};
  const put = (name, data) => { entries[name] = Buffer.isBuffer(data) ? data : Buffer.from(JSON.stringify(data, null, 2) + '\n'); };
  const lab = mode === 'lab', only = ['vanilla', 'match', 'grass'].includes(mode);
  const checkSlot = mode === 'grass' || mode === 'demo';
  const r = manifest('resources'), b = manifest('data');
  if (lab) {
    b.modules.push({ type: 'script', language: 'javascript', entry: 'scripts/leafmask-lab.js', uuid: randomUUID(), version });
    b.dependencies = [{ module_name: '@minecraft/server', version: '2.12.0' }];
    put(bp + 'scripts/leafmask-lab.js', readFileSync(new URL('leafmask-lab.js', import.meta.url)));
  }
  if (!only) {
    b.dependencies ??= [];
    b.dependencies.push({ uuid: r.header.uuid, version });
    put(bp + 'manifest.json', b);
  }
  put(rp + 'manifest.json', r);
  put('world_resource_packs.json', [{ pack_id: r.header.uuid, version }]);
  put('world_behavior_packs.json', only ? [] : [{ pack_id: b.header.uuid, version }]);
  const controllers = {};
  const paths = { grass_side_carried: 'textures/blocks/grass_side_carried', grass_side: 'textures/blocks/grass_side',
    grass_carried: 'textures/blocks/grass_carried', dirt: 'textures/blocks/dirt' };
  const keys = lab ? Object.keys(cases) : only ? ['baked'] : ['baked', 'split'];
  for (const key of keys) {
    const { rig = 'same', material = 'entity_alphatest', base, tint, layer, builtin } = cases[key];
    const identifier = only ? 'minecraft:grass_block' : id(key);
    if (!only) put(bp + 'items/leafmask_' + key + '.json', { format_version: '1.26.70', 'minecraft:item': {
      description: { identifier },
      components: { 'minecraft:icon': { textures: { default: 'aw_leafmask' } },
        'minecraft:display_name': { value: 'Leafmask ' + key }, 'minecraft:max_stack_size': 1,
        'minecraft:wearable': { slot: 'slot.armor.head' } }
    } });
    const description = {
      identifier: only && mode !== 'match' ? 'aw:leafmask_grass' : identifier,
      materials: { default: material }, textures: {}, geometry: {}, render_controllers: []
    };
    if (only) description.item = identifier;
    function pass(name, shape, textureKey, color) {
      const g = shape + '_' + rig;
      put(rp + 'models/entity/leafmask_' + g + '.geo.json', model(shape, rig));
      const path = paths[textureKey] ?? 'textures/aw_leafmask/' + textureKey;
      if (!paths[textureKey]) put(rp + path + '.png', texture(textureKey));
      description.geometry[name] = geo(g);
      description.textures[name] = path;
      const controllerId = rc(key + '_' + name);
      description.render_controllers.push(checkSlot ? { [controllerId]: "c.item_slot == 'head'" } : controllerId);
      const controller = { geometry: 'Geometry.' + name, materials: [{ '*': 'Material.default' }],
        textures: ['Texture.' + name] };
      if (color) controller[color] = shade;
      controllers[controllerId] = controller;
    }
    if (layer) {
      pass('base', 'open', 'soil');
      pass('fringe', 'mask', layer, tint);
      pass('cap', 'top', 'top');
    } else if (builtin) {
      pass('base', 'soil', 'dirt');
      pass('sides', 'side', builtin);
      pass('cap', 'top', 'grass_carried');
    } else pass('base', base ? 'full' : 'baked', base ?? 'baked', tint);
    put(rp + 'attachables/leafmask_' + key + '.json',
      { format_version: '1.16.0', 'minecraft:attachable': { description } });
  }
  if (!only) {
    put(rp + 'textures/item_texture.json', { resource_pack_name: 'leafmask', texture_name: 'atlas.items',
      texture_data: { aw_leafmask: { textures: 'textures/aw_leafmask/side' } } });
    put(rp + 'textures/aw_leafmask/side.png', texture('side'));
  }
  put(rp + 'render_controllers/leafmask.json', { format_version: '1.8.0', render_controllers: controllers });
  return entries;
}

export function generate(out, mode) {
  const entries = files(mode);
  const pack = prefix => Object.fromEntries(Object.entries(entries).filter(([key]) => key.startsWith(prefix))
    .map(([key, data]) => [key.slice(prefix.length), data]));
  if (mode === 'grass') {
    writeFileSync(out, zipSync(pack(rp)), { flag: 'wx' });
    return;
  }
  if (mode === 'demo') {
    const archive = {};
    for (const [side, prefix] of [['BP', bp], ['RP', rp]]) {
      archive['Leafmask-' + side + '.mcpack'] = zipSync(pack(prefix));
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
  if (!process.argv[2] || process.argv.length > 4)
    throw Error('Use leafmask.mjs new-folder [lab|vanilla|match], LeafmaskGrass.mcpack grass or Leafmask.mcaddon demo');
  generate(process.argv[2], process.argv[3]);
}
