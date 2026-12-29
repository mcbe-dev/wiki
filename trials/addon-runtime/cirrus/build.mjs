import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { zipSync } from 'fflate';
import { lantern } from './lantern.mjs';
import { cube, geometry, marker, panel } from '../vane/art.mjs';
import { color, delays, gem, packets, pair, paths, ring, timing, transfers } from './effects.mjs';

const uuids = [
  'a29fb42a-1d9b-406d-aafa-4f5ab1373ada', 'd8dee565-5bf3-4886-9591-21594fb240ce',
  'a9397413-7cbc-48b2-a072-23685c8c8f40', '46e12639-504e-4228-b813-b581db4fb35d',
  'd9239d41-714f-4cd1-8ffd-2a35f65718c1', 'a35a6e95-534c-4b8e-bf6e-c6d61b62f82a',
  '68b5031f-2022-44db-b63e-b8a2c4ecbc90', '67a2c79b-794e-4985-9f3e-af2a6a0380f6',
];

function actor(bp, rp, id, bones, texture, rows, w = 8, h = 8) {
  const identifier = 'cirrus:' + id;
  const props = {}, events = {};
  if (rows) {
    for (const [name, off, on] of [['lit', 'stop', 'start'], ['slide', 'home', 'move']]) {
      props['cirrus:' + name] = { type: 'bool', default: false, client_sync: true };
      events['cirrus:' + off] = { set_property: { ['cirrus:' + name]: false } };
      events['cirrus:' + on] = { set_property: { ['cirrus:' + name]: true } };
    }
    props['cirrus:reach'] = { type: 'int', range: [0, 3], default: 2, client_sync: true };
    for (const value of [1, 2, 3]) events['cirrus:reach' + value] = { set_property: { 'cirrus:reach': value } };
  }
  bp('entities/' + id + '.json', { format_version: '1.26.70', 'minecraft:entity': {
    description: { identifier, is_summonable: true, is_spawnable: false, ...(rows && { properties: props }) },
    components: {
      'minecraft:physics': { has_collision: false, has_gravity: false },
      'minecraft:collision_box': { width: 0.1, height: 0.1 }, 'minecraft:persistent': {},
    },
    ...(rows && { events }),
  } });
  const model = geometry(id, bones, w, h);
  const modelId = 'geometry.cirrus.' + id;
  model['minecraft:geometry'][0].description.identifier = modelId;
  rp('models/entity/' + id + '.geo.json', model);
  rp('textures/entity/cirrus_' + id + '.png', texture);
  const ac = 'controller.animation.cirrus.' + id;
  rp('entity/' + id + '.entity.json', { format_version: '1.10.0', 'minecraft:client_entity': { description: {
    identifier, materials: { default: 'entity_alphatest' }, geometry: { default: modelId },
    textures: { default: 'textures/entity/cirrus_' + id }, render_controllers: ['controller.render.default'],
    ...(rows && {
      particle_effects: Object.fromEntries(rows.map(({ id }) => [id, 'cirrus:' + id])),
      animations: { pose: 'animation.cirrus.pose', gate: ac }, scripts: { animate: ['pose', 'gate'] },
    }),
  } } });
  if (!rows) return;
  rp('animation_controllers/' + id + '.json', { format_version: '1.10.0', animation_controllers: {
    [ac]: { initial_state: 'off', states: {
      off: { transitions: [{ on: "q.property('cirrus:lit')" }] },
      on: { particle_effects: (id === 'reverse' ? [...rows].reverse() : rows).map(({ id, before }) => ({
        effect: id, locator: 'tip_' + id, ...(before && { pre_effect_script: before }),
      })),
        transitions: [{ off: "!q.property('cirrus:lit')" }] },
    } },
  } });
  if (id !== 'meter' && id !== 'lantern') return;
  rp('animations/pose.animation.json', { format_version: '1.8.0', animations: {
    'animation.cirrus.pose': { loop: true, animation_length: 1, bones: {
      rail: { position: ["q.property('cirrus:slide') * 24", 0, 0] },
    } },
  } });
}

