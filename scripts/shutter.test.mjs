import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { unzipSync } from 'fflate';
import { actor, demonstrations, files, generate, guns, id, panels, shots } from '../trials/addon-runtime/shutter.mjs';

const root = new URL('../', import.meta.url);
const read = name => readFileSync(new URL(name, root), 'utf8');
const report = JSON.parse(read('trials/addon-runtime/results/shutter.json'));
const e = key => actor(key)['minecraft:entity'];
const p = key => e(key).components['minecraft:projectile'];
const rows = n => report.events.filter(row => row[1] === n);
const events = (n, op) => rows(n).filter(row => row[3] === op);
const one = (n, op) => events(n, op)[0];
const end = n => one(n, 'end')[4];
const hits = n => events(n, 'hit').map(r => r[4]);
const wounds = n => events(n, 'hurt').filter(r => r[6] === 'projectile').map(r => r.slice(4, 6));
const xyz = (n, ev) => events(n, 'event').find(r => r[4] === ev)?.[6];
const registered = new Set([...Object.keys(panels), ...Object.keys(guns), ...Object.keys(shots), 'pink', 'blue', 'target']);

test('Shutter lab labels match every launch and the full replay', () => {
  const src = read('trials/addon-runtime/shutter-lab.js').split('export const cases = ')[1].split('];')[0];
  const specs = JSON.parse(src.replace(/\/\/[^\n]*/g, '').replaceAll("'", '"') + ']');
  assert.equal(specs.length, 183);
  assert.equal(report.replay.length, 3152);
  assert.equal(report.events.length, 3153);
  assert.ok(!report.events.some(row => row.includes('failed')));
  for (const [i, spec] of specs.entries()) {
    const n = i + 1;
    const [ammo, panel = 'shutter', sender = 'blue', layout = 'line', speed = 0.7] = spec;
    assert.ok(registered.has(ammo) && (['none', 'pig'].includes(panel) || registered.has(panel)));
    assert.deepEqual(one(n, 'begin').slice(4), [ammo, panel, sender, layout, speed]);
    assert.equal(events(n, 'start').length, 1);
    assert.equal(events(n, 'end').length, 1);
    const isGun = Object.hasOwn(guns, sender);
    if (isGun) assert.equal(guns[sender], ammo);
    assert.equal(events(n, isGun ? 'automatic' : 'script').length, 1);
    assert.equal(one(n, 'end')[2], isGun ? 55 : speed < 0.5 ? 43 : 26);
    for (const [t, , dt] of rows(n)) assert.equal(t - dt, one(n, 'begin')[0]);
    const replay = report.replay.filter(row => row[1] === n);
    assert.deepEqual(replay.find(r => r[3] === 'start')[4], one(n, 'start')[4]);
    assert.deepEqual(replay.find(r => r[3] === 'end')[4], end(n));
    for (const op of ['hit', 'block', 'burst']) {
      assert.deepEqual(replay.filter(r => r[3] === op).map(r => r.slice(3)), events(n, op).map(r => r.slice(3)));
    }
    assert.deepEqual(replay.filter(r => r[3] === 'hurt' && r[6] === 'projectile').map(r => r.slice(4,6)), wounds(n));
  }
});

test('matching a custom ID still hit the front, including a panel on the pig runtime', () => {
  assert.deepEqual(p('pass').ignored_entities, [id('shutter')]);
  assert.deepEqual(p('proxyName').ignored_entities, [id('proxy')]);
  for (const n of [2, 3, 11, 14, 20, 24, 26, 28, 30, 35, 36, 37, 57, 66, 72, 73, 74, 75, 78, 79, 81, 154]) {
    assert.deepEqual(wounds(n), [['front', 3]]);
    assert.equal(end(n)[2], 40);
  }
  assert.deepEqual(report.missingAssets.sort(), ['aw_panel', 'shutter']);
  assert.equal(id('alias'), 'aw:pig');
  assert.equal(e('proxy').description.runtime_identifier, 'minecraft:pig');
  assert.deepEqual(p('pigPass').ignored_entities, ['minecraft:pig']);
  assert.deepEqual(p('barePig').ignored_entities, ['pig']);
  for (const n of [17, 21, 29, 31, 76, 82, 84, 85, 86, 87, 88, 89, 152, 153]) {
    assert.deepEqual(hits(n), ['target']);
    assert.deepEqual(wounds(n), [['target', 3]]);
  }
  assert.equal(end(80)[0], 7);
  assert.ok(one(83, 'block'));
  assert.deepEqual(hits(83), []);
});

