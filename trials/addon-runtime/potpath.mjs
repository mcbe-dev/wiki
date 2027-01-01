import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { bp, rp, exportRange, makeRange } from './aftermark.mjs';

export const names = {
  pot: 'flower_pot', brew: 'brewing_stand', vat: 'cauldron', bin: 'hopper',
  cake: 'cake', rock: 'gold_block', flat: 'smooth_stone_slab', wall: 'bookshelf'
};
export const requested = ['flower_pot', 'brewing_stand', 'cauldron', 'hopper'];
export function goal(list, spec = {}) {
  return { priority: 6, speed_multiplier: 1, search_range: 16, search_height: 3, tick_interval: 1,
    goal_radius: spec.radius ?? 1.5, target_selection_method: 'nearest',
    target_offset: spec.offset ?? [0, 0.5, 0], target_blocks: list,
    ...(spec.filter ? { target_block_filters: spec.filter } : {}),
    on_reach: [{ event: 'tp:sit_in_pot', target: 'self' }] };
}

export function seeker(list, spec = {}) {
  const find = 'tp:seek_pot', land = 'aw:potpath_land';
  return { format_version: spec.version ?? '1.26.70', 'minecraft:entity': {
    description: { is_spawnable: false, is_summonable: true },
    components: {
      'minecraft:type_family': { family: ['aw_potpath'] }, 'minecraft:persistent': {},
      'minecraft:collision_box': { width: spec.width ?? 0.55, height: 0.65 },
      'minecraft:movement': { value: 0.22 }, 'minecraft:movement.basic': {},
      'minecraft:navigation.walk': { avoid_water: true }, 'minecraft:jump.static': {},
      'minecraft:physics': { has_collision: true, has_gravity: true },
      'minecraft:health': { value: 12, max: 12 }, 'minecraft:variant': { value: 0 }
    },
    component_groups: {
      [find]: { 'minecraft:behavior.move_to_block': goal(list, spec) },
      [land]: { 'minecraft:variant': { value: 1 } }
    },
    events: {
      'minecraft:entity_spawned': { add: { component_groups: [find] } },
      'tp:sit_in_pot': { remove: { component_groups: [find] }, add: { component_groups: [land] } }
    }
  } };
}

function model(key, trim) {
  const cubes = [];
  const box = (x, y, z, w, h, d, i) => cubes.push({ origin: [x, y, z], size: [w, h, d], uv: [0, i * 32] });
  box(-4, 1, -3, 8, 6, 7, 0);
  box(-4.2, 2, -2, 8.4, 5.1, 4, trim);
  box(-3.5, 3, 3.6, 7, 3, 1, trim);
  box(-3.5, 2, -5, 7, 6, 3, trim);
  for (const x of [-3, 1]) {
    box(x, 3, -5.3, 2, 3, 1, 0);
    box(x, 5, -5.5, 1, 1, 1, 7);
    box(x, 0, -3, 2, 1.5, 5, 0);
    box(x, 7, -4, 1, 2, 1, 0);
    box(x - 0.5, 9, -4.5, 2, 1, 2, 7);
  }
  box(-5, 7.2, -1.5, 4.5, 1, 5, 7);
  box(0.5, 7.2, -1.5, 4.5, 1, 5, 7);
  return { format_version: '1.16.0', 'minecraft:geometry': [{ description: {
    identifier: 'geometry.aw_potpath.' + key, texture_width: 128, texture_height: 256,
    visible_bounds_width: 2, visible_bounds_height: 2, visible_bounds_offset: [0, 0.5, 0]
  }, bones: [{ name: 'root', pivot: [0, 0, 0], cubes }] }] };
}

