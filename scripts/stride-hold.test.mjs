import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { runInNewContext } from 'node:vm';
import { unzipSync } from 'fflate';
import { actor, controller, files, generate, stride } from '../trials/addon-runtime/stride-hold.mjs';

const root = new URL('../', import.meta.url);
const read = name => readFileSync(new URL(name, root), 'utf8').replaceAll('\r', '');
const data = JSON.parse(read('trials/addon-runtime/results/stride-hold.json'));
const { pixels, events } = data;
const pose = (key, i = 0) => {
  const { markerX, cyanX, orangeX } = pixels[key][i];
  return [markerX, cyanX, orangeX];
};

test('the article and the in-place model agree on events, gait and movement checks', () => {
  const [bp, rp] = [...read('src/examples/StrideHold.mdx').matchAll(/```json title="[^"]+"\n([\s\S]+?)\n```/g)]
    .map(m => JSON.parse(m[1]));
  const model = actor('clock')['minecraft:entity'];
  for (const [k, v] of Object.entries(bp.description.properties)) assert.deepEqual(model.description.properties[k], v);
  for (const [k, v] of Object.entries(bp.events)) assert.deepEqual(model.events[k], v);
  assert.deepEqual(rp, stride('clock'));
  assert.deepEqual(rp.bones.near.rotation['0.0'], rp.bones.near.rotation['4.0']);
  const expr = rp.anim_time_update;
  for (const hold of [false, true]) for (const march of [false, true]) for (const speed of [0, 0.01, 0.2]) {
    const q = { anim_time: 1.375, delta_time: 0.125, modified_move_speed: speed,
      property: k => ({ 'aw:held': hold, 'aw:march': march })[k] };
    assert.equal(runInNewContext(expr, { q }), !hold && (march || speed > 0.01) ? 1.5 : 1.375);
  }
});

test('the comparison clips differ in the tested time, state and weight controls', () => {
  const lab = files(true);
  assert.equal(Object.keys(lab).filter(k => k.startsWith('behavior_packs/probe/entities/')).length, 7);
  assert.equal(controller('gate').states.walking.transitions[0].off, "q.property('aw:held')");
  assert.equal(controller('clock').states.walking.transitions[0].off, "q.property('aw:hidden')");
  assert.equal(stride('weight').blend_weight, "q.property('aw:held') ? 0 : 1");
  assert.deepEqual(stride('distance'), stride('speed'));
  assert.equal(controller('speed').states.walking.transitions[0].off, 'q.modified_move_speed <= 0.01');
  assert.equal(stride('memo').anim_time_update, 'v.walk');
  const client = JSON.parse(lab['resource_packs/probe/entity/memo.entity.json'])['minecraft:client_entity'].description;
  assert.deepEqual(client.scripts.initialize, ['v.walk = 0;']);
  assert.match(client.scripts.pre_animation[0], /math\.mod\(v\.walk \+ q\.delta_time, 4\)/);
});

