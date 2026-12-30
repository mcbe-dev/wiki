import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { randomUUID } from 'node:crypto';
import { owlTexture } from './owl-files.mjs';

const version = [1, 0, 0];
const header = side => ({ name: 'Arm pose ' + side, description: 'Use in an empty disposable world.',
  uuid: randomUUID(), min_engine_version: [1, 26, 70], version });

export const durations = {
  zero: 0, short: 0.05, two: 0.1, normal: 0.3,
  hand: 2, parent: 2, local: 2, add: 2, lock: 2, sweep: 2, flick: 0.05
};

function pose(travel = false) {
  const arc = travel ? 'math.sin(180 * v.attack_time)' : '0';
  const fp = (a, b) => 'v.is_first_person ? (' + a + ') : (' + b + ')';
  return {
    body: { rotation: [0, 0, 0] },
    leftArm: { rotation: [0, 0, 0] },
    rightArm: {
      position: [fp('19 - 10 * ' + arc, 0), fp('-12 + 5 * ' + arc, 0), fp(12, 0)],
      rotation: [fp(90, -32), fp(-15, 0), fp(95, '15 + 64 * ' + arc)]
    },
    rightItem: { position: [0, 0, 0], rotation: [0, 0, 0] }
  };
}
const cube = (origin, size, index) => ({ origin, size, uv: [0, index * 32] });
const hold = { position: ['c.is_first_person ? -4 : 0', 'c.is_first_person ? -3 : -1', 'c.is_first_person ? -2 : 0'],
  rotation: ['c.is_first_person ? 32 : 0', 'c.is_first_person ? -95 : 0', 'c.is_first_person ? -60 : 0'] };

export function generate(out) {
  mkdirSync(out);
  function file(path, data) {
    const dest = join(out, path);
    mkdirSync(dirname(dest), { recursive: true });
    writeFileSync(dest, Buffer.isBuffer(data) ? data : JSON.stringify(data, null, 2) + '\n', { flag: 'wx' });
  }
  const bp = 'behavior_packs/probe/', rp = 'resource_packs/probe/';
  const b = header('BP'), r = header('RP');
  file(bp + 'manifest.json', { format_version: 2, header: b, modules: [
    { type: 'data', uuid: randomUUID(), version },
    { type: 'script', language: 'javascript', entry: 'scripts/main.js', uuid: randomUUID(), version }
  ], dependencies: [{ uuid: r.uuid, version }, { module_name: '@minecraft/server', version: '2.12.0' }] });
  file(rp + 'manifest.json', { format_version: 2, header: r, modules: [{ type: 'resources', uuid: randomUUID(), version }] });
  file('world_behavior_packs.json', [{ pack_id: b.uuid, version }]);
  file('world_resource_packs.json', [{ pack_id: r.uuid, version }]);
  file(bp + 'scripts/main.js', readFileSync(new URL('arm-pose.js', import.meta.url)));
  file(rp + 'textures/aw/pose.png', owlTexture());
  const bones = [
    { name: 'probe', binding: 'q.item_slot_to_bone_name(c.item_slot)', pivot: [0, 12, 0], cubes: [
      cube([-1, 8, -1], [2, 8, 2], 1), cube([-2, 13, -2], [4, 2, 4], 6),
      cube([-1.5, 15, -1.5], [3, 7, 3], 5)
    ] },
    { name: 'pulse', parent: 'probe', pivot: [0, 19, 0], cubes: [cube([-2, 14.5, -2], [4, 8, 4], 4)] },
    { name: 'base', parent: 'probe', pivot: [0, 12, 0], cubes: [cube([-2.5, 11, -2.5], [5, 1, 5], 5)] },
    { name: 'changed', parent: 'probe', pivot: [0, 10, 0], cubes: [cube([-2.5, 9, -2.5], [5, 1, 5], 4)] }
  ];
  file(rp + 'models/entity/aw_pose.geo.json', { format_version: '1.16.0', 'minecraft:geometry': [{
    description: { identifier: 'geometry.aw_pose', texture_width: 128, texture_height: 256,
      visible_bounds_width: 8, visible_bounds_height: 8, visible_bounds_offset: [0, 1, 0] },
    bones
  }] });
  const animations = {
    'animation.aw_pose.hold': { loop: true, bones: {
      probe: hold, pulse: { scale: 'v.signal > 0 ? 1 : 0' },
      base: { scale: 'v.short ? 1 : 0' }, changed: { scale: 'v.longer ? 1 : 0' }
    } },
    'animation.aw_pose.add': { loop: true, bones: pose() },
    'animation.aw_pose.lock': { loop: true, override_previous_animation: true, bones: pose() },
    'animation.aw_pose.sweep': { loop: true, override_previous_animation: true, bones: pose(true) },
    'animation.aw_pose.flick': { animation_length: 0.85, bones: {
      rightArm: { rotation: { '0.0': [0, 0, 0], '0.16': [0, 0, 'v.is_first_person ? 24 : 64'],
        '0.5': [0, 0, 'v.is_first_person ? 24 : 64'], '0.85': [0, 0, 0] } }
    } }
  };
  for (const [mode, value] of Object.entries(durations)) {
    const identifier = 'aw:post_' + mode;
    file(bp + 'items/' + mode + '.json', { format_version: '1.26.70', 'minecraft:item': {
      description: { identifier },
      components: { 'minecraft:icon': 'stick', 'minecraft:display_name': { value: 'Probe ' + mode },
        'minecraft:max_stack_size': 1, 'minecraft:damage': 3, 'minecraft:hand_equipped': true,
        'minecraft:swing_duration': { value } }
    } });
    const scripts = { pre_animation: [
      mode === 'local' ? 'v.phase = v.attack_time;' : 'v.phase = c.owning_entity -> v.attack_time;',
      value <= 0.3 ? 'v.signal = math.max(v.signal ?? 0, v.phase);' : 'v.signal = v.phase;',
      'v.base = c.owning_entity -> q.base_swing_duration;',
      'v.adjusted = c.owning_entity -> q.modified_swing_duration;',
      'v.short = math.abs(v.base - 0.05) < 0.001;',
      'v.longer = v.adjusted > v.base + 0.001;'
    ], animate: ['hold'] };
    if (mode === 'parent') scripts.parent_setup = 'v.attack_time = 0;';
    file(rp + 'attachables/' + mode + '.json', { format_version: '1.10.0', 'minecraft:attachable': { description: {
      identifier,
      materials: { default: 'entity_alphatest', enchanted: 'entity_alphatest_glint' },
      textures: { default: 'textures/aw/pose', enchanted: 'textures/misc/enchanted_item_glint' },
      geometry: { default: 'geometry.aw_pose' }, scripts,
      animations: { hold: 'animation.aw_pose.hold' },
      render_controllers: ['controller.render.item_default']
    } } });
  }
  file(rp + 'animations/aw_pose.animation.json', { format_version: '1.10.0', animations });
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) generate(process.argv[2]);