test('old damage spelling can conceal contact on both bodies', () => {
  for (const n of [33, 34, 38, 39]) {
    assert.deepEqual(wounds(n), [['front', 0], ['target', 0]]);
    assert.deepEqual(end(n), [40, null, 40, 40]);
  }
  for (const name of ['f40n', 'f26n']) {
    assert.equal(p(name).on_hit.impact_damage.damage, 3);
    assert.deepEqual(p(name).ignored_entities, ['aw:shutter']);
  }
});

test('matching projectile family, multiple contacts and a damage-gated removal are independent', () => {
  const probe = e('token').components['minecraft:damage_sensor'].triggers[0];
  assert.deepEqual(probe.on_damage.filters, {test: 'is_family', subject: 'damager', value: 'aw_signal'});
  assert.equal(probe.deals_damage, 'no');
  assert.deepEqual(hits(93), ['front', 'front', 'front', 'target']);
  assert.deepEqual(hits(94), ['front']);
  assert.ok(one(94, 'block'));
  assert.equal(one(97, 'block'), undefined);
  for (const n of [40, 41, 42, 94, 97, 100, 103, 172]) assert.deepEqual(end(n), [40, null, 40, 40]);
  for (const n of [91, 93, 95, 96, 104, 108, 124, 125, 126, 128, 150, 151, 155, 158]) {
    assert.ok(hits(n).includes('front'));
    assert.deepEqual(wounds(n), [['target', 3]]);
  }
  for (const n of [92, 102, 105, 159]) assert.deepEqual(wounds(n), [['front', 3]]);
  assert.deepEqual(hits(151).slice(0, 5), Array(5).fill('front'));
});

test('a projectile with a borrowed runtime can distinguish shooters with the same ammunition', () => {
  assert.equal(guns.allyStick, guns.foeStick);
  assert.equal(e('stickArrow').description.runtime_identifier, 'minecraft:arrow');
  assert.deepEqual(e('team').components['minecraft:damage_sensor'].triggers[0].on_damage.filters,
    {test: 'is_family', subject: 'other', value: 'aw_teal'});
  for (const [ally, foe] of [[110, 111], [113, 114], [118, 119], [120, 121], [122, 123], [163, 164], [166, 167], [175, 176]]) {
    assert.equal(one(ally, 'begin')[4], one(foe, 'begin')[4]);
    assert.deepEqual(wounds(ally), [['target', 3]]);
    assert.deepEqual(wounds(foe), [['front', 3]]);
  }
  for (const n of [112, 115, 116, 117, 165]) assert.deepEqual(wounds(n), [['front', 3]]);
  for (const n of [168, 169, 173, 174]) assert.deepEqual(wounds(n), [['target', 3]]);
  assert.deepEqual(end(168), [40, 40, 37, 40]);
  assert.deepEqual(one(166, 'hurt').slice(7), ['shooter', 'shot']);
  assert.deepEqual(one(116, 'hurt').slice(7), ['shot', 'shot']);
});

