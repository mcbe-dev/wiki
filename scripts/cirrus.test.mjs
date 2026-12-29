import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { inflateSync } from 'node:zlib';
import { unzipSync } from 'fflate';
import { build } from '../trials/addon-runtime/cirrus/build.mjs';
import { paths, pair, packets } from '../trials/addon-runtime/cirrus/effects.mjs';
import { scan } from '../trials/addon-runtime/cirrus/measure.mjs';

const result = JSON.parse(readFileSync('trials/addon-runtime/results/cirrus.json'));
const { frames: f } = result;

function pack(t, stage) {
  const root = mkdtempSync(join(tmpdir(), 'cirrus-')), out = join(root, stage);
  t.after(() => rmSync(root, { force: true, recursive: true }));
  build(stage, out);
  assert.throws(() => build(stage, out), /EEXIST/);
  const files = unzipSync(readFileSync(join(out, 'cirrus-' + stage + '.mcaddon')));
  for (const [path, bytes] of Object.entries(files)) {
    const name = path.replace(/^BP\//, 'behavior_packs/cirrus/').replace(/^RP\//, 'resource_packs/cirrus/');
    assert.deepEqual(readFileSync(join(out, name)), Buffer.from(bytes), path);
  }
  const json = path => JSON.parse(Buffer.from(files[path]));
  const bp = json('BP/manifest.json'), rp = json('RP/manifest.json');
  assert.deepEqual(bp.dependencies, [{ uuid: rp.header.uuid, version: rp.header.version }]);
  for (const [type, manifest] of [['behavior', bp], ['resource', rp]]) {
    const { uuid: pack_id, version, min_engine_version } = manifest.header;
    assert.deepEqual(min_engine_version, result.minEngine);
    assert.deepEqual(JSON.parse(readFileSync(join(out, 'world_' + type + '_packs.json'))), [{ pack_id, version }]);
  }
  assert.deepEqual([...bp.modules, ...rp.modules].map(m => m.type), result.modules);
  const particle = id => json('RP/particles/' + id + '.particle.json').particle_effect;
  const controller = id => json('RP/animation_controllers/' + id + '.json')
    .animation_controllers['controller.animation.cirrus.' + id].states.on.particle_effects;
  return { files, json, particle, controller };
}

test('All six variants package the loose files. Only the two diagnostic worlds include setup functions', t => {
  const counts = { bench: 28, anchor: 28, relay: 89, transfer: 69, lantern: 12, sky: 12 };
  for (const [stage, count] of Object.entries(counts)) {
    const { files } = pack(t, stage);
    assert.equal(Object.keys(files).length, count);
    assert.equal(Object.keys(files).some(k => k.endsWith('.mcfunction')), ['relay', 'transfer'].includes(stage));
  }
  assert.throws(() => build('wrong'), /Unknown Cirrus/);
});

test('Public fragments reproduce the event, offset, local position and tint of the script-free post', t => {
  const { json, particle, controller } = pack(t, 'sky');
  const entity = json('BP/entities/lantern.json')['minecraft:entity'];
  assert.deepEqual(entity.description.properties['cirrus:reach'],
    { type: 'int', range: [0, 3], default: 2, client_sync: true });
  assert.equal(entity.events['cirrus:start'].set_property['cirrus:lit'], true);
  assert.equal(entity.events['cirrus:move'].set_property['cirrus:slide'], true);
  const client = json('RP/entity/lantern.entity.json')['minecraft:client_entity'].description;
  assert.deepEqual(client.particle_effects, { sun: 'cirrus:sun' });
  assert.deepEqual(controller('lantern'), [{ effect: 'sun', locator: 'tip_sun' }]);
  assert.deepEqual(json('RP/models/entity/lantern.geo.json')['minecraft:geometry'][0].bones[0].locators.tip_sun, [0, 32, 0]);
  const blocks = readFileSync('src/examples/CirrusLantern.mdx', 'utf8').trim().split('\x60\x60\x60');
  assert.equal(blocks.length, 5);
  assert.equal(blocks[0] + blocks[4], '');
  for (const [n, id] of ['sun', 'cloud'].entries()) {
    const fragment = JSON.parse(blocks[1 + n * 2].split('\n').slice(1).join('\n'));
    const effect = particle(id);
    const { components, ...other } = fragment;
    for (const [name, value] of Object.entries(other)) assert.deepEqual(effect[name], value);
    for (const [name, value] of Object.entries(components)) assert.deepEqual(effect.components[name], value);
    assert.equal(effect.components['minecraft:particle_lifetime_expression'].max_lifetime, 60);
    assert.doesNotMatch(JSON.stringify(effect), /\bt\./);
  }
});

function alpha(files, id) {
  const b = Buffer.from(files['RP/textures/particle/cirrus_' + id + '.png']);
  assert.equal(b.readUInt32BE(16), 64);
  assert.equal(b.readUInt32BE(20), 64);
  assert.equal(b[25], 6);
  const body = inflateSync(b.subarray(41, 41 + b.readUInt32BE(33)));
  assert.equal(body.length, 257 * 64);
  return Array.from({ length: 4096 }, (_, i) => body[257 * (i >> 6) + 4 * (i & 63) + 4]);
}

test('Cutting the cloud silhouette out of the sun preserves placement and removes every covered texel', t => {
  const before = pack(t, 'lantern'), after = pack(t, 'sky');
  for (const id of ['sun', 'cloud']) assert.deepEqual(before.particle(id), after.particle(id));
  const cloud = alpha(after.files, 'cloud');
  assert.deepEqual(alpha(before.files, 'cloud'), cloud);
  const overlap = pixels => pixels.filter((a, i) => a && cloud[i]).length;
  assert.ok(overlap(alpha(before.files, 'sun')) > 30);
  assert.equal(overlap(alpha(after.files, 'sun')), 0);
  assert.deepEqual(f['lantern-noon'].center, [255, 244, 171]);
  assert.deepEqual(f['lantern-night'].center, [66, 85, 255]);
  const keys = ['noon', 'night', 'shift', 'return', 'follow', 'dusk'].map(id => 'sky-' + id);
  assert.deepEqual(keys.map(id => f[id].sun), [1060, 1060, 754, 754, 955, 955]);
  for (const id of keys) assert.deepEqual(f[id].cloud, f[id].center);
  assert.deepEqual(f['sky-noon'].center, [238, 244, 255]);
  assert.deepEqual(f['sky-dusk'].center, [152, 165, 255]);
  assert.deepEqual(f['sky-night'].center, [66, 85, 255]);
  assert.equal(f['sky-reset'].sun, null);
  assert.equal(f['sky-far'].sun, 1266);
  assert.deepEqual(f['sky-far'], f['sky-change']);
});

test('Event type, parent offset and child local position vary independently', () => {
  assert.deepEqual(paths.map(r => r.type), ['emitter', 'particle', ...Array(5).fill('emitter_bound')]);
  for (const row of paths) {
    const [a, b] = pair(row, 'anchor').map(p => p.particle_effect);
    assert.deepEqual(a.components['minecraft:emitter_shape_point'].offset, [-2, 0, 0]);
    assert.equal(a.components['minecraft:emitter_local_space'], undefined);
    assert.equal(a.events.place.particle_effect.effect, b.description.identifier);
    assert.equal(b.components['minecraft:emitter_local_space']?.position, row.local);
  }
  assert.equal(result.diagnostics.early.missingActor, 7);
  assert.deepEqual(f['early-noon'].parent, Array(7).fill(611));
  assert.deepEqual(f['anchor-noon'].parent, Array(7).fill(851));
  assert.deepEqual(f['anchor-noon'].child, [851, 851, 611, 611, 851, 851, 851]);
  assert.deepEqual(f['anchor-slide'].child, [851, 851, 611, 432, 851, 671, 671]);
  assert.deepEqual(f['anchor-shift'].child, [851, 851, 611, 552, 851, 790, 790]);
  assert.deepEqual(f['anchor-reset'], f['anchor-short']);
  assert.equal(f['anchor-respawn'].child[6], null);
  assert.equal(f['anchor-restart'].child[6], 731);
  for (const [frame, clock] of [['noon', 127], ['sunset', 191], ['midnight', 0], ['home', 127]]) {
    const expected = paths.map(({ type }) => type === 'emitter_bound' ? [clock, clock, 255] : [0, 0, 255]);
    assert.deepEqual(f['anchor-' + frame].colors, expected);
  }
});

test('Initialization timing and parent motion distinguish actor reads from expired particle positions', t => {
  const { particle } = pack(t, 'relay');
  const motion = particle('drift_free').components;
  assert.deepEqual(motion['minecraft:particle_initial_speed'], [-0.5, 0, 0]);
  assert.deepEqual(motion['minecraft:particle_lifetime_events'], { expiration_event: 'place' });
  assert.deepEqual(f['test-timingStart'].parent, [611, 851, 851, 851, 851, 611, 851]);
  assert.deepEqual(f['test-timingMove'].child, Array(7).fill(671));
  assert.deepEqual(f['test-fixedMove'].parent, Array(7).fill(671));
  assert.deepEqual(f['test-fixedMove'].child.slice(5), [671, 671]);
  assert.deepEqual(f['test-driftStart'].child, Array(7).fill(null));
  assert.deepEqual(f['test-driftLate'].parent, Array(7).fill(null));
  assert.deepEqual(f['test-driftLate'].child, [1032, 1032, 611, 611, 851, 851, 851]);
  assert.deepEqual(f['test-driftMove'].child, [1032, 1032, 611, 432, 851, 671, 671]);
});

test('Two camera axes separate the immediate local-parent pair at the origin from the delayed controls', t => {
  const { particle } = pack(t, 'transfer');
  for (const id of ['start', 'later', 'manual_start', 'manual_later']) {
    const c = particle('delay_' + id).components;
    assert.equal(c['minecraft:emitter_local_space'].position, true);
    assert.deepEqual(c['minecraft:particle_lifetime_events'], id.endsWith('later') ?
      { timeline: { '2.0': 'place' } } : { creation_event: 'place' });
  }
  for (const key of ['ring', 'gem']) assert.equal(f['check-originEmpty'][key], null);
  assert.deepEqual(f['check-originFront'], f['check-originSide']);
  assert.deepEqual(f['check-originFront'].ring, [800, 901]);
  assert.deepEqual(f['check-originFront'].gem, [821, 880]);
  assert.deepEqual(f['check-delayStart'].child, Array(7).fill(null));
  assert.deepEqual(f['check-delayLast'].child, [null, 611, null, 611, 611, 851, 851]);
  assert.deepEqual(f['check-delayLast'], f['check-delayLate']);
});

test('Temporary reads depend on the order of neighboring effects, while the unused name stays at zero', t => {
  const { controller } = pack(t, 'transfer');
  const logical = packets('meter').map(o => o.id);
  assert.deepEqual(controller('meter').map(o => o.effect), logical);
  assert.deepEqual(controller('reverse').map(o => o.effect.slice(8)), logical.toReversed());
  assert.deepEqual(packets('meter').filter(o => o.send).map(o => o.id), ['one', 'three']);
  assert.deepEqual(f['test-relay'].child, [851, 611, 851, 851, 1090, 851, 851]);
  assert.deepEqual(f['check-relay'].child, [611, 731, 731, 611, 971, 971, 971]);
  assert.deepEqual(f['check-back'].child, [731, 731, 971, 611, 971, 611, 611]);
  assert.deepEqual(f['check-again'].child, [971, 731, 731, 611, 971, 971, 971]);
});

test('Recompute all board centers, color patches and origin spans from the 59 unscaled captures', () => {
  assert.equal(Object.keys(f).length, 59);
  assert.deepEqual(scan(), f);
});
