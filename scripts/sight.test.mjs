import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { unzipSync } from 'fflate';
import { cases, subject } from '../trials/addon-runtime/sight/actors.mjs';
import { build } from '../trials/addon-runtime/sight/build.mjs';
import { lights } from '../trials/addon-runtime/sight/lights.mjs';

const read = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8');

function pack(t, stage) {
  const tmp = mkdtempSync(join(tmpdir(), 'lookout-'));
  t.after(() => rmSync(tmp, { recursive: true, force: true }));
  const path = join(tmp, stage);
  build(stage, path);
  assert.throws(() => build(stage, path), /EEXIST/);
  const archive = unzipSync(readFileSync(join(path, 'lookout-' + stage + '.mcaddon')));
  const doc = name => JSON.parse(Buffer.from(archive[name]).toString());
  for (const [name, bytes] of Object.entries(archive)) {
    const [kind, ...pieces] = name.split('/');
    assert.ok(['RP', 'BP'].includes(kind) && !pieces.includes('..'));
    const root = kind === 'RP' ? 'resource_packs' : 'behavior_packs';
    assert.deepEqual(Buffer.from(bytes), readFileSync(join(path, root, 'sight', ...pieces)));
    if (name.endsWith('.json')) doc(name);
  }
  const bp = doc('BP/manifest.json');
  assert.equal(bp.dependencies[0].uuid, doc('RP/manifest.json').header.uuid);
  assert.notDeepEqual(archive['RP/textures/entity/sight_idle.png'], archive['RP/textures/entity/sight_alert.png']);
  return { archive, doc, bp };
}

test('Script-free and field packs use the same locomotion, player targeting and attack goals', t => {
  const field = pack(t, 'field'), sentry = pack(t, 'sentry');
  assert.equal(field.bp.dependencies[1].version, '2.12.0');
  assert.equal(sentry.bp.dependencies.length, 1);
  assert.ok(!Object.keys(sentry.archive).some(k => /scripts|player\.json/.test(k)));
  for (const locale of ['ko_KR', 'en_US']) {
    const lang = Buffer.from(sentry.archive['RP/texts/' + locale + '.lang']).toString();
    assert.match(lang, /^entity\.sight:chase\.name=.+/);
  }
  const excerpt = JSON.parse(read('src/examples/LookoutTarget.mdx').split('```json')[1].split('```')[0]);
  for (const pkg of [field, sentry]) {
    const { components, description } = pkg.doc('BP/entities/chase.json')['minecraft:entity'];
    for (const [id, data] of Object.entries(excerpt)) assert.deepEqual(components[id], data, id);
    assert.equal(description.properties['sight:lock'].client_sync, true);
    const rc = pkg.doc('RP/render_controllers/sentry.render_controllers.json');
    assert.match(rc.render_controllers['controller.render.sight'].textures[0], /sight:lock/);
  }
  for (const [name, settings] of Object.entries(cases)) {
    const bp = field.doc('BP/entities/' + name + '.json');
    assert.deepEqual(bp, subject(name, settings, true));
    const duration = settings.delay ?? 0.5;
    assert.deepEqual(bp['minecraft:entity'].components['minecraft:timer'].time, { min: duration, max: duration });
    const rp = field.doc('RP/entity/' + name + '.entity.json');
    assert.equal(rp['minecraft:client_entity'].description.identifier, bp['minecraft:entity'].description.identifier);
  }
});

const result = JSON.parse(read('trials/addon-runtime/results/sight.json'));
test('The script-free commands reproduce both selector checks in the recorded order', () => {
  const commands = read('trials/addon-runtime/sight/README.md').split(/\r?\n/).filter(line => line.startsWith('/'));
  const recorded = commands.map(command => command.slice(1)).filter(cmd => !/^(difficulty|gamerule|time) /.test(cmd));
  assert.equal(recorded.splice(2, 1)[0], 'tickingarea list');
  assert.deepEqual(recorded, result.standalone.commands);
});

function at(stage, name, distance = 90, dy = 0, screen = false) {
  const row = result.field.find(r => r.stage === stage && r.name === name && r.distance === distance &&
    r.dy === dy && r.screen === screen);
  assert.ok(row, [stage, name, distance, dy, screen].join(' '));
  return row;
}