test('stick_in_ground retains a stone wall even with multiple_targets', () => {
  const expected = structuredClone(p('signalArrow'));
  expected.on_hit.stick_in_ground = {};
  assert.deepEqual(p('stickArrow'), expected);
  for (const n of [127, 160]) {
    assert.deepEqual(events(n, 'block').map(x => x[2]), [14, 15]);
    assert.equal(one(n, 'hurt')[2], 19);
    assert.equal(end(n)[2], 37);
  }
  for (const n of [156, 157, 161, 162, 170, 171, 177, 179]) {
    assert.equal(one(n, 'block')[4], 'minecraft:stone');
    assert.equal(end(n)[2], 40);
  }
  for (const n of [161, 170, 171]) assert.deepEqual(one(n, 'end')[6], [2, 65, 0.5]);
});

test('enabling a hit event after a delay depends on launch method and speed', () => {
  const arm = e('arm6');
  assert.equal(p('arm6').on_hit.definition_event, undefined);
  assert.deepEqual(arm.component_groups['aw:late']['minecraft:projectile'], p('flare'));
  assert.equal(arm.component_groups['aw:burst']['minecraft:explode'].breaks_blocks, false);
  assert.equal(arm.components['minecraft:timer'].time.min, 0.3);
  for (const n of [129, 130, 131, 134, 140]) {
    assert.ok(events(n, 'hurt').some(r => r[4] === 'front' && r[6] === 'entityExplosion'));
  }
  for (const n of [132, 133, 136, 139, 141, 142, 143, 144, 147]) {
    assert.equal(end(n)[0], 40);
    assert.ok(events(n, 'hurt').some(r => r[4] === 'target' && r[6] === 'entityExplosion'));
  }
  for (const [n, sealX, burstX] of [[131,-0.3,0.4],[132,1.8,6],[134,-1.35,-1],[135,8.1,9.5],[141,1.479,6.462]]) {
    assert.equal(xyz(n, 'aw:seal')[0], sealX);
    assert.equal(xyz(n, 'aw:flare')[0], burstX);
  }
  assert.deepEqual(events(139, 'block').map(r => r[2]), [7, 8]);
  assert.deepEqual(hits(145), []);
  assert.equal(xyz(145, 'aw:flare')[0], 2.5);
  assert.equal(end(145)[2], 40);
  for (const n of [180, 181, 182, 183]) assert.equal(one(n, 'burst'), undefined);
  assert.deepEqual(report.tail.map(r => [r[2], r[6]]), [39, 59, 79, 99].map(t => [t, 'fireTick']));
  assert.deepEqual(events(140, 'hurt').map(r => r[6]), ['entityExplosion']);
  assert.deepEqual(report.replay.filter(r => r[1] === 140 && r[3] === 'hurt').map(r => r[6]),
    ['entityExplosion','fireTick']);
  assert.deepEqual([62, 63, 64].map(n => wounds(n)[0][0]), ['front', 'second', 'target']);
});

