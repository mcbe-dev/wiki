import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { zipSync } from 'fflate';
import { cube, geometry, panel, marker, dot } from './art.mjs';

const both = { position: true, rotation: true };
export const rows = [
  { id: 'once', color: 0xffb943, once: true, instant: true, life: 1.5 },
  { id: 'pulse', color: 0xc891ff, instant: true },
  { id: 'trail', color: 0x3dd4ff },
  { id: 'follow', color: 0x43ff98, local: { position: true } },
  { id: 'spin', color: 0xff6dd2, local: both, bind: true },
  { id: 'loose', color: 0xff655d, local: both, bind: false },
  { id: 'pin', color: 0xffef62, local: both, once: true, instant: true, life: 60 },
];

export function particle(row, turn = false) {
  const tint = [16, 8, 0].map(n => ((row.color >> n) & 255) / 255);
  const life = turn && row.id === 'once' ? 8 : row.life;
  return { format_version: '1.10.0', particle_effect: {
    description: { identifier: 'vane:' + row.id,
      basic_render_parameters: { material: 'particles_alpha', texture: 'textures/particle/vane_dot' } },
    components: {
      ...(row.local && { 'minecraft:emitter_local_space': row.local }),
      ...(row.once
        ? { 'minecraft:emitter_lifetime_once': { active_time: life } }
        : { 'minecraft:emitter_lifetime_looping': { active_time: row.instant ? 0.75 : 8 } }),
      ...(row.instant
        ? { 'minecraft:emitter_rate_instant': { num_particles: 1 } }
        : { 'minecraft:emitter_rate_steady': { spawn_rate: 4, max_particles: 16 } }),
      'minecraft:emitter_shape_point': { offset: [turn && row.id !== 'loose' ? 1.25 : 0, 0, 0], direction: [0, 1, 0] },
      'minecraft:particle_initial_speed': 0,
      'minecraft:particle_lifetime_expression': { max_lifetime: life ?? 3 },
      'minecraft:particle_appearance_billboard': { size: [0.21, 0.21], facing_camera_mode: 'lookat_xyz',
        uv: { texture_width: 16, texture_height: 16, uv: [0, 0], uv_size: [16, 16] } },
      'minecraft:particle_appearance_tinting': { color: [...tint, 1] },
    },
  } };
}

export function controller(probes, mode = 'bench') {
  return {
    initial_state: 'off',
    states: {
      off: { transitions: [{ lit: "q.property('vane:active')" }] },
      lit: {
        particle_effects: probes.map(({ id, bind }) => {
          const entry = { effect: id, locator: 'tip_' + id };
          if (bind !== undefined && mode === 'legacy') entry.bind_to_actor = bind;
          return entry;
        }),
        transitions: [{ off: "!q.property('vane:active')" }],
      },
    },
  };
}

const version = [1, 0, 0];
function manifest(role, uuid, type, moduleId) {
  return { format_version: 2, header: {
    name: 'Vane ' + role, description: 'Locator and particle motion', uuid, version, min_engine_version: [1, 26, 70],
  }, modules: [{ type, uuid: moduleId, version }] };
}

function actor(id, interactive) {
  const properties = {}, events = {};
  if (interactive) for (const [key, off, on] of [
    ['active', 'off', 'on'], ['slide', 'home', 'move'], ['flip', 'reset', 'turn'],
  ]) {
    properties['vane:' + key] = { type: 'bool', default: false, client_sync: true };
    events['vane:' + off] = { set_property: { ['vane:' + key]: false } };
    events['vane:' + on] = { set_property: { ['vane:' + key]: true } };
  }
  return { format_version: '1.26.70', 'minecraft:entity': {
    description: { identifier: 'vane:' + id, is_summonable: true, is_spawnable: false,
      ...(interactive && { properties }) },
    components: {
      'minecraft:physics': { has_gravity: false, has_collision: false },
      'minecraft:collision_box': { width: 0.1, height: 0.1 },
      'minecraft:persistent': {},
    },
    ...(interactive && { events }),
  } };
}

function client(id, probes) {
  return { format_version: '1.10.0', 'minecraft:client_entity': { description: {
    identifier: 'vane:' + id, materials: { default: 'entity_alphatest' },
    textures: { default: 'textures/entity/vane_' + id }, geometry: { default: 'geometry.vane.' + id },
    ...(probes && {
      particle_effects: Object.fromEntries(probes.map(({ id }) => [id, 'vane:' + id])),
      animations: { pose: 'animation.vane.pose', light: 'controller.animation.vane.' + id },
      scripts: { animate: ['pose', 'light'] },
    }),
    render_controllers: ['controller.render.default'],
  } } };
}

