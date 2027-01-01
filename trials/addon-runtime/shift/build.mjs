import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { zipSync } from 'fflate';

const [, , mode, dir] = process.argv;
if (!['lab', 'pair', 'guide'].includes(mode) || !dir) throw Error('Use lab|pair|guide and a new directory');
const lab = mode !== 'guide';
const [uuid, data, script] = mode === 'pair'
  ? ['5d98c24e-394d-4e35-a12e-046277501ac0','cf877ebd-5700-4584-9cff-b2b72758ec9a','d735ad01-f9d3-49ab-afd3-ea1153c212a2']
  : lab
  ? ['629dae0b-9149-48a8-85ad-5158aa41a61d','8aa35255-216a-4a9d-aae2-cfb5f3b5275f','bdb5185a-36cb-493f-94c4-cd3010b7c2ce']
  : ['5299de07-34fe-4a92-ac69-e3b9db7dcd43','2865bf64-f63e-4a89-ba87-ad74237ca49d','4606b446-93b9-4383-8113-78c8fc679035'];
const version = [1,0,0];
const files = {};
const json = v => Buffer.from(JSON.stringify(v, null, 2));
files['manifest.json'] = json({
  format_version: 2,
  header: { name: 'Shift ' + mode, description: 'Loaded ticks and elapsed work', uuid, version, min_engine_version: [1,26,70] },
  modules: [{ type: 'data', uuid: data, version }, { type: 'script', uuid: script, version, language: 'javascript', entry: 'scripts/main.js' }],
  dependencies: [{ module_name: '@minecraft/server', version: '2.12.0' }]
});
files['blocks/press.json'] = json({
  format_version: '1.26.70',
  'minecraft:block': {
    description: { identifier: 'shift:press', menu_category: { category: 'construction' } },
    components: { ...(lab ? { 'minecraft:tick': { interval_range: [5,5], looping: true } } : {}), 'shift:clock': {}, 'minecraft:light_emission': 9 }
  }
});
for (const name of ['ledger.mjs', mode + '.js']) {
  files['scripts/' + (name === 'ledger.mjs' ? 'ledger.js' : 'main.js')] = Buffer.from(
    readFileSync(new URL(name, import.meta.url), 'utf8').replace('./ledger.mjs', './ledger.js'));
}
mkdirSync(dir);
for (const [name, bytes] of Object.entries(files)) {
  const path = join(dir, 'behavior_packs/shift', name);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, bytes);
}
writeFileSync(join(dir, 'world_behavior_packs.json'), json([{ pack_id: uuid, version }]));
writeFileSync(join(dir, 'world_resource_packs.json'), '[]');
if (!lab) writeFileSync(join(dir, 'Shift.mcpack'), zipSync(files));