test('the shared snippets exactly match the automatic team test', () => {
  const parts = [...read('src/examples/Shutter.mdx').matchAll(/```json\s*([\s\S]*?)```/g)].map(m => JSON.parse(m[1]));
  assert.deepEqual(parts, [
    {'minecraft:damage_sensor': e('team').components['minecraft:damage_sensor']},
    {'minecraft:projectile': p('stickArrow')}
  ]);
  for (const path of ['docs/', 'i18n/en/docusaurus-plugin-content-docs/current/']) {
    const page = read(path + 'content/entities.mdx');
    assert.match(page, /<Shutter \/>/);
    assert.match(page, /#let-allied-shots-pass-through-a-shield/);
    assert.match(page, /results\/shutter.json/);
    assert.match(page, /native-notes\/addon-runtime\/shutter.md/);
  }
});

test('the demo has no scripts, terrain edits, explosives or slots for unrelated targets', () => {
  const trial = files(true);
  const demo = files(false);
  const bp = 'behavior_packs/probe/';
  const rp = 'resource_packs/probe/';
  assert.equal(JSON.parse(trial[bp+'manifest.json']).dependencies[1].version, '2.12.0');
  assert.equal(JSON.parse(demo[bp+'manifest.json']).modules.length, 1);
  assert.ok(!Object.keys(demo).some(k => k.endsWith('.js')));
  const prop = k => JSON.parse(demo[bp+'entities/'+k+'.json'])['minecraft:entity'];
  assert.deepEqual(prop('target').components['minecraft:type_family'].family, ['aw_sg_mark','aw_sg_demo']);
  for (const [cmd, [panel, gun]] of Object.entries(demonstrations)) {
    const lines = demo[bp+'functions/shutter/'+cmd+'.mcfunction'].toString().trim().split('\n');
    assert.deepEqual(lines.map(x => x.split(' ').slice(0,2)), [panel,'target',gun].map(k => ['summon',id(k)]));
    assert.equal(lines.length, 3);
    const active = prop(gun).component_groups['aw:active'];
    assert.equal(active['minecraft:behavior.nearest_attackable_target'].entity_types[0].filters.value,'aw_sg_mark');
    assert.equal(active['minecraft:shooter'].def, id(guns[gun]));
    const shot = prop(guns[gun]);
    assert.deepEqual(shot.components['minecraft:projectile'],p(guns[gun]));
    assert.equal(shot.components['minecraft:timer'].time_down_event.event, 'aw:retire');
  }
  for (const [path, data] of Object.entries(demo)) {
    if (!path.startsWith(bp+'entities/')) continue;
    assert.doesNotMatch(data.toString(), /minecraft:explode|minecraft:fireball|aw:flare/);
    const key = path.slice((bp+'entities/').length, -5);
    const entity = prop(key);
    assert.ok(entity.events['aw:retire']);
    assert.ok(entity.components['minecraft:type_family'].family.includes('aw_sg_demo'));
    assert.equal(JSON.parse(demo[rp+'entity/'+key+'.entity.json'])['minecraft:client_entity'].description.identifier,
      entity.description.identifier);
  }
  assert.equal(demo[bp+'functions/shutter/clear.mcfunction'].toString().trim(),
    'event entity @e[family=aw_sg_demo,r=24] aw:retire');
});

test('both nested packs are linked and the output path must be fresh', () => {
  const tmp = mkdtempSync(join(tmpdir(), 'shutter-'));
  try {
    const out = join(tmp, 'Shutter.mcaddon');
    generate(out, true);
    assert.throws(() => generate(out, true), {code:'EEXIST'});
    const packs = unzipSync(readFileSync(out));
    assert.deepEqual(Object.keys(packs).sort(), ['Shutter-BP.mcpack','Shutter-RP.mcpack']);
    const [bp,rp] = ['BP','RP'].map(side => unzipSync(packs['Shutter-'+side+'.mcpack']));
    const manifest = archive => JSON.parse(Buffer.from(archive['manifest.json']).toString());
    assert.equal(manifest(bp).dependencies[0].uuid, manifest(rp).header.uuid);
    assert.equal(Object.keys(bp).length + Object.keys(rp).length, 35);
  } finally {
    rmSync(tmp, {recursive:true,force:true});
  }
});

test('each archived screen has a named shot or a demo function', () => {
  const dir = new URL('static/img/design/addon-runtime/shutter/', root);
  assert.deepEqual(readdirSync(dir).sort(), Object.keys(report.captures).sort());
  for (const [name, event] of Object.entries(report.captures)) {
    assert.ok(/^[a-z-]+\.(png|jpg)$/.test(name));
    const bytes = readFileSync(new URL(name,dir));
    assert.ok(bytes.length > 5000);
    if (typeof event === 'string') {
      assert.ok(Object.hasOwn(demonstrations, event));
    } else {
      assert.deepEqual(event.slice(1,4),[event[1],one(event[1],'end')[2],'end']);
      // An extra fire tick arrived at the end of the separate picture run in case 141.
      if (event[1] === 141) assert.equal(event[4][2],end(141)[2]-1);
      else assert.deepEqual(event[4],end(event[1]));
    }
  }
});
