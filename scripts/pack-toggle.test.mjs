import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative, sep } from 'node:path';
import { unzipSync } from 'fflate';
import { build } from '../trials/addon-runtime/pack-toggle.mjs';

const json = file => JSON.parse(readFileSync(file, 'utf8'));
const result = json('trials/addon-runtime/results/pack-toggle.json');
const view = step => result.displays.find(r => r.step === step);
const sample = (phase, group = result.primary) => group.find(r => r.phase === phase);
const example = name => readFileSync('src/examples/' + name + '.mdx', 'utf8').replaceAll('\r\n', '\n')
  .trim().split('\n\n```').map(s => s.replace(/^(?:```)?[a-z]+\n/, '').replace(/\n```$/, ''));
function fixture(t) {
  const temp = mkdtempSync(join(tmpdir(), 'toggle-'));
  t.after(() => rmSync(temp, { recursive: true, force: true }));
  const root = join(temp, 'lab');
  build(root);
  return (...parts) => join(root, ...parts);
}

test('toggle worlds use measured pack IDs, v3 strings and no experimental dependency', t => {
  const path = fixture(t);
  for (const [name, active] of Object.entries(result.active)) {
    for (const [i, dir] of ['behavior_packs', 'resource_packs'].entries()) {
      const stack = json(path(name, 'world_' + dir + '.json'));
      const id = active[i];
      assert.deepEqual(stack, id ? [{ pack_id: id, version: [1, 0, 0] }] : []);
      if (!id) continue;
      const pkg = json(path(name, dir, name, 'manifest.json'));
      assert.equal(pkg.header.uuid, id);
      assert.equal(pkg.header.min_engine_version, result.minimum);
      assert.equal(pkg.format_version, 3);
      assert.ok([pkg.header, ...pkg.modules].every(m => m.version === '1.0.0'));
      assert.equal(pkg.settings.length, 1);
      assert.equal(pkg.settings[0].type, 'toggle');
      assert.equal(pkg.settings[0].default, i === 0);
      assert.equal(pkg.settings[0].name, i === 0 || name === 'twins' ? 'aw:beacon' : 'aw:display');
      if (i === 0) assert.deepEqual(pkg.dependencies, [
        { uuid: active[1], version: '1.0.0' }, { module_name: '@minecraft/server', version: '2.12.0' },
      ]);
    }
  }
  assert.deepEqual(result.active.lamp[0], null);
});

test('downloadable packs match the world files and exclude all lab observers and errors', t => {
  const path = fixture(t);
  for (const [name, filename] of [['lamp', 'PocketLight.mcpack'], ['duet', 'TwinLights.mcaddon']]) {
    const zip = unzipSync(readFileSync(path(filename)));
    const files = [];
    for (const [i, dir] of ['behavior_packs', 'resource_packs'].entries()) {
      if (!result.active[name][i]) continue;
      const folder = path(name, dir, name);
      for (const entry of readdirSync(folder, { recursive: true, withFileTypes: true })) {
        if (!entry.isFile()) continue;
        const file = join(entry.parentPath, entry.name);
        const key = (name === 'lamp' ? '' : i === 0 ? 'LightBP/' : 'LightRP/') + relative(folder, file).split(sep).join('/');
        files.push(key);
        assert.deepEqual(Buffer.from(zip[key]), readFileSync(file));
        if (key.endsWith('.png')) assert.equal(Buffer.from(zip[key]).toString('hex', 0, 8), '89504e470d0a1a0a');
        else assert.doesNotMatch(readFileSync(file, 'utf8'), /probe\.js|aw:sample|AW-TOGGLE|aw:direct/);
      }
    }
    assert.deepEqual(Object.keys(zip).sort(), files.sort());
    if (name === 'lamp') assert.equal(files.length, 4);
  }
});

test('shared fragments reproduce the particle, synced property, script and texture order', t => {
  const path = fixture(t);
  const [toggle, billboard] = example('PackToggleParticle').map(JSON.parse);
  const rp = name => path('lamp/resource_packs/lamp', name);
  assert.deepEqual(toggle.settings, json(rp('manifest.json')).settings);
  const { particle_effect: particle } = json(rp('particles/pocket_light.particle.json'));
  const key = 'minecraft:particle_appearance_billboard';
  assert.deepEqual(billboard[key], particle.components[key]);
  assert.equal(particle.components['minecraft:emitter_rate_instant'].num_particles, 1);
  assert.equal(particle.components['minecraft:emitter_lifetime_once'].active_time, 1);
  assert.equal(particle.components['minecraft:particle_lifetime_expression'].max_lifetime, 180);
  const [props, code, query] = example('PackToggleRelay');
  const entity = json(path('duet/behavior_packs/duet/entities/toggle_board.json'))['minecraft:entity'];
  assert.deepEqual(JSON.parse(props).properties, entity.description.properties);
  assert.equal(entity.description.properties['aw:relay'].client_sync, true);
  assert.equal(readFileSync(path('duet/behavior_packs/duet/scripts/main.js'), 'utf8').trim(), code);
  const rc = json(path('duet/resource_packs/duet/render_controllers/toggle_board.render_controllers.json'))
    .render_controllers['controller.render.aw_toggle_board'];
  assert.deepEqual(rc.textures, ['Array.states[' + query + ']']);
  assert.deepEqual(rc.arrays.textures['Array.states'], ['Texture.off_off', 'Texture.on_off', 'Texture.off_on', 'Texture.on_on']);
});

test('separate keys cover four states, rejoin and the delay between a fresh read and the relay', () => {
  const phases = ['lab-initial', 'lab-both-off', 'lab-rp-on', 'lab-rejoin', 'lab-both-on'];
  assert.deepEqual(phases.map(k => Number(view(k).rp) + 2 * Number(view(k).bp)), [2, 0, 1, 1, 3]);
  for (const name of phases) {
    const row = sample(name);
    assert.deepEqual(row.values, { 'aw:beacon': view(name).bp });
    assert.equal(row.boards[0].relay, view(name).bp);
  }
  assert.equal(sample('copy').values['aw:beacon'], true);
  assert.equal(sample('copy').local['aw:beacon'], false);
  const changes = result.primary.filter(r => r.phase === 'changed' && r.boards.length > 0);
  assert.equal(changes.length, 6);
  for (const row of changes) assert.notEqual(row.values['aw:beacon'], row.boards[0].relay);
  assert.deepEqual(['duet-start', 'duet-rp-on', 'duet-bp-off', 'duet-rejoin', 'duet-reset'].map(k =>
    Number(view(k).rp) + 2 * Number(view(k).bp)), [2, 3, 1, 1, 0]);
});

test('same-name disagreement lasts through menu reopen in both directions and clears on rejoin', () => {
  for (const [flip, check, rejoin, value] of [['twins-bp', 'twins-rp-repeat', 'twins-rejoin', false],
    ['twins-bp-on', 'reopen-rp-off', 'twins-rejoin-again', true]]) {
    for (const name of [flip, check]) assert.equal(view(name).rp, value);
    assert.equal(sample(flip).values['aw:beacon'], value);
    assert.equal(view(rejoin).rp, !value);
    assert.equal(sample(rejoin).values['aw:beacon'], value);
    assert.equal(view(check).ui, value ? 'twins-rp-off-toggle' : 'twins-rp-toggle');
  }
  assert.equal(sample('invalid', result.repeat).error, 'InvalidArgumentError');
  assert.equal(sample('invalid', result.repeat).boards[0].direct, false);
  assert.equal(sample('sample', result.repeat).boards[0].direct, true);
  assert.equal(view('missing-bp-on').rp, false);
  assert.equal(view('missing-bp-on').bp, true);
});

test('capture references, chat counts, restarts and saved pack settings agree', () => {
  assert.equal(result.displays.length, 32);
  const shots = new Set(result.displays.flatMap(r => [r.gear, r.ui, r.img]).filter(Boolean));
  assert.equal(shots.size, 32);
  for (const key of shots) {
    const image = readFileSync('static/img/design/addon-runtime/pack-toggle-' + key + '.jpg');
    assert.equal(image.toString('hex', 0, 3), 'ffd8ff');
    assert.equal(image.toString('hex', image.length - 2), 'ffd9');
  }
  for (const [i, rows] of [result.primary, result.repeat].entries()) {
    const sessions = result.sessions[i];
    assert.equal(rows.length, [42, 11][i]);
    assert.equal(rows.filter(r => r.phase === 'early').length, sessions.serverSessions.length);
    assert.equal(rows.length - sessions.serverSessions.length * 2, sessions.textRows);
  }
  assert.deepEqual(result.persisted.globalResourceAfterFirst.map(r => r.pack_id),
    [result.active.lamp[1], result.active.duetlab[1]]);
  assert.deepEqual(result.persisted.globalResourceAfterSecond, []);
  assert.deepEqual(result.persisted.duetBehaviorAfterSecond, [{ pack_id: result.active.duet[0], values: { 'aw:beacon': false } }]);
  assert.deepEqual(result.displays.filter(r => r.scene === 'lamp').map(r => r.rp), [false, true, false, true, true, true, false]);
});
