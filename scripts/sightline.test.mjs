import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { files, actor, visual } from '../trials/addon-runtime/sightline.mjs';

const base = new URL('../trials/addon-runtime/', import.meta.url);
const read = path => readFileSync(new URL(path, base), 'utf8').replaceAll('\r', '');
const rows = JSON.parse(read('results/sightline.json'));
const markers = JSON.parse(read('results/sightline-angles.json'));
const frame = (tick, elapsed = 0) => {
  const row = rows.find(r => r[0] === tick + elapsed && r[3] === elapsed);
  assert.ok(row, tick + '+' + elapsed);
  return row;
};
const entity = kind => actor(kind)['minecraft:entity'];
const pre = kind => visual(kind)['minecraft:client_entity'].description.scripts.pre_animation;

test('the demo keeps the tested single model and auto-rider without lab entities or player overrides', () => {
  const lab = files(true), demo = files(false);
  const bp = 'behavior_packs/probe/', rp = 'resource_packs/probe/';
  const manifest = JSON.parse(demo[bp + 'manifest.json']);
  assert.equal(manifest.modules[1].entry, 'scripts/sightline.js');
  assert.equal(manifest.dependencies[1].version, '2.12.0');
  assert.equal(manifest.dependencies[0].uuid, JSON.parse(demo[rp + 'manifest.json']).header.uuid);
  assert.equal(Object.keys(demo).some(p => /player|lab|seat|loose|raw|open|reader/.test(p)), false);
  for (const [path, bytes] of Object.entries(demo)) {
    if (path.endsWith('/manifest.json') || path.startsWith('world_')) continue;
    assert.deepEqual(bytes, lab[path]);
    assert.equal(bytes.includes('runCommand'), false);
  }
  assert.deepEqual(entity('cart').components['minecraft:addrider'].riders, [{ entity_type: 'aw:sight_pilot' }]);
  assert.ok(entity('pilot').components['minecraft:rotation_locked_to_vehicle']);
  assert.equal(entity('loose').components['minecraft:rotation_locked_to_vehicle'], undefined);
  assert.equal(entity('single').components['minecraft:rideable'], undefined);
  assert.deepEqual(entity('single').events['minecraft:entity_spawned'], entity('single').events['aw:anchor']);
  assert.equal(entity('cart').events['minecraft:entity_spawned'], undefined);
  assert.match(pre('reader')[3], /q\.ride_head_y_rotation - q\.ride_body_y_rotation/);
  assert.doesNotMatch(pre('pilot')[3], /q\.ride/);
  assert.match(pre('single')[3], /q\.target_y_rotation/);
});

test('the shared JSON excerpts match the active components, client script and bone', () => {
  const code = read('../../src/examples/Sightline.mdx');
  const [active, scripts, bones] = [...code.matchAll(/```json [^\n]+\n([\s\S]*?)\n```/g)].map(m => JSON.parse(m[1]));
  const single = entity('single');
  assert.deepEqual(active, { ...single.component_groups['aw:fixed'],
    'minecraft:behavior.look_at_target': single.components['minecraft:behavior.look_at_target'] });
  assert.deepEqual(scripts.pre_animation, pre('single'));
  const animations = JSON.parse(files(false)['resource_packs/probe/animations/sight.animation.json']).animations;
  assert.deepEqual(bones, animations['animation.aw_sight.head'].bones);
  assert.equal(Object.keys(active['minecraft:behavior.look_at_target']).some(k => k.startsWith('turn_speed')), false);
});

test('mirror movement and target state to the intended passenger only', () => {
  let update, writes = 0, speed = 0;
  const rider = { typeId: 'aw:sight_pilot', getProperty(k) { return this[k] ?? false; },
    setProperty(k, v) { this[k] = v; writes++; } };
  const player = { typeId: 'minecraft:player', setProperty() { assert.fail('unrelated rider'); } };
  const carrier = { typeId: 'aw:sight_cart', 'aw:tracking': true, 'aw:scan': true,
    getProperty: rider.getProperty, setProperty: rider.setProperty, getVelocity: () => ({ x: speed, z: 0 }),
    getComponent: () => ({ getRiders: () => [rider, player] }) };
  const world = { getDimension: () => ({ getEntities: () => [carrier] }) };
  const system = { runInterval: fn => { update = fn; } };
  runInNewContext(read('sightline.js').replace(/^import .*$/gm, ''), { world, system });
  update();
  assert.equal(rider['aw:tracking'], true);
  assert.equal(rider['aw:scan'], true);
  assert.equal(writes, 2);
  update();
  assert.equal(writes, 2);
  speed = 0.02;
  carrier['aw:tracking'] = false;
  update();
  assert.equal(rider['aw:tracking'], false);
  assert.equal(rider['aw:moving'], true);
});

test('the observed next-tick script yaw differs for locked, ordinary and player riders', () => {
  assert.equal(rows.length, 320);
  for (const [t, now, next] of [[28261, 0, 45], [28303, -105, 45], [28346, 45, -65],
    [28438, 0, 0], [28483, -105, -105], [28526, 45, 45], [28569, 45, 45], [29556, 90, 55.429]]) {
    assert.equal(frame(t)[7][1], now);
    assert.equal(frame(t, 1)[7][1], next);
    assert.equal(frame(t, 20)[7][1], next);
  }
  assert.deepEqual(frame(29491, 48).slice(6), [[0, 90, 90], [-10.394, 55.429, 55.426]]);
  for (const t of [27237, 27282, 27419, 27479]) {
    const [cart, pilot] = frame(t, 20).slice(6);
    assert.equal(cart[1], 0);
    assert.equal(pilot[1], 0);
    assert.equal(cart[3], true);
    assert.equal(pilot[3], true);
  }
  for (const t of [4, 20, 32, 48]) {
    for (const part of frame(28874, t).slice(6)) assert.deepEqual(part.slice(3), [false, true, t !== 48]);
  }
});

test('the measured body, support, head and target markers have matching public crops', () => {
  const dir = new URL('../../static/img/design/addon-runtime/sightline/top/', base);
  assert.equal(Object.keys(markers).length, 19);
  assert.deepEqual(readdirSync(dir).sort(), Object.keys(markers).map(k => k + '.png').sort());
  for (const key of Object.keys(markers)) {
    const bytes = readFileSync(new URL(key + '.png', dir));
    assert.deepEqual([bytes.readUInt32BE(16), bytes.readUInt32BE(20)], [480, 480]);
  }
  for (const sign of ['plus', 'minus']) {
    const [body, , head, lamp] = markers['single-' + sign];
    assert.ok(Math.abs(body) < 1 && Math.abs(head - lamp) < 1);
    const [base, pilot, aim, target] = markers['cart-' + sign];
    assert.ok([base, pilot, aim].every(v => Math.abs(v - target) < 1));
    const [raw, , point, red] = markers['query-' + sign];
    assert.ok(Math.abs(raw - red) < 1 && Math.abs(point) < 1);
  }
  assert.ok(Math.abs(markers['free-turn'][1] - markers['free-turn'][0]) > 45);
  assert.ok(Math.abs(markers['cart-turn'][1] - markers['cart-turn'][0]) < 1);
  assert.ok(Math.abs(markers['single-lost'][2]) < 1);
  assert.ok(Math.abs(markers['roll-glide'][2]) < 1);
  assert.ok(Math.abs(markers['post-glide'][2]) > 10);
  assert.ok(Math.abs(markers['post-rest'][2]) < 1);
});