export function files(demo = false, probe = false) {
  const script = 'potpath-lab.js';
  const { put, id, entries } = makeRange('Potpath', script);
  for (const k of Object.keys(entries)) if (k.startsWith(rp) &&
    ![rp + 'manifest.json', rp + 'textures/aw/potpath.png'].includes(k)) delete entries[k];
  for (const path of [rp + 'manifest.json', bp + 'manifest.json']) {
    const manifest = JSON.parse(entries[path]);
    manifest.header.description = 'Watch a ground beetle seek a block.';
    if (demo && path === bp + 'manifest.json') {
      manifest.modules = manifest.modules.filter(m => m.type !== 'script');
      manifest.dependencies = manifest.dependencies.filter(d => d.uuid);
    }
    put(path, manifest);
  }
  if (!demo) put(bp + 'scripts/' + script, readFileSync(new URL(script, import.meta.url)));
  for (const [key, band] of [['seek', 4], ['found', 3]])
    put(rp + 'models/entity/potpath_' + key + '.geo.json', model(key, band));
  put(rp + 'render_controllers/potpath.json', { format_version: '1.10.0', render_controllers: {
    'controller.render.aw_potpath': { arrays: { geometries: { 'Array.phase': ['Geometry.seek', 'Geometry.found'] } },
      geometry: 'Array.phase[query.variant]', materials: [{ '*': 'Material.default' }], textures: ['Texture.default'] }
  } });
  function actor(key, list, spec = {}) {
    const file = seeker(list, spec);
    const mob = file['minecraft:entity'];
    mob.description.identifier = id(key);
    if (demo) {
      delete mob.components['minecraft:persistent'];
      mob.components['minecraft:transient'] = {};
      mob.components['minecraft:timer'] = { looping: false, time: spec.version === '1.26.0' ? 30 : { min: 30, max: 30 },
        time_down_event: { event: 'aw:retire', target: 'self' } };
      mob.component_groups['aw:gone'] = { 'minecraft:instant_despawn': {} };
      mob.events['aw:retire'] = { add: { component_groups: ['aw:gone'] } };
    }
    put(bp + 'entities/' + key + '.json', file);
    put(rp + 'entity/' + key + '.entity.json', {
      format_version: '1.10.0', 'minecraft:client_entity': { description: {
        identifier: id(key), materials: { default: 'entity_alphatest' }, textures: { default: 'textures/aw/potpath' },
        geometry: { seek: 'geometry.aw_potpath.seek', found: 'geometry.aw_potpath.found' },
        render_controllers: ['controller.render.aw_potpath']
      } }
    });
  }
  if (demo) {
    actor('beetle', requested.map(n => 'tile.minecraft:' + n), { version: '1.26.0' });
    actor('guide', ['minecraft:gold_block'], { offset: [0, 1, 0], radius: 0.75 });
  } else if (probe === 'bridge') {
    for (const [key, name] of Object.entries(names)) {
      const tagged = 'tile.minecraft:' + name;
      for (const [method, version] of Object.entries({ oldtag: '1.21.120', first: '1.26.0',
        before: '1.26.39', after: '1.26.40', modern: '1.26.70' }))
        actor(method + '_' + key, [tagged], { version });
      const legacy = { version: '1.21.120' };
      actor('object_' + key, [{ item: tagged }], legacy);
      actor('plainitem_' + key, [{ item: 'minecraft:' + name }], legacy);
      actor('short_' + key, ['tile.' + name], legacy);
    }
  } else if (probe) {
    const tests = ['tile', 'namespace', 'tagged', 'numeric', 'isblock', 'exact', 'using', 'self'];
    for (const [key, name] of Object.entries(names)) {
      actor('tile_' + key, ['tile.' + name]);
      actor('namespace_' + key, ['minecraft:tile.' + name]);
      actor('tagged_' + key, ['tile.minecraft:' + name]);
      actor('numeric_' + key, [name + ':0']);
      for (const method of tests.slice(4)) {
        const filter = { test: 'is_block', value: method === 'isblock' ? name : 'minecraft:' + name };
        if (method === 'using') filter.subject = 'block';
        if (method === 'self') filter.subject = 'self';
        actor(method + '_' + key, undefined, { filter });
      }
    }
  } else {
    actor('source', requested);
    actor('named', requested.map(n => 'minecraft:' + n));
    actor('legacy', requested, { version: '1.21.120' });
    const tiles = requested.map(n => 'tile.minecraft:' + n);
    actor('list', tiles, { version: '1.26.0' });
    for (const [key, n] of Object.entries(names)) {
      const tile = 'tile.minecraft:' + n;
      for (const [method, version] of Object.entries({ oldtag: '1.21.120', first: '1.26.0', before: '1.26.39' }))
        actor(method + '_' + key, [tile], { version });
      actor('object_' + key, [{ item: tile }], { version: '1.21.120' });
      for (const [method, spec] of Object.entries({
        tiny: { radius: 0.15 }, half: { radius: 0.5 }, feet: { offset: [0, 0, 0], radius: 0.5 },
        push: { offset: [0, 0.5, 1] }, pull: { offset: [0, 0.5, -1] }
      })) actor(method + '_' + key, [tile], { version: '1.26.0', ...spec });
    }
    const markers = {
      marker: [0, 0.5, 0], anchor: [0, 1, 0], step: [0, 1, 1], near: [0, 0.5, 0],
      base: [0, 1, 0], tight: [0, 1, 0], proud: [0, 0.5, 0], shift: [0, 1, 1]
    };
    for (const [k, offset] of Object.entries(markers)) {
      const radius = k === 'tight' ? 0.15 : ['base', 'proud', 'shift'].includes(k) ? 0.75 : 1.5;
      actor(k, ['minecraft:gold_block'], { offset, radius });
    }
    for (const [key, name] of Object.entries(names)) {
      actor('one_' + key, [name]);
      actor('full_' + key, ['minecraft:' + name]);
      actor('old_' + key, [name], { version: '1.21.120' });
      actor('wide_' + key, [name], { radius: 4 });
      actor('zero_' + key, [name], { offset: [0, 0, 0] });
    }
  }
  return entries;
}

export function generate(out, demo = false, probe = false) { exportRange(files(demo, probe), 'Potpath', out, demo); }
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  if (!process.argv[2] || ![undefined, 'lab', 'probe', 'bridge', 'demo'].includes(process.argv[3]) || process.argv.length > 4)
    throw Error('Use potpath.mjs new-folder [lab|probe|bridge] or Potpath.mcaddon demo');
  generate(process.argv[2], process.argv[3] === 'demo', ['probe', 'bridge'].includes(process.argv[3]) && process.argv[3]);
}
