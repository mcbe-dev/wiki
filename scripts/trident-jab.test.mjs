import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { runInNewContext } from 'node:vm';
import { unzipSync } from 'fflate';
import { files, generate, thrust } from '../trials/addon-runtime/trident-jab.mjs';

const root = new URL('../', import.meta.url);
const read = path => readFileSync(new URL(path, root), 'utf8').replaceAll('\r', '');
const data = JSON.parse(read('trials/addon-runtime/results/trident-jab.json'));
const bp = 'behavior_packs/probe/', rp = 'resource_packs/probe/';
const lab = files(), marker = files('--rp');
const json = (set, path) => JSON.parse(set[path].toString());
const scripts = ['trident-jab.js', 'main.js'];

test('the RP probe has no BP and changes the pole only during a swing outside use', () => {
  assert.deepEqual(json(marker, 'world_behavior_packs.json'), []);
  assert.ok(Object.keys(marker).every(p => p.startsWith(rp) || p.startsWith('world_')));
  const desc = json(marker, rp + 'attachables/aw_jab.json')['minecraft:attachable'].description;
  assert.equal(desc.identifier, 'minecraft:trident');
  assert.equal(desc.geometry.default, 'geometry.trident');
  assert.equal(desc.animations.hold, 'controller.animation.trident.wield');
  assert.ok(desc.scripts.pre_animation.includes('v.progress = c.owning_entity -> v.attack_time;'));
  assert.equal(desc.scripts.animate[1].tip, 'v.progress > 0 && q.main_hand_item_use_duration <= 0');
  const animations = json(marker, rp + 'animations/aw_jab.animation.json').animations;
  assert.deepEqual(Object.keys(animations[desc.animations.tip].bones), ['pole']);
  assert.throws(() => files('--unknown'));
});

test('the small archive contains the article code and the exact player clip, without player, item or texture files', t => {
  const out = mkdtempSync(join(tmpdir(), 'trident-jab-'));
  t.after(() => rmSync(out, { recursive: true, force: true }));
  const path = join(out, 'demo.mcaddon');
  generate(path, '--demo');
  assert.throws(() => generate(path, '--demo'), { code: 'EEXIST' });
  const outer = unzipSync(readFileSync(path));
  assert.deepEqual(Object.keys(outer).sort(), ['TridentJab-BP.mcpack', 'TridentJab-RP.mcpack']);
  const [b, r] = ['BP', 'RP'].map(side => unzipSync(outer['TridentJab-' + side + '.mcpack']));
  assert.deepEqual(Object.keys(b).sort(), ['manifest.json', 'scripts/main.js', 'scripts/trident-jab.js']);
  assert.deepEqual(Object.keys(r).sort(), ['animations/aw_jab.animation.json', 'manifest.json']);
  const parse = (pack, path) => JSON.parse(Buffer.from(pack[path]).toString());
  const manifest = parse(b, 'manifest.json'), resource = parse(r, 'manifest.json');
  assert.deepEqual(manifest.dependencies, [{ uuid: resource.header.uuid, version: resource.header.version },
    { module_name: '@minecraft/server', version: data.server }]);
  assert.equal(manifest.modules[1].entry, 'scripts/main.js');
  assert.equal(json(lab, bp + 'manifest.json').modules[1].entry, 'scripts/trident-jab-lab.js');
  const code = [...read('src/examples/TridentJab.mdx').matchAll(/```(?:js|json) title="[^"]+"\n([\s\S]+?)\n```/g)].map(m => m[1]);
  assert.equal(code.length, 3);
  scripts.forEach((name, i) => assert.equal(Buffer.from(b['scripts/' + name]).toString().replaceAll('\r', '').trim(), code[i]));
  const anim = 'animations/aw_jab.animation.json';
  assert.deepEqual(parse(r, anim), JSON.parse(code[2]));
  assert.deepEqual(parse(r, anim), json(lab, rp + anim));
  const clip = thrust();
  assert.deepEqual(parse(r, anim).animations, { [data.script.clip]: clip });
  assert.equal(clip.override_previous_animation, true);
  assert.equal(clip.animation_length, data.script.durationSeconds);
  assert.match(JSON.stringify(clip), /v\.is_first_person/);
  assert.doesNotMatch(JSON.stringify(clip), /melee_spear|v\.attack_time/);
});

