import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { unzipSync } from 'fflate';
import { build, matrix, rows } from '../trials/addon-runtime/vane/build.mjs';
import { board } from '../trials/addon-runtime/vane/scan.mjs';

const result = JSON.parse(readFileSync('trials/addon-runtime/results/vane.json'));
const picture = key => readFileSync('static/img/rendering/vane/' + key + '.png');
const sample = name => JSON.parse(readFileSync('src/examples/Vane' + name + '.mdx', 'utf8').split('\x60\x60\x60')[1].slice(4));

function scenario(t, stage) {
  const root = mkdtempSync(join(tmpdir(), 'vane-')), out = join(root, stage);
  t.after(() => rmSync(root, { force: true, recursive: true }));
  build(stage, out);
  assert.throws(() => build(stage, out), /EEXIST/);
  const target = path => join(out, path.replace(/^BP\//, 'behavior_packs/vane/').replace(/^RP\//, 'resource_packs/vane/'));
  const file = path => JSON.parse(readFileSync(target(path)));
  const archive = join(out, 'vane.mcaddon');
  assert.equal(existsSync(archive), stage === 'bench' || stage === 'turn');
  if (existsSync(archive)) {
    const entries = unzipSync(readFileSync(archive));
    for (const [name, bytes] of Object.entries(entries)) assert.deepEqual(Buffer.from(bytes), readFileSync(target(name)));
    assert.ok(entries['RP/textures/particle/vane_dot.png']);
    assert.equal(Object.keys(entries).filter(k => k.endsWith('.particle.json')).length, rows.length);
  }
  return file;
}

test('The shipped signal uses the exact examples, declared locator and synced BP property', t => {
  const file = scenario(t, 'bench');
  const bp = file('BP/manifest.json'), rp = file('RP/manifest.json');
  assert.deepEqual(bp.modules.map(m => m.type), ['data']);
  assert.deepEqual(bp.dependencies, [{ uuid: rp.header.uuid, version: rp.header.version }]);
  const signal = file('BP/entities/signal.json')['minecraft:entity'];
  assert.equal(signal.description.properties['vane:active'].client_sync, true);
  assert.equal(signal.events['vane:on'].set_property['vane:active'], true);
  assert.equal(signal.events['vane:off'].set_property['vane:active'], false);
  const desc = file('RP/entity/signal.entity.json')['minecraft:client_entity'].description;
  const { particle_effects, animations, scripts } = desc;
  assert.deepEqual({ particle_effects, animations, scripts }, sample('Hook'));
  const controllers = file('RP/animation_controllers/vane.json').animation_controllers;
  assert.deepEqual(controllers[animations.light], sample('States'));
  const geo = file('RP/models/entity/signal.geo.json')['minecraft:geometry'][0];
  assert.deepEqual(geo.bones[0].locators.tip_spin, [0, 16, 0]);
  const effect = file('RP/particles/spin.particle.json').particle_effect;
  assert.equal(effect.description.identifier, particle_effects.spin);
  for (const [k, v] of Object.entries(sample('Emitter'))) assert.deepEqual(effect.components[k], v);
  assert.equal(picture('signal').readUInt32BE(16), 920);
});

test('Independent translation, rotation, lifetime and rate controls', t => {
  const bench = scenario(t, 'bench'), turn = scenario(t, 'turn');
  const components = (file, name) => file('RP/particles/' + name + '.particle.json').particle_effect.components;
  assert.deepEqual(rows.map(row => row.id), result.board.rows);
  const aliases = bench('RP/entity/meter.entity.json')['minecraft:client_entity'].description.particle_effects;
  const locators = bench('RP/models/entity/meter.geo.json')['minecraft:geometry'][0].bones[0].locators;
  const ac = bench('RP/animation_controllers/vane.json').animation_controllers['controller.animation.vane.meter'];
  for (const [i, { id }] of rows.entries()) {
    const entry = ac.states.lit.particle_effects[i];
    assert.equal(entry.bind_to_actor, undefined);
    assert.equal(aliases[entry.effect], 'vane:' + id);
    assert.deepEqual(locators[entry.locator], [0, 104 - 16 * i, 0]);
    const plain = components(bench, id), rotated = components(turn, id);
    assert.deepEqual(plain['minecraft:emitter_shape_point'].offset, [0, 0, 0]);
    assert.equal(rotated['minecraft:emitter_shape_point'].offset[0], id === 'loose' ? 0 : 1.25);
    assert.equal(Object.keys(plain).filter(k => k.startsWith('minecraft:emitter_rate_')).length, 1);
    assert.equal(Object.keys(plain).filter(k => k.startsWith('minecraft:emitter_lifetime_')).length, 1);
  }
  assert.equal(components(bench, 'trail')['minecraft:emitter_local_space'], undefined);
  assert.deepEqual(components(bench, 'follow')['minecraft:emitter_local_space'], { position: true });
  assert.deepEqual(components(bench, 'spin')['minecraft:emitter_local_space'], { position: true, rotation: true });
  assert.equal(components(bench, 'pin')['minecraft:particle_lifetime_expression'].max_lifetime, 60);
  assert.equal(components(turn, 'once')['minecraft:particle_lifetime_expression'].max_lifetime, 8);
});

test('Explicit true is isolated to diagnostic builds across both controller versions and locator conditions', t => {
  const legacy = scenario(t, 'legacy'), invalid = scenario(t, 'flags');
  const a = legacy('RP/animation_controllers/vane.json').animation_controllers['controller.animation.vane.signal'];
  assert.equal(a.states.lit.particle_effects[0].bind_to_actor, true);
  const rejected = [];
  for (const [i, [name, format, locator]] of matrix.entries()) {
    assert.equal(result.flags.rows[i], name);
    assert.equal(result.flags.locator[i], locator);
    assert.equal(result.flags.controllerFormat[i], format);
    for (const [j, suffix] of result.flags.columns.entries()) {
      const id = name + '_' + suffix;
      const doc = invalid('RP/animation_controllers/' + id + '.json');
      const entry = doc.animation_controllers['controller.animation.vane.' + id].states.lit.particle_effects[0];
      assert.equal(doc.format_version, format);
      assert.equal(entry.locator, locator ? 'tip_spin' : undefined);
      assert.equal(entry.bind_to_actor, [undefined, true, false][j]);
      if (entry.bind_to_actor === true) rejected.push(id);
    }
  }
  assert.deepEqual(rejected.sort(), result.diagnostics.flags.rejected);
});

test('Read back all fifteen unchanged board and flag captures and separate colored spans from overlapping particles', () => {
  for (const [key, pose] of Object.entries(result.board.poses)) assert.deepEqual(board(picture(key)), pose.centers, key);
  for (const [key, xs] of Object.entries(result.flags.poses)) assert.deepEqual(board(picture(key)), xs, key);
  assert.equal(Object.keys(result.board.poses).length + Object.keys(result.flags.poses).length, 15);
  const poses = result.board.poses;
  for (const frame of ['jump', 'slide']) {
    assert.deepEqual(poses[frame].centers[2], [345, 824]);
    assert.deepEqual(poses[frame].centers.slice(3), [[345], [345], [345], [345]]);
  }
  assert.deepEqual(poses.exit.centers, [[], [], [], [], [], [], [345]]);
  assert.deepEqual(poses.drift.centers, [[], [], [], [], [], [], [824]]);
  assert.deepEqual(result.flags.poses['flags-again'], result.flags.poses['flags-moved']);
  assert.deepEqual(result.flags.poses['flags-late'], [[314], [314], [314], [314]]);
});
