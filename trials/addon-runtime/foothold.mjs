import { randomUUID } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { zipSync } from 'fflate';

const version = [1, 0, 0];
const header = side => ({ name: 'Foothold ' + side, description: 'Hold aw:grip in Survival.',
  uuid: randomUUID(), min_engine_version: [1, 26, 70], version });

function gesture(length, turn, arms, legs) {
  const bones = {};
  const rot = angles => ({ rotation: Object.fromEntries(angles.map((v, i) =>
    [(length * i / (angles.length - 1)).toFixed(3), [v, 0, 0]])) });
  bones.waist = rot(turn);
  bones.leftArm = rot([0, arms, arms * 0.75, 0]);
  bones.rightArm = rot([0, arms * 0.75, arms, 0]);
  bones.leftLeg = rot([0, legs, legs * 0.4, 0]);
  bones.rightLeg = rot([0, legs * 0.4, legs, 0]);
  return { animation_length: length, override_previous_animation: true, bones };
}
export function files(lab) {
  const b = header('BP'), r = header('RP');
  const bp = 'behavior_packs/probe/', rp = 'resource_packs/probe/';
  const entries = {};
  function file(path, data) {
    entries[path] = Buffer.isBuffer(data) ? data : Buffer.from(JSON.stringify(data, null, 2) + '\n');
  }
  function script(name, src = name) {
    file(bp + 'scripts/' + name, readFileSync(new URL(src, import.meta.url)));
  }
  file(bp + 'manifest.json', { format_version: 2, header: b, modules: [
    { type: 'data', uuid: randomUUID(), version },
    { type: 'script', language: 'javascript', entry: lab ? 'scripts/foothold-lab.js' : 'scripts/foothold.js',
      uuid: randomUUID(), version }
  ], dependencies: [{ uuid: r.uuid, version }, { module_name: '@minecraft/server', version: '2.12.0' }] });
  file(rp + 'manifest.json', { format_version: 2, header: r, modules: [{ type: 'resources', uuid: randomUUID(), version }] });
  file('world_behavior_packs.json', [{ pack_id: b.uuid, version }]);
  file('world_resource_packs.json', [{ pack_id: r.uuid, version }]);
  script('foothold-plan.js', 'foothold-plan.mjs');
  script('foothold.js');
  if (lab) script('foothold-lab.js');
  file(bp + 'items/grip.json', { format_version: '1.26.70', 'minecraft:item': {
    description: { identifier: 'aw:grip' },
    components: { 'minecraft:icon': 'stick', 'minecraft:display_name': { value: 'Foothold' },
      'minecraft:max_stack_size': 1 }
  } });
  file(rp + 'animations/foothold.animation.json', { format_version: '1.10.0', animations: {
    'animation.aw_grip.roll': gesture(0.5, [0, 80, 180, 280, 360], -88, -115),
    'animation.aw_grip.vault': gesture(0.8, [0, 25, 12, 0], -75, -66),
    'animation.aw_grip.climb': gesture(0.7, [0, -8, 28, 0], -145, -45)
  } });
  return entries;
}

export function generate(out, demo = false) {
  const entries = files(!demo);
  if (demo) {
    const archive = {};
    for (const [name, prefix] of [['BP', 'behavior_packs/probe/'], ['RP', 'resource_packs/probe/']]) {
      const pack = Object.fromEntries(Object.entries(entries).filter(([p]) => p.startsWith(prefix))
        .map(([p, data]) => [p.slice(prefix.length), data]));
      archive['Foothold-' + name + '.mcpack'] = zipSync(pack);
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
  generate(process.argv[2], process.argv[3] === '--demo');
}