test('only the trident Attack branch calls playAnimation and it supplies three exit conditions', () => {
  let receive;
  const calls = [];
  const main = files('--demo')[bp + 'scripts/main.js'].toString();
  const handler = read('trials/addon-runtime/trident-jab.js');
  runInNewContext((handler + '\n' + main).replace(/^import .*$/gm, '').replace('export function', 'function'), {
    EntitySwingSource: { Attack: 'Attack' }, world: { afterEvents: { playerSwingStart: { subscribe(cb) { receive = cb; } } } }
  });
  for (const typeId of [undefined, 'minecraft:stick', 'minecraft:iron_spear', 'minecraft:trident']) {
    for (const swingSource of ['Mine', 'Build', 'Interact', 'DropItem', 'Attack']) {
      const e = { heldItemStack: typeId ? { typeId } : undefined, swingSource, player: { playAnimation(...a) { calls.push(a); } } };
      assert.equal(receive(e), typeId === 'minecraft:trident' && swingSource === 'Attack');
    }
  }
  assert.equal(calls.length, 1);
  const [[name, opts]] = calls;
  assert.equal(name, data.script.clip);
  assert.equal(opts.blendOutTime, data.script.blendOutSeconds);
  assert.equal(opts.stopExpression, "!q.is_item_name_any('slot.weapon.mainhand','minecraft:trident') || q.main_hand_item_use_duration > 0 || q.any_animation_finished");
});

test('the controls distinguish a tag lookup from calling the two built-in animations', () => {
  const { cold, warm, clipIds } = data.controls;
  assert.deepEqual(cold.events.filter(r => r[1] === 'play').map(r => r[2]), clipIds);
  assert.deepEqual(warm.events.filter(r => r[1] === 'play').map(r => r[2]).sort(), [...clipIds].sort());
  assert.deepEqual(warm.events[1].slice(-2), ['minecraft:iron_spear', true]);
  assert.ok(cold.events.filter(r => r[1] === 'stage').every(r => r[5] === 'minecraft:trident' && !r[6]));
  for (const [view, count] of [['fp', 5], ['tp', 2]]) {
    assert.equal(Object.keys(cold.unknownVariableErrors).filter(k => k.startsWith('variable.' + view + '_')).length, count);
  }
  assert.deepEqual(warm.unknownVariableErrors, {});
});

test('the recorded local controls keep melee, projectile hits and mining distinct', () => {
  const { events, intervals } = data.script;
  const within = id => events.filter(r => r[0] >= intervals[id][0] && r[0] <= intervals[id][1]);
  const kind = (rows, name) => rows.filter(r => r[1] === name);
  for (const [cause, n, amount] of [['entityAttack', 5, 9], ['projectile', 7, 8]]) {
    const hits = kind(events, 'hurt').filter(r => r[3] === cause);
    assert.equal(hits.length, n);
    assert.ok(hits.every(r => r[2] === 'minecraft:cow' && r[4] === amount));
  }
  for (const id of ['mine', 'otherItems', 'throws', 'attackDuringUse']) assert.equal(kind(within(id), 'play').length, 0);
  assert.equal(kind(within('mine'), 'swing').filter(r => r[3] === 'Mine').length, 5);
  const swap = within('switch');
  assert.equal(kind(swap, 'slot')[0][0] - kind(swap, 'play')[0][0], 2);
  const quick = within('quickUse');
  assert.deepEqual(kind(quick, 'stage').map(r => r[3]), ['fp', 'side']);
  assert.deepEqual(kind(quick, 'use').map((r, i) => r[0] - kind(quick, 'play')[i][0]), [4, 4]);
  assert.equal(kind(quick, 'projectile').length, 2);
  assert.equal(kind(within('repeated'), 'play').length, 5);
  assert.equal(data.script.errorsInSession, 0);
});

test('the gallery and both language sections refer to the measured trident frames', () => {
  const gallery = new URL('static/img/design/addon-runtime/trident-jab/', root);
  const names = Object.values(data.frames);
  assert.deepEqual(readdirSync(gallery).sort(), [...names].sort());
  for (const name of names) {
    const bytes = readFileSync(new URL(name, gallery));
    assert.equal(bytes.readUInt32BE(0), 0x89504e47);
    assert.ok(bytes.readUInt32BE(16) >= 520 && bytes.readUInt32BE(20) >= 350);
  }
  const refs = ['docs', 'i18n/en/docusaurus-plugin-content-docs/current'].map(folder => {
    const page = read(folder + '/rendering/attachables-and-items.mdx');
    assert.match(page, /<TridentJab \/>/);
    return [...page.matchAll(/trident-jab\/([a-z-]+\.png)/g)].map(m => m[1]);
  });
  assert.deepEqual(refs[0], refs[1]);
  assert.ok(refs[0].length >= 12 && refs[0].every(n => names.includes(n)));
});