test('The lock signal separates first acquisition, loss and movement on the same strip', () => {
  assert.equal(result.field.length, 42);
  for (const row of result.field) {
    assert.ok(cases[row.name]);
    assert.equal(row.maxDrift, 0);
    assert.equal(row.after.awake, true);
    assert.equal(row.after.seen, row.held > 0);
    assert.equal(row.first, row.changes[0] ?? null);
    const on = Array.from({ length: row.sampled }, (_, i) => row.changes.filter(t => t <= i + 1).length % 2);
    assert.equal(row.held, on.reduce((a, b) => a + b, 0));
    assert.equal(row.after.lock, !!on.at(-1));
  }
  assert.equal(at('mode', 'watch').held, 0);
  assert.equal(at('scan', 'watch').changes.length, 1);
  assert.equal(at('scan', 'close').first, null);
  for (const name of ['short', 'base', 'radius']) assert.equal(at('scan', name).held, 6);
  for (const name of ['narrow', 'uncapped', 'path']) assert.equal(at('scan', name).changes.length, 1);
  for (const name of ['watch', 'sprint', 'patrol']) assert.equal(at('route', name).after.distance, 90);
  assert.equal(at('route', 'watch').held, 93);
  assert.equal(at('route', 'chase').held, 96);
  for (const name of ['sprint', 'patrol']) {
    const row = at('route', name);
    assert.equal(row.held, 10);
    assert.equal(row.changes.length, 20);
    for (let i = 0; i < 20; i += 2) assert.equal(row.changes[i + 1] - row.changes[i], 1);
  }
  assert.equal(at('route', 'chase').after.distance, 72.792);
  const runs = result.field.filter(r => r.stage === 'chase');
  assert.deepEqual(runs.map(r => r.hit), [{ tick: 463, damage: 1 }, { tick: 470, damage: 1 }]);
  for (const r of runs) {
    assert.equal(r.changes.length, 1);
    assert.ok(r.path.every(([, z], i) => i === 0 || z < r.path[i - 1][1]));
  }
});

test('Measured boundaries, cover, crouching and temporary chunk activity are independent controls', () => {
  for (const [name, lo, hi] of [['close', 15.91, 15.92], ['exact', 89.985, 89.986]]) {
    assert.equal(at('edge', name, lo).after.seen, true);
    assert.equal(at('edge', name, hi).after.seen, false);
  }
  assert.equal(at('edge', 'hover', 89.99, 1.62).after.seen, true);
  assert.equal(at('edge', 'hover', 90, 1.62).after.seen, false);
  assert.equal(at('edge', 'fence').held, 6);
  assert.equal(at('scan', 'watch', 90, 0, true).held, 0);
  assert.equal(at('scan', 'blind', 90, 0, true).after.lock, true);
  const crouched = result.field.filter(r => r.stage === 'crouch' && r.sneaking === 60);
  assert.deepEqual(crouched.map(r => r.after.lock), [false, true, false, true]);
  assert.deepEqual(crouched.map(r => r.name), ['watch', 'steady', 'watch', 'steady']);
  const pause = result.schedule.find(r => r.kind === 'suspend');
  assert.equal(pause.unpinned.loaded90, false);
  assert.equal(pause.unpinned.near.awake, true);
  assert.equal(pause.unpinned.far.awake, false);
  assert.equal(pause.restored.lock, true);
  assert.equal(result.schedule.at(-1).pinned, false);
});

test('The client visor colors in four captures agree with the three server lock bits', () => {
  assert.equal(result.screens.length, 4);
  for (const frame of result.screens) {
    const bytes = readFileSync(new URL('../static/img/content/sight/' + frame.image + '.png', import.meta.url));
    assert.deepEqual(frame.states.map(([id]) => id), ['close', 'watch', 'blind']);
    assert.deepEqual(lights(bytes), frame.states.map(([, state]) => state.lock));
  }
});

test('The single sentry has a cyan idle visor and warm indicators in both approaches', () => {
  for (const image of ['idle', 'approach', 'chase']) {
    const bytes = readFileSync(new URL('../static/img/content/sight/' + image + '.png', import.meta.url));
    assert.deepEqual(lights(bytes, image), [image !== 'idle']);
  }
});