function board(bp, rp, stage, name = 'meter') {
  const original = stage === 'delay' ? delays : stage === 'transfer' ? packets(name) :
    stage === 'relay' ? transfers : stage === 'timing' ? timing : paths;
  const rows = name === 'meter' ? original : original.map(row => ({ ...row, id: name + '_' + row.id }));
  const locators = {}, cubes = [];
  if (name === 'meter') {
    rp('textures/particle/cirrus_ring.png', ring());
    rp('textures/particle/cirrus_gem.png', gem());
  }
  for (const [i, row] of rows.entries()) {
    const y = 104 - 16 * i;
    locators['tip_' + row.id] = [0, y, 0];
    cubes.push(cube([-4, y - 6, -1], [8, 1, 2]));
    for (const effect of pair(row, stage)) {
      const id = effect.particle_effect.description.identifier.split(':')[1];
      rp('particles/' + id + '.particle.json', effect);
    }
  }
  if (name === 'meter') actor(bp, rp, 'panel', [{ name: 'board', cubes: [cube([-80, 0, 0], [160, 112, 1], 160, 112)] }],
    panel(rows.map(() => ({ color }))), null, 160, 112);
  actor(bp, rp, name, [{ name: 'rail', pivot: [0, 0, 0], cubes, locators }], marker(), rows);
}

export function build(stage, out) {
  if (!['bench', 'anchor', 'relay', 'transfer', 'lantern', 'sky'].includes(stage)) throw Error('Unknown Cirrus variant');
  const version = [1, 0, 0];
  mkdirSync(out);
  const files = {};
  function write(file, data) {
    const bytes = data instanceof Uint8Array ? data : Buffer.from(typeof data === 'string' ? data : JSON.stringify(data, null, 2) + '\n');
    const target = join(out, file);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, bytes, { flag: 'wx' });
    return bytes;
  }
  const bp = (file, data) => { files['BP/' + file] = write('behavior_packs/cirrus/' + file, data); };
  const rp = (file, data) => { files['RP/' + file] = write('resource_packs/cirrus/' + file, data); };
  const sample = stage === 'sky' || stage === 'lantern';
  const [b, bm, r, rm] = sample ? uuids.slice(4) : uuids;
  for (const [channel, put, type, uuid, mod] of [
    ['behavior', bp, 'data', b, bm], ['resource', rp, 'resources', r, rm],
  ]) {
    put('manifest.json', { format_version: 2, header: {
      name: 'Cirrus ' + stage + ' ' + channel, description: 'Cloud markers and child particle positions',
      uuid, version, min_engine_version: [1, 26, 70],
    }, modules: [{ type, uuid: mod, version }], ...(type === 'data' && { dependencies: [{ uuid: r, version }] }) });
    write('world_' + channel + '_packs.json', [{ pack_id: uuid, version }]);
  }
  if (sample) lantern(bp, rp, actor, stage === 'sky');
  else board(bp, rp, stage);
  if (stage === 'relay' || stage === 'transfer') {
    const stages = stage === 'transfer' ? [['meter', 0.5], ['reverse', 16.5], ['delay', -15.5]] :
      [['meter', 0.5], ['timing', 16.5], ['drift', -15.5], ['fixed', 32.5]];
    for (const [id, x] of stages) {
      if (id !== 'meter') board(bp, rp, id === 'reverse' ? 'transfer' : id, id);
      bp('functions/cirrus/' + id + '.mcfunction', [
        'fill ' + (x - 2.5) + ' 79 -1 ' + (x + 2.5) + ' 79 2 gray_concrete',
        'tp @s ' + x + ' 80 0.5 0 0', 'hud @s hide all',
        'summon cirrus:panel ' + x + ' 80 8.18 0 0',
        'summon cirrus:' + id + ' ' + (x + 2) + ' 80 8.0 0 0',
        'camera @s set minecraft:free pos ' + x + ' 83.5 0.5 rot 0 0',
      ].join('\n') + '\n');
    }
  }
  write('cirrus-' + stage + '.mcaddon', zipSync(files));
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  if (process.argv.length !== 4) throw Error('Usage: node build.mjs <bench|anchor|relay|transfer|lantern|sky> <new-folder>');
  build(process.argv[2], process.argv[3]);
}