export function build(stage, out) {
  if (!['bench', 'turn', 'legacy', 'flags'].includes(stage)) throw Error('Unknown stage');
  mkdirSync(out);
  const files = {};
  function write(file, data) {
    const bytes = data instanceof Uint8Array ? data : Buffer.from(typeof data === 'string' ? data : JSON.stringify(data, null, 2) + '\n');
    const target = join(out, file);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, bytes, { flag: 'wx' });
    return bytes;
  }
  const bp = (file, data) => { files['BP/' + file] = write('behavior_packs/vane/' + file, data); };
  const rp = (file, data) => { files['RP/' + file] = write('resource_packs/vane/' + file, data); };
  const resource = manifest('RP', '24becdf8-cdd8-4855-bd06-95d5d7aa9a56', 'resources', 'cbcf706d-7083-43e2-bdf2-5c254d8e55bb');
  const behavior = manifest('BP', '376ca134-af53-479c-8075-ee44d43703a4', 'data', '720e885d-3380-47f4-91fa-c47b9367deed');
  behavior.dependencies = [{ uuid: resource.header.uuid, version }];
  bp('manifest.json', behavior);
  rp('manifest.json', resource);
  for (const [name, pack] of [['behavior', behavior], ['resource', resource]]) {
    write('world_' + name + '_packs.json', [{ pack_id: pack.header.uuid, version }]);
  }
  bp('entities/panel.json', actor('panel', false));
  rp('entity/panel.entity.json', client('panel'));
  rp('models/entity/panel.geo.json', geometry('panel', [
    { name: 'board', cubes: [cube([-80, 0, 0], [160, 112, 1], 160, 112)] },
  ], 160, 112));
  rp('textures/entity/vane_panel.png', panel(rows));
  rp('textures/particle/vane_dot.png', dot());
  for (const row of rows) rp('particles/' + row.id + '.particle.json', particle(row, stage === 'turn'));
  const controllers = {};
  for (const [id, probes] of [['meter', rows], ['signal', [rows[4]]]]) {
    bp('entities/' + id + '.json', actor(id, true));
    rp('entity/' + id + '.entity.json', client(id, probes));
    const locators = {}, cubes = [];
    for (const [i, row] of probes.entries()) {
      const y = id === 'meter' ? 104 - 16 * i : 16;
      locators['tip_' + row.id] = [0, y, 0];
      cubes.push(cube([-3, y - 6, -1], [6, 1, 2]));
    }
    if (id === 'signal') cubes.push(cube([-1, 0, -1], [2, 10, 2]));
    rp('models/entity/' + id + '.geo.json', geometry(id, [
      { name: 'rail', pivot: [0, 0, 0], cubes, locators },
    ]));
    rp('textures/entity/vane_' + id + '.png', marker());
    controllers['controller.animation.vane.' + id] = controller(probes, stage);
  }
  rp('animation_controllers/vane.json', { format_version: '1.10.0', animation_controllers: controllers });
  rp('animations/pose.animation.json', { format_version: '1.8.0', animations: {
    'animation.vane.pose': {
      loop: true, animation_length: 1, bones: {
        rail: {
          position: ["q.property('vane:slide') * 64", 0, 0],
          rotation: [0, "q.property('vane:flip') * 180", 0],
        },
      },
    },
  } });
  if (stage === 'flags') compareFlags(bp, rp);
  if (stage === 'bench' || stage === 'turn') write('vane.mcaddon', zipSync(files));
}

// Intentionally isolate invalid values by actor and controller file.
export const matrix = [
  ['classic', '1.10.0', true], ['plain', '1.10.0', false],
  ['recent', '1.26.70', true], ['origin', '1.26.70', false],
];
function compareFlags(bp, rp) {
  const spawn = [], light = [], shift = [];
  for (const [i, [name, format, locator]] of matrix.entries()) {
    for (const [j, value] of [undefined, true, false].entries()) {
      const id = name + '_' + ['omit', 'yes', 'no'][j];
      const signal = client('signal', [rows[4]]);
      const description = signal['minecraft:client_entity'].description;
      description.identifier = 'vane:' + id;
      const key = 'controller.animation.vane.' + id;
      description.animations.light = key;
      const ac = controller([rows[4]]);
      const effect = ac.states.lit.particle_effects[0];
      if (!locator) delete effect.locator;
      if (value !== undefined) effect.bind_to_actor = value;
      bp('entities/' + id + '.json', actor(id, true));
      rp('entity/' + id + '.entity.json', signal);
      rp('animation_controllers/' + id + '.json', { format_version: format, animation_controllers: { [key]: ac } });
      const x = 3.5 - j * 3, y = -46 - i * 2;
      spawn.push('summon vane:' + id + ' ' + x + ' ' + y + ' 8.0 0 0');
      light.push('event entity @e[type=vane:' + id + '] vane:on');
      shift.push('tp @e[type=vane:' + id + '] ' + (x - 1) + ' ' + y + ' 8.0 0 0');
    }
  }
  for (const [name, lines] of Object.entries({ spawn, light, shift })) {
    bp('functions/vane/' + name + '.mcfunction', lines.join('\n') + '\n');
  }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  if (process.argv.length !== 4) throw Error('Usage: node build.mjs <bench|turn|legacy|flags> <new-folder>');
  build(process.argv[2], process.argv[3]);
}
