import { randomUUID } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { zipSync } from 'fflate';

const version = [1, 0, 0];
const header = side => ({ name: 'Trident Jab ' + side, description: 'Short melee motion for a trident.',
  uuid: randomUUID(), min_engine_version: [1, 26, 70], version });
const fp = (a, b) => 'v.is_first_person ? (' + a + ') : (' + b + ')';

export function thrust() {
  const t = 'math.clamp(q.anim_time * 7 - 0.38, 0, 1) * math.clamp((0.46 - q.anim_time) * 6, 0, 1)';
  return {
    animation_length: 0.46, override_previous_animation: true, bones: {
      body: { rotation: [0, 0, 0] },
      leftArm: { rotation: [0, 0, 0] },
      rightArm: {
        rotation: [fp(90, '-52 + math.clamp(q.target_x_rotation, -35, 35) - 36 * ' + t), fp(-15, 0), fp(95, 0)],
        position: [fp('21 - 7 * ' + t, 0), fp('-12 + 2.8 * ' + t, 0), fp('10 + 9 * ' + t, '-2 * ' + t)]
      },
      rightItem: {
        position: [fp(0, -1.7), fp(0, '-1.5 - 4 * ' + t), fp(0, -1.65)],
        rotation: [fp(0, '43 + 36 * ' + t), 0, 0]
      }
    }
  };
}

export function attachable() {
  const aliases = ['first_person', 'first_person_raise', 'first_person_raise_shake',
    'first_person_riptide', 'third_person', 'third_person_raise'];
  const animations = { hold: 'controller.animation.trident.wield', tip: 'animation.aw_jab.tip' };
  for (const name of aliases) animations['wield_' + name] = 'animation.trident.wield_' + name;
  return { format_version: '1.10.0', 'minecraft:attachable': { description: {
    identifier: 'minecraft:trident', animations,
    materials: { default: 'entity_alphatest', enchanted: 'entity_alphatest_glint' },
    textures: { default: 'textures/entity/trident', enchanted: 'textures/misc/enchanted_item_glint' },
    geometry: { default: 'geometry.trident' }, render_controllers: ['controller.render.item_default'],
    scripts: {
      pre_animation: [
        'v.charge_amount = q.main_hand_item_use_duration > 0 ? math.min(1, (q.main_hand_item_max_duration - q.main_hand_item_use_duration) * 0.1) : 0;',
        'v.progress = c.owning_entity -> v.attack_time;'
      ],
      animate: ['hold', { tip: 'v.progress > 0 && q.main_hand_item_use_duration <= 0' }]
    }
  } } };
}

export function files(mode = 'lab') {
  const b = header('BP'), r = header('RP');
  const bp = 'behavior_packs/probe/', rp = 'resource_packs/probe/';
  const entries = {};
  function file(path, data) {
    entries[path] = Buffer.isBuffer(data) ? data : Buffer.from(JSON.stringify(data, null, 2) + '\n');
  }
  file(rp + 'manifest.json', { format_version: 2, header: r, modules: [{ type: 'resources', uuid: randomUUID(), version }] });
  file('world_resource_packs.json', [{ pack_id: r.uuid, version }]);
  if (mode === '--rp') {
    file('world_behavior_packs.json', []);
    file(rp + 'attachables/aw_jab.json', attachable());
    file(rp + 'animations/aw_jab.animation.json', { format_version: '1.10.0', animations: {
      'animation.aw_jab.tip': { loop: true, bones: { pole: {
        rotation: [0, 0, '70 * math.sin(v.progress * 180)'], scale: '1 + 1.25 * math.sin(v.progress * 180)'
      } } }
    } });
    return entries;
  }
  if (!['lab', '--demo'].includes(mode)) throw Error('Expected lab, --demo or --rp');
  const lab = mode === 'lab';
  const main = lab ? 'trident-jab-lab.js' : 'main.js';
  file(bp + 'manifest.json', { format_version: 2, header: b, modules: [
    { type: 'data', uuid: randomUUID(), version },
    { type: 'script', language: 'javascript', entry: 'scripts/' + main, uuid: randomUUID(), version }
  ], dependencies: [{ uuid: r.uuid, version }, { module_name: '@minecraft/server', version: '2.12.0' }] });
  file('world_behavior_packs.json', [{ pack_id: b.uuid, version }]);
  file(bp + 'scripts/trident-jab.js', readFileSync(new URL('trident-jab.js', import.meta.url)));
  file(bp + 'scripts/' + main, lab ? readFileSync(new URL(main, import.meta.url)) : Buffer.from(
    "import { world } from '@minecraft/server';\nimport { jab } from './trident-jab.js';\n" +
    'world.afterEvents.playerSwingStart.subscribe(jab);\n'));
  file(rp + 'animations/aw_jab.animation.json', { format_version: '1.10.0',
    animations: { 'animation.aw_jab.thrust': thrust() } });
  return entries;
}

export function generate(out, mode) {
  const entries = files(mode);
  if (mode === '--demo') {
    const archive = {};
    for (const [name, prefix] of [['BP', 'behavior_packs/probe/'], ['RP', 'resource_packs/probe/']]) {
      const pack = Object.fromEntries(Object.entries(entries).filter(([p]) => p.startsWith(prefix))
        .map(([p, data]) => [p.slice(prefix.length), data]));
      archive['TridentJab-' + name + '.mcpack'] = zipSync(pack);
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
  generate(process.argv[2], process.argv[3]);
}
