import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { unzipSync } from 'fflate';
import { generate, sidebar } from '../trials/addon-runtime/outpost/build.mjs';
import { measure, crop } from '../trials/addon-runtime/outpost/measure.mjs';
import { decode } from '../trials/addon-runtime/emberclock/measure.mjs';

const read = f => readFileSync(f, 'utf8');
const script = read('trials/addon-runtime/outpost/main.js');
const record = JSON.parse(read('trials/addon-runtime/results/outpost.json'));
const gallery = record.source;
const byName = name => record.captures.find(c => c.file === name + '.png');
const keys = ['+Water', '+Power', '+Food'];

test('paired archives use the same script and differ by the optional sidebar resources', t => {
  const root = mkdtempSync(join(tmpdir(), 'outpost-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  for (const mode of ['release', 'stock']) {
    const dir = join(root, mode);
    generate(dir, mode);
    const files = unzipSync(readFileSync(join(dir, 'Outpost.mcaddon')));
    const bp = unzipSync(files['Outpost-behavior.mcpack']);
    const rp = unzipSync(files['Outpost-resource.mcpack']);
    const manifest = p => JSON.parse(Buffer.from(p['manifest.json']));
    assert.deepEqual(manifest(bp).dependencies, [
      { uuid: manifest(rp).header.uuid, version: [1, 0, 0] },
      { module_name: '@minecraft/server', version: '2.12.0' },
    ]);
    for (const p of [bp, rp]) assert.deepEqual(manifest(p).header.min_engine_version, record.engineMinimum);
    assert.equal(Buffer.from(bp['scripts/main.js']).toString(), script);
    assert.doesNotMatch(script, /onScreenDisplay|setTitle|setActionBar|runCommand|removeObjective/);
    if (mode === 'stock') assert.deepEqual(Object.keys(rp), ['manifest.json']);
    else {
      assert.deepEqual(JSON.parse(Buffer.from(rp['ui/scoreboards.json'])), sidebar());
      assert.equal(Object.keys(rp).filter(k => k.endsWith('.png')).length, 4);
    }
  }
});

test('the card uses both three-index columns, matches all three keys and hides stock elements conditionally', () => {
  const ui = sidebar();
  const columns = ui.scoreboard_sidebar.modifications[0].value;
  for (const [i, name] of ['scoreboard_players', 'scoreboard_scores'].entries()) {
    const p = Object.values(columns[i])[0];
    assert.deepEqual(p.size, [0, 0]);
    assert.equal(p.collection_name, name);
    assert.deepEqual(p.controls.map(c => Object.values(c)[0].collection_index), [0, 1, 2]);
  }
  const state = columns[2].outpost_state;
  const expressions = Object.fromEntries(state.bindings.map(b => [b.target_property_name, b.source_property_name]));
  for (const key of keys) {
    const name = '#' + key.slice(1).toLowerCase();
    for (let i = 0; i < 3; i++) {
      assert.equal(expressions[name + i], "(#score" + i + " * (#name" + i + " = '" + key + "'))");
      assert.ok(expressions[name + '_present'].includes('#name' + i));
    }
    assert.ok(expressions['#outpost_match'].includes(name + '_present'));
  }
  assert.ok(expressions['#outpost_shape'].includes('#scoreboard_sidebar_size = 3'));
  for (const stock of ['main', 'displayed_objective_background']) {
    const b = ui['scoreboard_sidebar/' + stock].modifications[0].value[0];
    assert.equal(b.source_property_name, '(not #outpost_match)');
    assert.equal(b.target_property_name, '#visible');
  }
  const json = read('src/examples/Outpost.mdx').split('```json')[1].split('```')[0];
  for (const b of JSON.parse(json)) assert.deepEqual(state.bindings.find(x => x.target_property_name === b.target_property_name), b);
});

// Run the actual sender against a small in-memory scoreboard. No game evidence is inferred from this fixture.
function fixture() {
  let current, callback;
  const props = new Map(), objectives = new Map(), sent = [], timers = [], writes = [];
  function addObjective(id, displayName) {
    const scores = new Map();
    const objective = {
      id, displayName, scores,
      getParticipants: () => [...scores.keys()].map(displayName => ({ type: 'fake', displayName })),
      getScore: name => scores.get(name),
      setScore(name, value) { scores.set(name, value); writes.push([name, value]); },
    };
    objectives.set(id, objective);
    return objective;
  }
  const scoreboard = {
    addObjective, getObjective: id => objectives.get(id),
    getObjectiveAtDisplaySlot: () => current && { objective: current },
    setObjectiveAtDisplaySlot: (_, spec) => { current = spec.objective; },
    clearObjectiveAtDisplaySlot: () => { current = undefined; },
  };
  const world = { scoreboard, getDynamicProperty: key => props.get(key), setDynamicProperty: (k, v) => props.set(k, v) };
  const system = { afterEvents: { scriptEventReceive: { subscribe: cb => { callback = cb; } } },
    runTimeout: (cb, ticks) => timers.push({ cb, ticks }) };
  const body = script.slice(script.indexOf('const slot =')).replace('export function', 'function');
  const load = new Function('world', 'system', 'DisplaySlotId', 'ScoreboardIdentityType',
    'PlayerPermissionLevel', body + '\nreturn {execute, setSupplies, active, read};');
  const sender = load(world, system, { Sidebar: 'sidebar' }, { FakePlayer: 'fake' }, { Operator: 2 });
  return { ...sender, writes, timers, addObjective, sent,
    display: objective => scoreboard.setObjectiveAtDisplaySlot('sidebar', { objective }),
    event: (message, level = 2) => callback({ id: 'aw:outpost', message,
      sourceEntity: { typeId: 'minecraft:player', playerPermissionLevel: level, sendMessage: m => sent.push(m) } }) };
}

test('independent updates write only changes, reject malformed input together and wait while hidden', () => {
  const a = fixture();
  a.event('show', 1);
  assert.equal(a.active(), undefined);
  a.event('show');
  assert.deepEqual([...a.active().scores], [['+Water', 18], ['+Power', 54], ['+Food', 91]]);
  a.writes.length = 0;
  a.event('power 0');
  a.event('power 0');
  for (const input of ['water -1', 'set 1 2 101', 'set 1 2', 'food 5.1', 'power 01']) a.event(input);
  assert.equal(a.sent.length, 5);
  assert.equal(a.setSupplies({ water: 1, food: NaN }), 'invalid');
  assert.equal(a.setSupplies({ moon: 20 }), 'invalid');
  assert.deepEqual(a.read(), [18, 0, 91]);
  assert.deepEqual(a.writes, [['+Power', 0]]);
  a.event('off');
  assert.equal(a.setSupplies({ water: 100, food: 0 }), 'stored');
  assert.equal(a.active(), undefined);
  assert.equal(a.writes.length, 1);
  a.event('show');
  assert.deepEqual([...a.active().scores.values()], [100, 0, 0]);
});

test('matching text cannot grant the script ownership and a fourth row suspends writes', () => {
  const a = fixture();
  const foreign = a.addObjective('aw_outpost', 'Outpost');
  keys.forEach(k => foreign.scores.set(k, 77));
  assert.equal(a.execute('show'), 'reserved');
  a.display(foreign);
  assert.equal(a.execute('show'), 'busy');
  assert.equal(a.execute('off'), 'paused');
  assert.equal(a.execute('food 55'), 'stored');
  assert.deepEqual(a.writes, []);
  const b = fixture();
  b.event('show');
  b.active().scores.set('+Extra', 16);
  b.event('water 3');
  assert.equal(b.active().getScore('+Water'), 18);
  assert.equal(b.execute('off'), 'paused');
  b.active().scores.delete('+Extra');
  b.event('show');
  assert.equal(b.active().getScore('+Water'), 3);
});

test('demo checks ownership every step and a manual edit cancels queued writes', () => {
  const a = fixture();
  a.event('demo');
  assert.deepEqual(a.timers.map(t => t.ticks), [1, 41, 81, 121, 161, 201]);
  a.timers.shift().cb();
  const own = a.active(), other = a.addObjective('relay', 'Relay');
  a.display(other);
  a.timers.shift().cb();
  assert.equal(a.active(), other);
  a.display(own);
  a.timers.shift().cb();
  assert.deepEqual(a.read(), [18, 54, 91]);
  const b = fixture();
  b.event('demo');
  b.event('food 11');
  for (const t of b.timers) t.cb();
  assert.deepEqual(b.read(), [18, 54, 11]);
});

test('all six rankings, ties and limits are distinct captures with measured, fixed-position bars', () => {
  const permutations = record.captures.filter(c => c.card && [...c.card].sort().join() === '18,54,91');
  assert.equal(new Set(permutations.map(c => c.card.join())).size, 6);
  const sorted = record.captures.map(c => c.file).sort();
  assert.deepEqual(sorted, readdirSync(gallery).sort());
  for (const { file, pixels, card } of record.captures) {
    const name = file.slice(0, -4);
    assert.deepEqual(measure(name), pixels, name);
    if (card) card.forEach((value, i) => assert.ok(Math.abs(pixels[i] - 401 * value / 100) <= 1.5, name));
    else assert.deepEqual(pixels, [0, 0, 0]);
  }
  assert.deepEqual(byName('three-tied').pixels, [200, 200, 200]);
  assert.deepEqual(byName('ends').pixels, [0, 401, 0]);
  assert.deepEqual(byName('empty').pixels, [0, 0, 0]);
  assert.deepEqual(byName('full').pixels, [401, 401, 401]);
});

test('titles, Pocket and re-entry preserve all three colored glyphs and the fixed row labels', () => {
  const first = decode(gallery + 'start.png');
  for (const { file, card } of record.captures) {
    if (!card) continue;
    const [left, top] = crop(file.slice(0, -4));
    const sample = decode(gallery + file);
    for (let i = 0; i < 3; i++) {
      for (let x = 1430; x < 1620; x += 3) for (let y = 453 + 78*i; y < 488 + 78*i; y += 3) {
        assert.equal(sample(x - left, y - top), first(x - 1382, y - 345), file);
      }
    }
  }
  assert.deepEqual(byName('rejoin').card, byName('before-exit').card);
  assert.deepEqual(byName('invalid').pixels, byName('food-only').pixels);
});