test('the small archive contains two walker definitions, one tracker and matching resources', t => {
  const dir = mkdtempSync(join(tmpdir(), 'stride-hold-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const out = join(dir, 'demo.mcaddon');
  generate(out, true);
  assert.throws(() => generate(out, true), { code: 'EEXIST' });
  const outer = unzipSync(readFileSync(out));
  const [bp, rp] = ['BP', 'RP'].map(k => unzipSync(outer['StrideHold-' + k + '.mcpack']));
  const get = (pack, key) => JSON.parse(Buffer.from(pack[key]).toString());
  assert.deepEqual(Object.keys(bp).sort(), ['entities/clock.json', 'entities/saved.json', 'manifest.json', 'scripts/stride-hold.js']);
  assert.equal(get(bp, 'manifest.json').dependencies[0].uuid, get(rp, 'manifest.json').header.uuid);
  assert.equal(get(bp, 'manifest.json').dependencies[1].version, data.server);
  for (const kind of ['clock', 'saved']) {
    assert.deepEqual(get(bp, 'entities/' + kind + '.json'), actor(kind));
    assert.deepEqual(get(rp, 'animations/stride.animation.json').animations['animation.aw_stride.' + kind], stride(kind));
  }
  assert.ok(!Object.keys(rp).some(name => name.includes('gate') || name.includes('weight')));
});

test('the saved clock wraps at 80, pauses, reloads and drops invalid actors', () => {
  let spawn, load, tick;
  const world = { afterEvents: {
    entitySpawn: { subscribe: cb => { spawn = cb; } }, entityLoad: { subscribe: cb => { load = cb; } }
  } };
  const system = { runInterval(cb, n) { assert.equal(n, 1); tick = cb; } };
  runInNewContext(read('trials/addon-runtime/stride-hold.js').replace(/^import .*$/m, ''), { world, system });
  const props = { 'aw:held': false, 'aw:step': 79 };
  const entity = { id: 'one', typeId: 'aw:stride_saved', isValid: true,
    getProperty: k => props[k], setProperty: (k, v) => { props[k] = v; } };
  spawn({ entity });
  load({ entity });
  spawn({ entity: { ...entity, id: 'two', typeId: 'aw:stride_clock' } });
  tick();
  assert.equal(props['aw:step'], 0);
  for (let i = 0; i < 37; i++) tick();
  props['aw:held'] = true;
  tick();
  assert.equal(props['aw:step'], 37);
  entity.isValid = false;
  tick();
  entity.isValid = true;
  props['aw:held'] = false;
  tick();
  assert.equal(props['aw:step'], 37);
  load({ entity });
  tick();
  assert.equal(props['aw:step'], 38);
  assert.equal(stride('saved').anim_time_update, "q.property('aw:step') * 0.05");
});

test('stored screen coordinates separate controller exit from world and process reloads', () => {
  for (const phase of ['phase-a','phase-b','phase-c']) {
    assert.deepEqual(pose(phase, 2), pose(phase + '-later', 2));
    assert.notEqual(pixels[phase][2].yellowY, pixels[phase + '-later'][2].yellowY);
  }
  assert.deepEqual(pose('state-held'), pose('state-return'));
  assert.deepEqual(pose('state-held', 1), pose('state-return', 1));
  assert.notDeepEqual(pose('state-held', 2), pose('state-return', 2));
  assert.deepEqual(pose('world-held'), pose('world-return'));
  assert.notDeepEqual(pose('world-held', 1), pose('world-return', 1));
  assert.deepEqual(pose('restart-held'), pose('seek-37'));
  assert.deepEqual(events.filter(r => r[1] === 'return').map(r => r[2][2][7]), [30, 37]);
  assert.deepEqual(pose('demo-one', 1), pose('demo-other', 1));
  assert.notDeepEqual(pose('demo-one'), pose('demo-other'));
});

test('walking continues during hold and the stopped speed and distance samples differ', () => {
  const held = events.find(r => r[0] === 29018), resumed = events.find(r => r[0] === 29076);
  assert.equal(held[1], 'hold');
  assert.equal(resumed[1], 'resume');
  assert.equal((resumed[2][0][1] - held[2][0][1]).toFixed(3), '1.014');
  for (const kind of ['speed','distance']) assert.deepEqual(pose(kind + '-stop'), pose(kind + '-still'));
  const gap = name => Math.abs(pixels[name][0].cyanX - pixels[name][0].orangeX);
  assert.ok(gap('speed-stop') < 10 && gap('distance-stop') > 80);
  assert.equal(events.length, data.sessions.reduce((n, s) => n + s.rows, 0));
  assert.ok(data.sessions.every(s => s.errors === 0));
});

test('screen reader names, PNG sizes and both localized articles match', () => {
  const folder = new URL('static/img/design/addon-runtime/stride-hold/', root);
  assert.deepEqual(readdirSync(folder).sort(), Object.keys(pixels).map(k => k + '.png').sort());
  for (const name of Object.keys(pixels)) {
    const b = readFileSync(new URL(name + '.png', folder));
    assert.equal(b.readUInt32BE(0), 0x89504e47);
    assert.equal(b.readUInt32BE(16), name.startsWith('demo-') ? 720 : 864);
    assert.equal(b.readUInt32BE(20), 360);
  }
  const locales = ['docs', 'i18n/en/docusaurus-plugin-content-docs/current'].map(base => {
    const page = read(base + '/rendering/animations-and-controllers.mdx');
    const entity = read(base + '/content/entities.mdx');
    assert.match(page, /<StrideHold \/>/);
    assert.match(entity, /#pausing-and-resuming-a-stride/);
    return [...(page + entity).matchAll(/stride-hold\/([a-z-]+)\.png/g)].map(m => m[1]);
  });
  assert.deepEqual(locales[0], locales[1]);
  assert.ok(locales[0].length >= 9 && locales[0].every(n => pixels[n]));
});
