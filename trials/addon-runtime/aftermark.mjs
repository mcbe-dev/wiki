import { randomUUID } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { zipSync } from 'fflate';
import { files as range, visual } from './shutter.mjs';

const version = [1, 0, 0];
export const bp = 'behavior_packs/probe/', rp = 'resource_packs/probe/';
const header = name => ({ name, description: 'Single-shot projectile diagnostics', uuid: randomUUID(),
  version, min_engine_version: [1, 26, 70] });
const buffer = data => Buffer.isBuffer(data) ? data : Buffer.from(JSON.stringify(data, null, 2) + '\n');

// The ranges use the same original Shutter target and pellet art, with names local to each pack.
export function makeRange(title, entry) {
  const prefix = title.toLowerCase();
  const b = header(title + ' BP'), r = header(title + ' RP');
  const entries = {};
  const put = (path, data) => { entries[path] = buffer(data); };
  const id = key => 'aw:' + prefix + '_' + key;
  put(bp + 'manifest.json', {
    format_version: 2, header: b, modules: [{ type: 'data', uuid: randomUUID(), version },
      { type: 'script', language: 'javascript', entry: 'scripts/' + entry, uuid: randomUUID(), version }],
    dependencies: [{ uuid: r.uuid, version }, { module_name: '@minecraft/server', version: '2.12.0' }]
  });
  put(rp + 'manifest.json', { format_version: 2, header: r, modules: [{ type: 'resources', uuid: randomUUID(), version }] });
  put('world_behavior_packs.json', [{ pack_id: b.uuid, version }]);
  put('world_resource_packs.json', [{ pack_id: r.uuid, version }]);
  const stock = range(false);
  for (const stem of ['shutter', 'shutter_hit'])
    put(rp + 'textures/aw/' + stem.replace('shutter', prefix) + '.png', stock[rp + 'textures/aw/' + stem + '.png']);
  const convert = data => JSON.parse(JSON.stringify(data).replaceAll('aw_sg', 'aw_' + prefix).replaceAll('aw/shutter', 'aw/' + prefix));
  for (const shape of ['mark', 'bolt'])
    put(rp + 'models/entity/' + prefix + '_' + shape + '.geo.json',
      convert(JSON.parse(stock[rp + 'models/entity/' + shape + '.geo.json'])));
  put(rp + 'render_controllers/' + prefix + '.json', convert(JSON.parse(stock[rp + 'render_controllers/shutter.json'])));
  function actor(key, file, target = false) {
    file['minecraft:entity'].description.identifier = id(key);
    const skin = convert(visual(target ? 'target' : 'plain'));
    skin['minecraft:client_entity'].description.identifier = id(key);
    put(bp + 'entities/' + key + '.json', file);
    put(rp + 'entity/' + key + '.entity.json', skin);
  }
  return { entries, put, actor, id };
}

export function exportRange(entries, name, out, demo) {
  if (demo) {
    const archive = {};
    for (const [side, prefix] of [['BP', bp], ['RP', rp]]) {
      const pack = Object.fromEntries(Object.entries(entries).filter(([k]) => k.startsWith(prefix))
        .map(([key, data]) => [key.slice(prefix.length), data]));
      archive[name + '-' + side + '.mcpack'] = zipSync(pack);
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

export const variants = {
  snow: {}, shoot: { owner: true }, bare: { runtime: false }, normal: { runtime: false, current: true },
  short: { noStick: true }, clean: { noArrow: true }, gone: { remove: true },
  cut: { destroy: true }, fixed: { current: true, isolated: false }, custom: { runtime: false, current: true, isolated: false },
  skip: { noDamage: true }, off: { noEvent: true }, target: { target: true }, both: { target: true, both: true },
  once: { retire: true }, slow: {}, fast: {}, mark: { runtime: false, current: true, remove: true },
  rush: {}, cross: {}, crossonce: { retire: true }, crosscut: { destroy: true },
  crossplain: { runtime: false, current: true }, pass: { runtime: false, current: true, multiple: true },
  tagged: { runtime: false, current: true, target: true }, neither: { runtime: false, current: true, none: true },
  crossmap: { map: true }, crossend: { map: true, retire: true }
};
function response(tag, retire, map = false) {
  const command = ['setblock ~ 63 4 emerald_block', 'scriptevent aw:aftermark_ping ' + tag];
  if (map) command.push('setblock ~ 63 ~ lime_concrete');
  if (retire) command.push('event entity @s aw:retire');
  return { sequence: [{ queue_command: { command, target: 'self' } }] };
}

export function shot(spec = {}, demo = false) {
  const description = { is_spawnable: false, is_summonable: true };
  if (spec.runtime !== false) description.runtime_identifier = 'minecraft:snowball';
  const on = {};
  if (!spec.noDamage && !demo) on.impact_damage = { damage: spec.current ? { min: 3, max: 3 } : 3, knockback: false,
    ...spec.current ? {} : { semi_random_diff_damage: false }, destroy_on_hit: !!spec.destroy };
  if (!spec.noStick && !demo) on.stick_in_ground = { shake_time: 0 };
  if (!spec.noArrow && !demo) on.arrow_effect = {};
  if (!spec.noEvent && !demo) {
    on.definition_event = { affect_projectile: !spec.none && (!spec.target || !!spec.both),
      event_trigger: { event: 'aw:impact', target: 'self' } };
    if (spec.target) on.definition_event.affect_target = true;
  }
  if (spec.remove || demo) on.remove_on_hit = {};
  const projectile = { on_hit: on, power: 1, gravity: 0, inertia: 1,
    anchor: spec.current ? 'middle' : 2, angle_offset: 0, offset: [0, 0.5, 0] };
  if (spec.isolated !== undefined) projectile.isolated_physics = spec.isolated;
  if (spec.multiple) projectile.multiple_targets = true;
  const components = {
    'minecraft:collision_box': { width: 0.5, height: 0.5 },
    'minecraft:projectile': projectile,
    'minecraft:physics': { has_collision: true, has_gravity: false }
  };
  if (!spec.current) components['minecraft:pushable'] = { is_pushable: false, is_pushable_by_piston: false };
  if (demo) components['minecraft:timer'] = { time: { min: 1, max: 1 }, looping: false,
    time_down_event: { event: 'aw:retire', target: 'self' } };
  const events = { 'aw:retire': { add: { component_groups: ['aw:gone'] } } };
  if (!demo) events['aw:impact'] = response('shot', spec.retire, spec.map);
  return { format_version: spec.current ? '1.26.70' : '1.21.120', 'minecraft:entity': {
    description, components, events, component_groups: { 'aw:gone': { 'minecraft:instant_despawn': {} } }
  } };
}

export function files(demo = false) {
  const file = demo ? 'aftermark.js' : 'aftermark-lab.js';
  const { actor, entries, put } = makeRange('Aftermark', file);
  put(bp + 'scripts/' + file, readFileSync(new URL(file, import.meta.url)));
  if (demo) {
    actor('ping', shot({ current: true, runtime: false }, true));
    for (const [name, band] of [['actor', 3], ['block', 4]]) put(rp + 'particles/aftermark_' + name + '.particle.json', {
      format_version: '1.10.0', particle_effect: {
        description: { identifier: 'aw:aftermark_' + name, basic_render_parameters: {
          material: 'particles_alpha', texture: 'textures/aw/aftermark' } },
        components: {
          'minecraft:emitter_rate_instant': { num_particles: 1 },
          'minecraft:emitter_lifetime_once': { active_time: 0.1 },
          'minecraft:emitter_shape_point': {},
          'minecraft:particle_initial_speed': 0,
          'minecraft:particle_lifetime_expression': { max_lifetime: 1.8 },
          'minecraft:particle_appearance_billboard': { size: [0.034, 0.034], facing_camera_mode: 'rotate_xyz',
            uv: { texture_width: 128, texture_height: 256, uv: [0, band * 32], uv_size: [32, 32] } }
        }
      }
    });
  } else {
    const target = { format_version: '1.26.70', 'minecraft:entity': { description: {
      is_spawnable: false, is_summonable: true }, components: {
      'minecraft:type_family': { family: ['aw_aftermark'] }, 'minecraft:persistent': {},
      'minecraft:physics': { has_gravity: true }, 'minecraft:collision_box': { width: 1, height: 2 },
      'minecraft:health': { value: 40, max: 40 }
    }, events: { 'aw:impact': response('target', false) } } };
    actor('dummy', target, true);
    for (const [name, spec] of Object.entries(variants)) actor(name, shot(spec));
  }
  return entries;
}

export function generate(out, demo = false) { exportRange(files(demo), 'Aftermark', out, demo); }
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  if (!process.argv[2] || ![undefined, 'lab', 'demo'].includes(process.argv[3]) || process.argv.length > 4)
    throw Error('Use aftermark.mjs new-folder [lab] or Aftermark.mcaddon demo');
  generate(process.argv[2], process.argv[3] === 'demo');
}
