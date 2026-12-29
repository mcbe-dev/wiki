import test from 'node:test';
import { confirmPick } from '../trials/addon-runtime/confirm-flow.mjs';
import { revision as chestRevision } from '../trials/addon-runtime/chest-kit.mjs';
import { clockFiles } from '../trials/addon-runtime/clock-files.mjs';
import { dialFiles } from '../trials/addon-runtime/dial-files.mjs';
import { dialSeries } from '../trials/addon-runtime/dial-series.mjs';
import { owlFiles } from '../trials/addon-runtime/owl-files.mjs';
import { headTurns } from '../trials/addon-runtime/owl-turns.mjs';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, basename } from 'node:path';
import { unzipSync } from 'fflate';
import { generate, layouts, lifeCases } from '../trials/addon-runtime/packs.mjs';
import { items, legacyIds } from '../trials/addon-runtime/item-ui.mjs';
import { archive } from '../trials/addon-runtime/world.mjs';
import { versions, inputFiles, intervals, packagePlan } from '../trials/addon-runtime/api-check.mjs';
import { planCity } from '../trials/addon-runtime/city-plan.mjs';
import { mergePlayer, parsePlayer } from '../trials/addon-runtime/player-merge.mjs';
import { clientPlayer, serverPlayer } from '../trials/addon-runtime/weave-layers.mjs';
import { trailEffects } from '../trials/addon-runtime/trail-effects.mjs';
import { summarizeTrail } from '../trials/addon-runtime/trail-summary.mjs';
import { nozzleEffects } from '../trials/addon-runtime/nozzle-effects.mjs';
import { partition, snapshots } from '../trials/addon-runtime/snapshots.mjs';
import { friendlyHit } from '../trials/addon-runtime/ally.mjs';
import { roles, setRole } from '../trials/addon-runtime/roles.mjs';
import { newSteps } from '../trials/addon-runtime/new-steps.mjs';
import { findDoorMarker } from '../trials/addon-runtime/find-marker.mjs';
import { xyTitle } from '../trials/addon-runtime/title-pin.mjs';
import { outcropFiles, outcropModes } from '../trials/addon-runtime/outcrop.mjs';
import { readOutcrop } from '../trials/addon-runtime/outcrop-log.mjs';
import { makeQueue } from '../trials/addon-runtime/queue.mjs';
import { makePalette, schemaFor, translate } from '../trials/addon-runtime/palette.mjs';
import { scanLog, surveySource } from '../trials/addon-runtime/chunk-log.mjs';

const result = name => JSON.parse(readFileSync(new URL('../trials/addon-runtime/results/' + name + '.json', import.meta.url)));
const read = (...parts) => JSON.parse(readFileSync(join(...parts)));
const values = r => [r.world[0], r.player[0], r.item[0]];
const original = ['a1', 'a2', 'a3'];
const empty = [null, null, null];

function scratch(t) {
  const parent = realpathSync(tmpdir());
  const dir = mkdtempSync(join(parent, 'wiki-runtime-'));
  t.after(() => {
    const path = realpathSync(dir);
    assert.equal(dirname(path), parent);
    assert.match(basename(path), /^wiki-runtime-[a-z0-9]+$/i);
    rmSync(path, { recursive: true, force: true });
  });
  return dir;
}

test('trial packs vary the specified UUID only and preserve active pack order', t => {
  const root = scratch(t);
  generate(root);
  assert.throws(() => generate(root), { code: 'EEXIST' });
  const get = (id, bp) => read(root, id, 'behavior_packs', bp, 'manifest.json');
  const uuids = m => [m.header, ...m.modules].map(part => part.uuid);
  const ids = uuids(get('seed', 'store'));
  const changed = (id, name, reference) => uuids(get(id, name)).flatMap((v, i) => v === reference[i] ? [] : [i]);
  for (const [id, indexes] of Object.entries({
    version: [], header: [0], data: [1], script: [2], other: [0, 1, 2], restore: []
  })) assert.deepEqual(changed(id, 'store', ids), indexes, id);
  assert.deepEqual(get('version', 'store').header.version, [1, 0, 1]);
  assert.deepEqual(read(root, 'removed', 'world_behavior_packs.json'), []);
  for (const order of ['AB', 'BA']) {
    const id = 'two-' + order;
    assert.deepEqual(read(root, id, 'world_behavior_packs.json').map(p => p.pack_id),
      [...order].map(role => get('two-AB', 'events-' + role).header.uuid));
  }
  const locker = uuids(get('locker-seed', 'locker-A'));
  assert.deepEqual(changed('locker-script', 'locker-A', locker), [2]);
  assert.deepEqual(changed('locker-header', 'locker-A', locker), [0]);
  for (const [id, groups] of Object.entries(layouts)) {
    const file = read(root, 'block-matrix', 'behavior_packs/hooks/blocks', id + '.json');
    const def = file['minecraft:block'];
    assert.equal(file.format_version, '1.26.30');
    assert.equal(def.components['aw:a'].label, 'a_base');
    assert.deepEqual(def.permutations.map(p => Object.keys(p.components).map(k =>
      k === 'minecraft:light_emission' ? 'v' : k.slice(3)).join('')), groups);
  }
  const storage = result('storage').find(r => r.id === 'seed');
  for (const [key, id] of [[1, ids[0]], [2, ids[0]], [3, ids[2]]]) {
    assert.ok(storage.save.seen.some(([uuid, props]) => uuid === id && props['aw:a'] === key));
  }
});

test('world export does not modify the source, include its DB by default or overwrite existing output', t => {
  const root = scratch(t);
  generate(root);
  const tag = (n, key, value) => Buffer.from([n, key.length, 0, ...Buffer.from(key), ...value]);
  const flags = ['MultiplayerGame', 'MultiplayerGameIntent', 'LANBroadcast', 'LANBroadcastIntent',
    'experiments_ever_used', 'saved_with_toggled_experiments'];
  const data = Buffer.concat([Buffer.alloc(8), ...flags.slice(0, 4).map(k => tag(1, k, [0])),
    tag(10, 'experiments', []), ...flags.slice(4).map(k => tag(1, k, [0])), Buffer.from([0]),
    tag(1, 'commandsEnabled', [1]), tag(3, 'GameType', [1, 0, 0, 0]),
    tag(3, 'Generator', [2, 0, 0, 0]), tag(4, 'RandomSeed', Buffer.alloc(8)),
    tag(4, 'LastPlayed', Buffer.alloc(8)), tag(8, 'LevelName', [1, 0, 65])]);
  data.writeUInt32LE(data.length - 8, 4);
  const src = join(root, 'level.dat');
  const dest = join(root, '새 시험.mcworld');
  writeFileSync(src, data);
  const run = () => archive(join(root, 'forms'), root, dest);
  run();
  assert.deepEqual(readFileSync(src), data);
  const zip = unzipSync(readFileSync(dest));
  assert.ok(zip['resource_packs/grid/ui/server_form.json']);
  assert.ok(zip['behavior_packs/forms/scripts/main.js']);
  assert.equal(Buffer.from(zip['levelname.txt']).toString(), '새 시험');
  const level = Buffer.from(zip['level.dat']);
  assert.equal(level.readUInt32LE(4), level.length - 8);
  assert.ok(level.includes(Buffer.from('새 시험')));
  assert.ok(!Object.keys(zip).some(k => k.startsWith('db/')));
  assert.throws(run, { code: 'EEXIST' });
  const copy = join(root, 'copy.mcworld');
  const scene = join(root, 'gen-matched');
  mkdirSync(join(root, 'db'));
  writeFileSync(join(root, 'db', 'LOCK'), 'test');
  assert.throws(() => archive(scene, root, copy, '--copy-db'), /Missing saved database/);
  writeFileSync(join(root, 'db', 'CURRENT'), 'trial');
  archive(scene, root, copy, '--copy-db');
  const saved = unzipSync(readFileSync(copy));
  assert.equal(Buffer.from(saved['db/CURRENT']).toString(), 'trial');
  assert.equal(saved['db/LOCK'], undefined);
  const terrain = join(root, 'terrain.mcworld');
  archive(scene, root, terrain, '--terrain');
  const fresh = unzipSync(readFileSync(terrain));
  const settings = Buffer.from(fresh['level.dat']);
  assert.equal(settings.readInt32LE(settings.indexOf('Generator') + 'Generator'.length), 1);
  assert.equal(settings.readBigInt64LE(settings.indexOf('RandomSeed') + 'RandomSeed'.length), 122871n);
  assert.equal(fresh['db/CURRENT'], undefined);
  const alternate = join(root, 'alternate.mcworld');
  assert.throws(() => archive(scene, root, alternate, '--terrain=11.5'), /Unknown world option/);
  assert.throws(() => archive(scene, root, alternate, '--terrain=9223372036854775808'), RangeError);
  archive(scene, root, alternate, '--terrain=-122871');
  const changed = unzipSync(readFileSync(alternate));
  const altLevel = Buffer.from(changed['level.dat']);
  assert.equal(altLevel.readBigInt64LE(altLevel.indexOf('RandomSeed') + 'RandomSeed'.length), -122871n);
  assert.equal(changed['db/CURRENT'], undefined);
  const upcoming = join(root, 'upcoming.mcworld');
  archive(join(root, 'drops'), root, upcoming, '--upcoming');
  const toggled = unzipSync(readFileSync(upcoming));
  const testLevel = Buffer.from(toggled['level.dat']);
  assert.equal(testLevel.readUInt32LE(4), testLevel.length - 8);
  assert.ok(testLevel.includes(Buffer.concat([tag(10, 'experiments', []),
    ...flags.slice(4).map(k => tag(1, k, [1])), tag(1, 'upcoming_creator_features', [1]), Buffer.from([0])])));
  assert.equal(toggled['db/CURRENT'], undefined);
  assert.ok(!level.includes(Buffer.from('upcoming_creator_features')));
  assert.deepEqual(readFileSync(src), data);
  assert.throws(() => archive(scene, root, copy, '--other'), /Unknown world option/);
  data[data.indexOf('MultiplayerGame') + 'MultiplayerGame'.length] = 1;
  writeFileSync(src, data);
  assert.throws(run, /MultiplayerGame/);
});

test('storage records distinguish missing keys, explicit clears and restoration after a pack change', () => {
  const saves = result('storage');
  const first = (id, pack) => saves.find(r => r.id === id).rows.find(r => r.op === 'read' && (!pack || r.pack === pack));
  for (const id of ['seed', 'v1', 'd1', 'r1', 'r2']) assert.deepEqual(values(first(id)), original, id);
  assert.deepEqual(values(first('s1')), ['a1', 'a2', null]);
  assert.deepEqual(values(first('h1')), [null, null, 'a3']);
  assert.deepEqual(values(first('o1')), empty);
  assert.deepEqual(saves.find(r => r.id === 'z1').save.active, []);
  const both = saves.find(r => r.id === 'b1').rows;
  assert.deepEqual(both.filter(r => r.op.startsWith('clear')).map(values),
    [[null, 'a2', 'a3'], [null, null, 'a3'], empty]);
  assert.deepEqual(values(first('b2', 'a')), empty);
  assert.deepEqual(values(first('b2', 'b')), ['b1', 'b2', 'b3']);
  assert.deepEqual(result('storage-held').map(r => r.excluded), Array(2).fill('activation-not-verified'));
});

test('capacity records compare every key, including the post-save read and failed replacement', () => {
  const [write, read] = result('capacity');
  for (const [trial, expected] of [[write, ['world', 'player', 'stand', 'detached']], [read, ['world', 'player', 'stand']]]) {
    const entries = trial.rows.filter(r => r.op === trial.op);
    assert.deepEqual(entries.map(r => r.target), expected);
    for (const row of entries) {
      const count = row.target === 'world' ? 33 : 5;
      assert.equal(row.width, 32000);
      assert.equal(row.bytes, (row.width + 8) * count);
      assert.equal(row.failure, null);
      assert.deepEqual([row.ids, row.good], [count, count]);
      assert.equal(row.begin, trial === write ? 0 : row.bytes);
    }
  }
  assert.deepEqual(write.rows.filter(r => r.op === 'single').map(r => [r.size, r.read, !!r.error]),
    [[32767, 32767, false], [32768, 32767, true]]);
});

test('block rows require one physical input per state, including when a hook stays silent', () => {
  const data = result('blocks');
  const valid = data.filter(r => !r.excluded);
  assert.equal(valid.length, 28);
  assert.deepEqual(data.filter(r => r.excluded).map(r => r.excluded).sort(),
    ['missingInput', 'multipleInputs', 'multipleInputs', 'pilot', 'placement']);
  for (const [name, groups] of Object.entries(layouts)) {
    const group = groups.filter(g => g !== 'v').at(-1) ?? '';
    const labels = [...(group.includes('a') ? [] : ['a_base']), ...[...group].map(c => c + '_state')];
    const use = group === 'c' ? [] : labels.filter(s => s !== 'c_state');
    const runs = valid.filter(r => r.rows[0].id === name);
    assert.equal(runs.filter(r => r.rows[0].pack === 'matrix').length, 2, name);
    assert.equal(runs.filter(r => r.rows[0].pack === name).length, ['base', 'add', 'repeat'].includes(name) ? 2 : 0);
    for (const { id, rows } of runs) {
      assert.deepEqual(rows.map(r => r.op), ['armed', 'empty', 'read', 'read', 'read'], id);
      const events = i => rows[i].events.map(e => e.slice(1));
      const off = [['input', true, false, null], ['use', 'a_base', false]];
      assert.deepEqual(events(1), [['placing', 'a_base', false], ['placed', 'a_base', false], ['placeInput', 'aw:' + name, false]], id);
      assert.deepEqual(events(2), off, id);
      assert.deepEqual(events(3), [['set', false, true], ...labels.map(k => ['change', k, false, true]),
        ['input', true, true, null], ...use.map(k => ['use', k, true])], id);
      assert.deepEqual(events(4), [['set', true, false], ['change', 'a_base', true, false], ...off], id);
    }
  }
});

test('cancellation: verify every callback, after-event count and final block for both orders', () => {
  const runs = result('events');
  const configs = result('event-packs');
  const masks = ['--', '1-', '-1', '10', '01', '00', '11'];
  const kinds = {
    blast: [['minecraft:glass', null], ['minecraft:air', null]],
    break: [['minecraft:stone', null], ['minecraft:air', null]],
    use: [['minecraft:lever', false], ['minecraft:lever', true]]
  };
  assert.equal(runs.length, 168);
  assert.deepEqual(configs.map(c => c.scenario), ['one-AB', 'one-BA', 'two-AB', 'two-BA']);
  for (const { id, scenario, active } of configs) {
    const [group, order] = scenario.split('-');
    const split = group === 'two';
    assert.deepEqual(active.map(a => a[0]), (split ? [...order] : [order]).map(k => 'events-' + k + ':header'));
    for (const [kind, states] of Object.entries(kinds)) {
      for (const series of [1, 2]) {
        const trials = runs.filter(r => r.id === id && r.kind === kind && r.series === series);
        assert.deepEqual(trials.map(r => r.mask), series === 1 ? masks : [...masks].reverse());
        for (const { mask, rows } of trials) {
          const context = [id, kind, series, mask].join(' ');
          const last = rows.at(-1);
          const before = rows.filter(r => r.op === 'before');
          assert.equal(rows[0].op, 'armed', context);
          assert.deepEqual(rows[0].initial, states[0], context);
          assert.ok(rows.every(r => r.pack === scenario && r.kind === kind && r.run === String(series) && r.mask === mask));
          const expected = [];
          let cancel = false;
          for (const who of order) {
            const enter = cancel;
            const action = mask[who === 'A' ? 0 : 1];
            if (action !== '-') cancel = action === '1';
            expected.push([who, enter, cancel, !split && expected.length ? true : null]);
            if (cancel && split) break;
          }
          assert.deepEqual(before.map(r => [r.who, r.enter, r.leave, r.same]), expected, context);
          if (kind === 'use') assert.ok(before.every(r => r.firstInput === true));
          if (kind === 'blast') {
            assert.ok(before.every(r => r.impacted === 1));
            assert.deepEqual(rows.filter(r => r.op === 'created').map(r => r.created), [!cancel], context);
          }
          assert.equal(last.op, 'result');
          assert.deepEqual(last.end, states[Number(!cancel)], context);
          assert.equal(last.after, Number(!cancel), context);
          assert.equal(rows.filter(r => r.op === 'after').length, last.after);
        }
      }
    }
  }
  for (const { rows, excluded } of result('events-held')) {
    const before = rows.filter(r => r.op === 'before');
    if (excluded === 'pilot') assert.equal(rows[0].run, 'pilot');
    else if (excluded === 'missingInput') assert.equal(before.length, 0);
    else assert.ok(before.some(r => r.firstInput === false) || new Set(before.map(r => r.who)).size < before.length);
  }
});

test('block storage accounts per header, preserves failed writes and resets on type changes', () => {
  const runs = result('locker');
  const group = (id, sequence) => runs.find(row => row.id === id && row.sequence === sequence).rows;
  const reads = rows => rows.filter(r => r.op === 'read');
  for (const seq of [1, 2]) {
    const rows = group('l1', seq);
    const writes = rows.filter(r => r.op === 'set');
    assert.ok(writes.every(r => r.role === (seq === 1 ? 'A' : 'B')));
    const entry = label => writes.find(r => r.label === label);
    assert.deepEqual(writes.map(r => r.bytes),
      [28, 28, 28, 28, 37, 38, 1024, 1024, 1024, 1024, 0, 1024, 0, 512, 1024, 1024, 512, 1024, 0]);
    assert.deepEqual(writes.filter(r => r.error).map(r => [r.label, r.before, r.read]),
      [['over', 1024, 987], ['ko-plus', 1024, 329], ['one-over', 1024, 475]]);
    assert.ok(writes.every(r => r.error ? !r.match && /storage limit exceeded/.test(r.error) : r.match || r.label === 'vector'));
    assert.equal(entry('integer').read, 16777217);
    assert.equal(entry('vector').read.x, 16777216);
    assert.equal(entry('long').keyLength, 96);
    assert.equal(Buffer.byteLength('가'.repeat(entry('ko').read)) + 37, 1024);
    const n = rows.find(r => r.op === 'numbers');
    assert.deepEqual([n.saved, n.bytes, n.last, n.extra], [36, 1008, 35, null]);
    assert.match(n.error, /storage limit exceeded/);
    assert.equal(rows.find(r => r.op === 'clean').bytes, 0);
  }
  const filled = reads(group('l1', 2));
  assert.deepEqual(filled.map(r => [r.role, r.bytes, !!r.full]),
    [['A', 1024, true], ['B', 1024, true], ['A', 0, false], ['B', 1024, true], ['A', 0, false], ['B', 0, false]]);
  const states = reads(group('l1', 3));
  assert.deepEqual(states.map(r => r.on), [true, true, false, false, true, true]);
  assert.ok(states.every(r => r.value === r.role + '-3' && r.bytes === 68 && r.serial === 16777217));
  for (const id of ['l1', 'l2', 'l3', 'l4']) {
    const saved = reads(group(id, id === 'l1' ? 4 : 1));
    assert.deepEqual(saved.map(r => [r.role, r.on, r.value, r.serial]), [
      ['A', true, id === 'l3' ? null : 'A-3', id === 'l3' ? null : 16777217], ['B', true, 'B-3', 16777217]
    ]);
  }
  for (const run of [2, 3]) {
    const rows = group('l4', run);
    for (const role of ['A', 'B']) {
      const mine = rows.filter(r => r.role === role);
      const v = role + '-' + run;
      assert.deepEqual(reads(mine).map(r => [r.type, r.value]), [
        ['aw:locker', v], ['aw:other_locker', null], ['aw:locker', null], ['minecraft:air', null], ['aw:locker', null]
      ]);
      assert.deepEqual(mine.filter(r => r.op === 'breaking' || r.op === 'broken').map(r => [r.op, r.type, r.value]),
        [['breaking', 'aw:locker', v], ['broken', 'minecraft:air', null]]);
    }
  }
});

test('form grids separate current row count from option index and blank labels', () => {
  const forms = result('forms');
  const sequence = ['30', '4', '30', '4', '30', '93', '4', 'mixed', 'mixed', '4'];
  const mixed = ['header', 'button', 'label', 'button', 'divider', 'button', 'button'];
  assert.deepEqual(forms.map(r => r.size), [...sequence, ...sequence]);
  const cache = new Set();
  for (const [i, sample] of forms.entries()) {
    const { mode, size, request, response, index, labels, visible, rows } = sample;
    const n = size === 'mixed' ? mixed.length : Number(size);
    const buttons = size === 'mixed' ? 4 : n;
    assert.equal(mode, i < 10 ? 'new' : 'reuse');
    assert.deepEqual(rows.map(r => [r.op, r.cached, r.mode, r.run, r.size]),
      ['open', 'answer'].map(op => [op, cache.has(size), mode, String(i + 1), size]));
    if (mode === 'reuse') cache.add(size);
    assert.equal(request.id, response.id);
    assert.deepEqual([request.key, request.content, request.length, request.buttons], ['elements', size, n, buttons]);
    if (size === 'mixed') assert.deepEqual(request.order, mixed);
    assert.deepEqual(labels, { A: n, V: null, W: n });
    assert.deepEqual(visible, { A: n, V: 0, W: n });
    assert.equal(sample.pressed, i % 2 ? 'W' : 'A');
    assert.equal(index, n - 1);
    const bytes = Buffer.from(response.hex.replaceAll(' ', ''), 'hex');
    assert.deepEqual([...bytes.subarray(0, 2)], [request.id, 1]);
    assert.equal(JSON.parse(bytes.subarray(3, 3 + bytes[2]).toString()), response.answer);
    assert.equal(rows[1].canceled, false);
    assert.equal(rows[1].selection, response.answer);
    assert.equal(response.answer, buttons - 1);
  }
});

test('item registry deltas and visible textures follow the active packs in both orders', () => {
  const data = result('items');
  const baseline = new Map(data[0].positions);
  assert.deepEqual(data.map(s => s.id), ['i0', 'i1', 'i2', 'i3', 'i4']);
  assert.deepEqual([...baseline.values()], Array.from({ length: 39 }, (_, i) => i + 850));
  assert.equal(baseline.get('minecraft:end_crystal'), 853);
  assert.equal(baseline.get('minecraft:ice_ball'), 854);
  assert.equal(baseline.get('minecraft:apple'), 887);
  const icons = new Map(Object.values(items).flat().map(([, id, texture]) => ['aw:' + id, texture]));
  const byNumber = positions => {
    const names = new Map(positions.map(([name, n]) => [n, name]));
    return n => icons.get(names.get(n)) ?? names.get(n)?.slice('minecraft:'.length);
  };
  for (const [index, run] of data.entries()) {
    const roles = [['none'], ['A'], ['A', 'B'], ['B', 'A'], ['none']][index];
    assert.deepEqual(run.ready.map(r => r.role), roles);
    assert.deepEqual(run.active.map(([name]) => name), roles.map(role => 'items-' + role + ':header'));
    const custom = roles.flatMap(role => (items[role] ?? []).map(([, name]) => 'aw:' + name));
    assert.deepEqual(run.added, custom);
    assert.deepEqual(run.missing, []);
    assert.deepEqual(run.outside, []);
    assert.equal(run.count, 2109 + custom.length);
    assert.equal(run.changed, custom.length ? 35 : 0);
    assert.deepEqual(run.delta, custom.length ? { 0: 2074, [custom.length]: 35 } : { 0: 2109 });
    const positions = new Map(run.positions);
    assert.equal(positions.size, baseline.size + custom.length);
    for (const [key, originalId] of baseline) {
      assert.equal(positions.get(key), originalId + (originalId >= 854 ? custom.length : 0));
    }
    for (const [i, name] of custom.entries()) assert.equal(positions.get(name), 854 + i);
    assert.deepEqual(run.bound, run.check.map(byNumber(run.positions)));
    assert.deepEqual(run.literal, run.bound);
    assert.deepEqual(run.names, run.check.map(byNumber(data[0].positions)));
  }
});

test('legacy item lookup can change numeric literals, leave gaps and retain higher values', () => {
  const [sibling, self] = result('item-constants');
  assert.equal(sibling.labelSource, 'sibling');
  assert.ok(sibling.fields.every(r => r.label === null));
  assert.equal(self.labelSource, 'self');
  assert.deepEqual(sibling.fields, self.fields.map(r => ({ ...r, label: null })));
  assert.deepEqual(self.fields.map(r => [r.id, r.bound]), legacyIds.map(([n, name]) => [n, name && 'minecraft:' + name]));
  assert.deepEqual(self.fields.filter(r => r.id !== r.label).map(r => [r.id, r.label]), [
    [257, 299], [258, 300], [259, 301], [260, 887], [264, 306], [306, 346],
    [318, 359], [359, 424], [430, 566], [511, 555], [513, 358]
  ]);
  for (const r of self.fields) {
    if (r.id === r.label) assert.equal(r.bound, r.literal);
    else assert.notEqual(r.bound, r.literal);
  }
});

test('feature tests compare complete unvisited areas before any command and keep incomplete reads', t => {
  const root = scratch(t);
  generate(root);
  const rule = (id, file) => read(root, 'gen-' + id, 'behavior_packs/generation/feature_rules', file)['minecraft:feature_rules'];
  const matched = rule('matched', 'marker_rule.json');
  assert.equal(matched.description.identifier, 'aw:marker_rule');
  assert.deepEqual(rule('mismatch', 'other_name.json'), matched);
  assert.deepEqual(rule('control', 'marker_rule.json'), {
    ...matched, distribution: { ...matched.distribution, iterations: 0 }
  });
  const placement = [-12, 4, 20].flatMap(x => [-10, 6, 22].map(z => [x, z]));
  const runs = result('generation');
  assert.deepEqual(runs.map(r => r.variant), ['matched', 'mismatch', 'control', 'mismatch', 'matched']);
  assert.deepEqual(runs.flatMap(r => r.held).map(h => [h.site, h.read]), [['west', 1024]]);
  for (const sample of runs) {
    const wrong = sample.variant === 'mismatch';
    const n = sample.variant === 'control' ? 0 : 1;
    const found = n ? placement : [];
    assert.deepEqual([sample.seed, sample.generator, sample.iterations], [122871, 1, n]);
    assert.equal(sample.file, wrong ? 'other_name.json' : 'marker_rule.json');
    assert.equal(sample.diagnostics.length, Number(wrong));
    if (wrong) assert.match(sample.diagnostics[0], /Feature rule identifier 'marker_rule' does not match filename 'other_name'/);
    assert.deepEqual(sample.rows.filter(r => r.op === 'move').map(r => [r.site, r.x, r.z]),
      [['east', 16384, 8192], ['west', -16384, -8192]]);
    const scans = sample.rows.filter(r => r.op === 'scan');
    assert.deepEqual(scans.map(r => [r.site, r.run]), [['east', '1'], ['east', '2'], ['west', '1'], ['west', '2']]);
    for (const r of scans) {
      assert.equal(r.read, 2304);
      assert.deepEqual(r.found, found);
    }
    const after = sample.responseRows;
    assert.equal(sample.logRows, sample.rows.length + after.length + sample.held.length);
    assert.ok(scans.at(-1).tick < after[0].tick);
    assert.deepEqual(after.map(r => [r.op, r.site, r.read, r.found]), [
      ['clear', 'west', 2304, found], ['scan', 'west', 2304, []], ['scan', 'west', 2304, n ? [[4, 6]] : []]
    ]);
    assert.equal(sample.command, '/place featurerule aw:marker_rule -16384 0 -8192');
    assert.ok(sample.response.endsWith(n ? '[command ok] commands.place.success' : '[command error] commands.place.invalidposition.error'));
  }
});

test('requested module versions stay distinct from the versions recorded by the loader', t => {
  const root = scratch(t);
  generate(root);
  const notes = result('modules');
  for (const [scenario, folder] of [['seed', 'store'], ['capacity', 'capacity'], ['forms', 'forms'],
    ['two-BA', 'events-B'], ['gen-matched', 'generation'], ['items-AB', 'items-A']]) {
    const manifest = read(root, scenario, 'behavior_packs', folder, 'manifest.json');
    for (const dep of manifest.dependencies.filter(d => d.module_name)) {
      const row = notes.find(m => m.pack === folder && m.module === dep.module_name && m.version === manifest.header.version.join('.'));
      assert.equal(row.request, dep.version);
      assert.equal(row.resolved, dep.module_name === '@minecraft/server' ? '2.12.0' : '2.4.0');
    }
  }
});

test('overlapping item files: vary path and name independently in both pack orders', t => {
  const root = scratch(t);
  generate(root);
  const runs = result('item-overlap');
  assert.deepEqual(runs.map(r => r.roles), ['AC', 'CA', 'AD', 'DA', 'AE', 'EA', 'AF', 'FA']);
  for (const r of runs) {
    const order = [...r.roles];
    const first = r.roles[0] === 'A' ? 'diamond' : 'emerald';
    const other = r.roles.replace('A', '');
    const collision = ['D', 'F'].includes(other);
    const file = ['E', 'F'].includes(other) ? 'probe.json' : 'different.json';
    const definitions = order.map(role =>
      read(root, 'items-' + r.roles, 'behavior_packs', 'items-' + role, 'items', role === 'A' ? 'probe.json' : file)['minecraft:item']);
    assert.deepEqual(definitions.map(d => d.description.identifier),
      order.map(role => role === 'A' || collision ? 'aw:amber' : 'aw:mint'));
    const names = [...new Set(definitions.map(d => d.description.identifier))];
    const textures = definitions.map(d => d.components['minecraft:icon'].textures.default);
    assert.equal(textures[0], first);
    assert.deepEqual(r.ready.map(e => e.role), order);
    assert.deepEqual(r.active.map(e => e[0]), order.map(role => 'items-' + role + ':header'));
    assert.deepEqual(r.added, names);
    assert.deepEqual(r.missing, []);
    assert.deepEqual(r.outside, []);
    assert.equal(r.count, 2109 + names.length);
    assert.deepEqual(r.delta, { 0: 2074, [names.length]: 35 });
    const map = new Map(r.positions);
    assert.equal(map.get('minecraft:apple'), 887 + names.length);
    assert.equal(map.get('minecraft:ice_ball'), 854 + names.length);
    assert.deepEqual(names.map(name => map.get(name)), names.map((_, i) => 854 + i));
    assert.deepEqual(r.numeric, collision ? [first, 'ice_ball'] : textures);
    assert.deepEqual(r.named, collision ? [first, null] : ['diamond', 'emerald']);
    assert.equal(r.warnings.length, Number(collision));
    if (collision) assert.match(r.warnings[0], /aw:amber.*overridden by a pack higher/);
  }
});

test('direct placement, tick and break follow the selected list with a live clock beside the target', t => {
  const root = scratch(t);
  generate(root);
  const files = join(root, 'block-life/behavior_packs/life/blocks');
  for (const id of [...lifeCases, 'clock_block']) {
    const b = read(files, id + '.json')['minecraft:block'];
    assert.deepEqual(b.components['minecraft:tick'], { interval_range: [3, 3], looping: true });
    assert.equal(b.description.identifier, 'aw:' + id);
  }
  const all = result('life');
  assert.deepEqual(all.filter(r => r.excluded).map(r => r.excluded), ['pilot', 'pilot']);
  const seen = all.filter(r => !r.excluded);
  const order = lifeCases.flatMap(id => [false, true].map(want => [id, want]));
  assert.deepEqual(seen.map(r => [r.id, r.want, r.run]), [
    ...order.map(pair => [...pair, '1']), ...order.toReversed().map(pair => [...pair, '2'])
  ]);
  const on = {
    base: ['a_base'], add: ['a_base', 'b_state'], same: ['a_state'], repeat: ['a_state', 'b_state'],
    missing: [], restore: ['a_state'], gate: [], front: ['a_base', 'b_state']
  };
  let pulses = 0;
  for (const { id, want, rows } of seen) {
    assert.deepEqual(rows.map(r => r.op), ['armed', 'sample', 'read']);
    const [, s, end] = rows;
    const ids = want ? on[id] : ['a_base'];
    const type = 'aw:' + id;
    assert.equal(s.type, type);
    assert.equal(s.on, want);
    assert.deepEqual(s.events.map(e => e.slice(1)), [
      ['placing', 'a_base', false, want], ...ids.map(label => ['place', label, want]), ['placed', type, want]
    ]);
    assert.equal(s.tick - s.start, 24);
    const checkIntervals = ticks => {
      assert.equal(ticks.length, 8);
      assert.ok(ticks[0] >= s.start && ticks.at(-1) < s.tick);
      for (let i = 1; i < ticks.length; i++) assert.equal(ticks[i] - ticks[i - 1], 3);
    };
    checkIntervals(s.control);
    assert.equal(s.pulses.length, ids.length * 8);
    for (const label of ids) {
      const ticks = s.pulses.filter(p => p[1] === label && p[2] === want).map(p => p[0]);
      checkIntervals(ticks);
    }
    pulses += s.pulses.length;
    assert.deepEqual(end.events.map(e => e.slice(1)), [
      ['before', type, want], ...ids.map(label => ['break', label, want, 'minecraft:air']),
      ['after', type, want, 'minecraft:air']
    ]);
    assert.equal(end.type, 'minecraft:air');
  }
  assert.equal(pulses, 272);
});

test('guard subscriptions distinguish a same-pack exception from a canceled earlier pack', t => {
  const root = scratch(t);
  generate(root);
  const packs = result('guard-packs');
  const rows = result('guard');
  assert.deepEqual(packs.map(p => p.pack), ['none', 'A', 'B'].flatMap(d => ['AB', 'BA'].map(o => 'guard-' + d + '-' + o)));
  const valid = rows.filter(r => !r.excluded);
  assert.equal(valid.length, 72);
  assert.deepEqual(rows.filter(r => r.excluded).map(r => r.excluded), ['pilot', ...Array(5).fill('repeat'), 'missed']);
  for (const p of packs) {
    const [, dependent, order] = p.pack.split('-');
    const manifest = role => read(root, p.pack, 'behavior_packs/guard-' + role, 'manifest.json');
    assert.deepEqual(p.active, [...order]);
    assert.deepEqual(p.ready.map(r => r.role), p.active);
    assert.deepEqual(p.depends, dependent === 'none' ? {} : { [dependent]: dependent === 'A' ? 'B' : 'A' });
    assert.deepEqual(read(root, p.pack, 'world_behavior_packs.json').map(x => x.pack_id),
      p.active.map(role => manifest(role).header.uuid));
    for (const role of p.active) {
      const deps = manifest(role).dependencies.filter(dep => dep.uuid);
      assert.deepEqual(deps, p.depends[role] ?
        [{ uuid: manifest(p.depends[role]).header.uuid, version: [1, 0, 0] }] : []);
    }
    for (const run of ['1', '2']) {
      const cases = ['stone', 'glass'].flatMap(kind => ['--', '10', '01'].map(mask => [kind, mask]));
      const trials = valid.filter(r => r.id === p.id && r.run === run);
      assert.deepEqual(trials.map(r => [r.kind, r.mask]), run === '1' ? cases : cases.toReversed());
      for (const r of trials) {
        assert.equal(r.pack, p.pack);
        assert.ok(r.rows.every(e => e.kind === r.kind && e.run === r.run && e.mask === r.mask && e.pack === r.pack));
        const type = 'minecraft:' + r.kind;
        assert.deepEqual(r.rows.filter(e => e.op === 'armed').map(e => e.role).sort(), ['A', 'B']);
        const before = r.rows.filter(e => e.op === 'before');
        const expected = [];
        let canceled = false;
        for (const role of p.active) {
          canceled = r.mask[role === 'A' ? 0 : 1] === '1';
          expected.push([role, false, null, type, false, canceled]);
          if (role === 'A' && r.kind === 'glass') {
            expected.push([role, true, true, type, canceled, false]);
            canceled = false;
          }
          if (canceled) break;
        }
        assert.deepEqual(before.map(e => [e.role, e.filtered, e.same, e.type, e.enter, e.leave]), expected);
        const after = r.rows.filter(e => e.op === 'after');
        assert.deepEqual(after.map(e => [e.type, e.end, e.after]), canceled ? [] : [[type, 'minecraft:air', 1]]);
        const end = r.rows.at(-1);
        assert.deepEqual([end.op, end.initial, end.end, end.after],
          ['result', type, canceled ? type : 'minecraft:air', Number(!canceled)]);
      }
    }
  }
});

test('before and after player breaks match the original block by either list and accept empty filters', () => {
  const [ready, pilot, ...rows] = result('filters');
  assert.equal(ready.op, 'ready');
  assert.equal(ready.installed.length, 18);
  assert.deepEqual(ready.errors, []);
  assert.equal(pilot.excluded, 'pilot');
  const kinds = ['stone', 'glass', 'x', 'y', 'z'];
  assert.deepEqual(rows.map(r => r.kind), [...kinds, ...kinds.toReversed()]);
  const common = ['all', 'emptyTypes', 'emptyPerms', 'emptyBoth'];
  const extra = { stone: [], glass: ['glass', 'different'], x: ['x', 'different', 'same'], y: ['same'], z: ['same'] };
  for (const { kind, rows: [input, output] } of rows) {
    const isLog = kind.length === 1;
    const type = 'minecraft:' + (isLog ? 'oak_log' : kind);
    const axis = isLog ? kind : null;
    assert.deepEqual([input.initial, input.axis, output.end], [type, axis, 'minecraft:air']);
    const expected = [...common, ...extra[kind]];
    assert.deepEqual(output.events.map(e => e.slice(1)), ['before', 'after'].flatMap(phase =>
      expected.map(key => [phase, key, type, axis, phase === 'before' ? type : 'minecraft:air'])));
  }
});

test('block snapshots with a data label can still place without the original properties', () => {
  const [meta, pilot, ...trials] = result('carry');
  assert.deepEqual(meta.active, ['locker-A', 'locker-B']);
  assert.equal(pilot.excluded, 'pilot');
  const order = ['plain', 'permutation', 'data', 'clone', 'full', 'deny'];
  assert.deepEqual(trials.map(t => t.mode), [...order, ...order.toReversed(), 'data', 'data']);
  for (const { mode, rows, step, ready } of trials) {
    const by = phase => rows.filter(v => v.op === phase);
    const canceled = mode === 'deny';
    if (step !== 'resume') {
      const before = by('before');
      assert.deepEqual(before.map(v => [v.role, v.on, v.matches, v.cancel]),
        [['A', true, true, false], ['B', true, true, canceled]]);
      if (mode === 'full') assert.ok(before.every(v => v.bytes === 1024));
      assert.equal(by('after').length, canceled ? 0 : 2);
      assert.deepEqual(by('read').map(r => r.delivered), canceled ? [0, 0] : [1, 0]);
      assert.ok(by('read').every(r => canceled ? r.matches && r.held === null : r.type === 'minecraft:air'));
    } else {
      assert.deepEqual(ready.map(r => r.role), ['A', 'B']);
      assert.deepEqual(by('resume').map(r => r.held), trials.at(-2).rows.filter(r => r.op === 'read').map(r => r.held));
    }
    if (step === 'hold') continue;
    const finish = by('finish');
    assert.equal(finish.length, 2);
    assert.equal(by('placed').length, canceled ? 0 : 2);
    for (const r of finish) {
      assert.equal(r.type, 'aw:locker');
      assert.equal(r.matches, canceled);
      assert.equal(r.on, canceled);
      if (canceled) assert.equal(r.held, null);
      else {
        const data = !['plain', 'permutation'].includes(mode);
        assert.equal(r.bytes, 0);
        assert.deepEqual(r.held.lore, data ? ['(+DATA)'] : []);
        assert.deepEqual(r.held.keys, []);
        assert.equal(r.held.stacksWithNew, !data);
      }
    }
  }
});

test('Survival drops carry both properties via an enabled loot function or an explicit slot write', t => {
  const root = scratch(t);
  generate(root);
  const dir = join(root, 'drops/behavior_packs/drops-A');
  for (const name of ['plain', 'disabled', 'enabled']) {
    const block = read(dir, 'blocks', name + '.json');
    const def = block['minecraft:block'];
    assert.equal(block.format_version, '1.26.70');
    assert.equal(def.components['minecraft:block_entity'].dynamic_properties, true);
    assert.equal(def.components['minecraft:destructible_by_mining'].base_time_to_destroy, 0.05);
    const entry = { name: def.description.identifier, type: 'item' };
    if (name !== 'plain') {
      entry.functions = [{ function: 'carry_over_block_entity_data', dynamic_properties: name === 'enabled' }];
    }
    assert.deepEqual(read(dir, def.components['minecraft:loot']), { pools: [{ rolls: 1, entries: [entry] }] });
  }
  const [failed, ...pilots] = result('drop-pilots');
  assert.equal(failed.diagnostics.filter(d => d.includes('missing required field')).length, 3);
  assert.deepEqual(pilots.map(r => r.excluded), ['setup', 'pilot', 'pilot']);
  const modes = ['plain', 'disabled', 'enabled', 'full', 'copy', 'deny'];
  for (const toggled of [false, true]) {
    const [meta, ...all] = result(toggled ? 'drop-on' : 'drop-off');
    assert.deepEqual(meta.active, ['drops-A', 'drops-B']);
    assert.equal(meta.experiments.upcoming_creator_features, toggled ? 1 : null);
    assert.equal(meta.experiments.saved_with_toggled_experiments, Number(toggled));
    assert.equal(meta.diagnostics.length, toggled ? 0 : 2);
    assert.ok(meta.diagnostics.every(s => s.includes('outside of Upcoming Creator Features Experiment')));
    assert.deepEqual(all.filter(r => r.excluded).map(r => r.excluded), toggled ? [] : ['pickup']);
    const trials = all.filter(t => !t.excluded);
    const reload = toggled ? 'enabled' : 'copy';
    assert.deepEqual(trials.map(r => r.mode), [...modes, ...modes.toReversed(), reload, reload]);
    assert.deepEqual(trials.slice(-2).map(r => r.step), ['hold', 'resume']);
    for (const { mode, rows, run, step, ready } of trials) {
      const type = 'aw:' + ({ full: 'enabled', deny: 'enabled', copy: 'plain' }[mode] ?? mode);
      const canceled = mode === 'deny';
      const auto = toggled && ['enabled', 'full'].includes(mode);
      const carried = auto || mode === 'copy';
      const by = op => rows.filter(r => r.op === op);
      const verify = (v, role, exists) => {
        const value = mode === 'full' ? 987 : role + '-' + run;
        assert.equal(v.available, true);
        assert.equal(v.matches, exists);
        assert.equal(v.value, exists ? value : null);
        assert.equal(v.bytes, exists ? (value === 987 ? 1024 : 37 + value.length) : 0);
      };
      const checkItem = (v, role, exists) => {
        assert.equal(v.type, type);
        assert.equal(v.count, 1);
        assert.deepEqual(v.keys, []);
        verify(v, role, exists);
      };
      assert.ok(rows.every(v => v.op !== 'error' && v.mode === mode && v.run === run));
      if (step !== 'resume') {
        for (const op of ['write', 'before', 'ground']) assert.deepEqual(by(op).map(r => r.role), ['A', 'B']);
        for (const v of by('write')) {
          assert.equal(v.gameMode, 'Survival');
          assert.equal(v.on, true);
          verify(v, v.role, true);
        }
        for (const v of by('before')) {
          assert.equal(v.cancel, canceled && v.role === 'B');
          verify(v, v.role, true);
          checkItem(v.plain, v.role, false);
          checkItem(v.data, v.role, false);
          assert.deepEqual(v.data.lore, ['(+DATA)']);
        }
        assert.equal(by('after').length, canceled ? 0 : 2);
        for (const v of by('ground')) {
          assert.equal(v.after, Number(!canceled));
          assert.equal(v.ground.length, Number(!canceled));
          assert.equal(v.held, null);
          if (!canceled) checkItem(v.ground[0], v.role, auto);
        }
        assert.deepEqual(by('edit').map(v => v.role), mode === 'copy' ? ['A', 'B'] : []);
        if (!canceled) assert.equal(by('return').at(-1).slots, 1);
      } else {
        assert.deepEqual(ready.map(v => v.role), ['A', 'B']);
        assert.deepEqual(by('resume').map(v => v.held),
          trials.at(-2).rows.filter(v => v.op === 'held').map(v => v.held));
      }
      assert.equal(by('held').length, canceled ? 0 : 2);
      for (const v of by('held')) {
        assert.deepEqual(v.ground, []);
        checkItem(v.held, v.role, carried);
      }
      if (step === 'hold') continue;
      assert.equal(by('placed').length, canceled ? 0 : 2);
      assert.deepEqual(by('finish').map(v => v.role), ['A', 'B']);
      for (const v of by('finish')) {
        assert.equal(v.gameMode, 'Survival');
        assert.equal(v.type, type);
        assert.equal(v.on, canceled);
        verify(v, v.role, carried || canceled);
        assert.equal(v.held, null);
        assert.deepEqual(v.ground, []);
      }
    }
  }
});

test('chunk presence reader honors deletion and rejects corruption and compacted databases', t => {
  // A synthetic WriteBatch for (1024, 512), with a put and delete for its upper subchunk.
  const record = Buffer.from(
    'ba6e7a0b590001010000000000000004000000010900040000000200002c012a0109000400000002000036040200' +
    '0000010a00040000000200002f11176d696e6563726166743a6469616d6f6e645f626c6f636b000a00040000000200002f11', 'hex');
  const cells = scanLog(record);
  assert.deepEqual(cells.east[4], { offset: [4, 6], keys: 2, tag2c: 42, tag36: 2, diamond: false });
  assert.equal(Object.values(cells).flat().filter(c => c.keys).length, 1);
  assert.throws(() => scanLog(record.subarray(0, -1)), /fragment/);
  assert.throws(() => scanLog(Buffer.alloc(0)), /No log records/);
  assert.throws(() => scanLog(Buffer.concat([record, Buffer.from([1, 2])])), /fragment header/);
  const bad = Buffer.from(record);
  bad[bad.length - 1] ^= 1;
  assert.throws(() => scanLog(bad), /checksum/);
  const root = scratch(t);
  mkdirSync(join(root, 'db'));
  writeFileSync(join(root, 'db/000003.log'), record);
  assert.deepEqual(surveySource(root), cells);
  writeFileSync(join(root, 'db/000004.ldb'), 'not a log');
  assert.throws(() => surveySource(root), /no table files/);
});

test('an updated feature fills positions without saved chunk keys and leaves the saved empty controls alone', t => {
  const root = scratch(t);
  generate(root);
  const bp = (kind, file) => read(root, 'gen-' + kind, 'behavior_packs/generation', file);
  for (const file of ['manifest.json', 'feature_rules/marker_rule.json']) {
    assert.deepEqual(bp('upgrade', file), bp('matched', file));
  }
  const feature = bp('matched', 'features/marker.json');
  const spec = feature['minecraft:single_block_feature'];
  assert.deepEqual(spec.may_replace, ['minecraft:air']);
  assert.equal(spec.places_block, 'minecraft:diamond_block');
  spec.places_block = 'minecraft:emerald_block';
  assert.deepEqual(bp('upgrade', 'features/marker.json'), feature);

  const baseline = result('generation');
  const source = result('chunk-source');
  const samples = result('chunk-update');
  const areas = { east: [16384, 8192], west: [-16384, -8192], north: [8192, -16384], south: [-8192, 16384] };
  const grid = [-12, 4, 20].flatMap(x => [-10, 6, 22].map(z => [x, z]));
  assert.deepEqual(source.map(c => c.id), baseline.map(r => r.id));
  assert.deepEqual(samples.map(r => r.id), ['u2', 'u3', 'u1', 'u0', 'u4', 'u5']);
  assert.deepEqual(samples.filter(r => r.reentry.length).map(r => r.id), ['u5']);
  let old = 0, emptySaved = 0, absent = 0, unvisited = 0;
  for (const { id, before } of source) {
    const original = baseline.find(r => r.id === id);
    for (const [site, cells] of Object.entries(before)) {
      assert.deepEqual(cells.map(c => c.offset), grid);
      const previous = site === 'west' ? original.responseRows.at(-1) :
        original.rows.find(r => r.op === 'scan' && r.site === site);
      for (const cell of cells) {
        assert.deepEqual([cell.tag2c, cell.tag36], cell.keys ? [42, 2] : [null, null]);
        if (previous) {
          const wasDiamond = previous.found.some(([x, z]) => x === cell.offset[0] && z === cell.offset[1]);
          assert.equal(cell.diamond, Boolean(cell.keys && wasDiamond));
          if (!cell.keys) absent++;
          else if (cell.diamond) old++;
          else emptySaved++;
        } else {
          assert.equal(cell.keys, 0);
          assert.equal(cell.diamond, false);
          unvisited++;
        }
      }
    }
  }
  assert.deepEqual([old, emptySaved, absent, unvisited], [33, 42, 15, 90]);
  for (const sample of samples) {
    const { id, seed, generator, dbFiles, rows, reentry, active } = sample;
    assert.equal(sample.source, id === 'u0' ? null : 'g' + id.slice(1));
    assert.deepEqual([seed, generator, dbFiles], [122871, 1, sample.source ? 3 : 0]);
    assert.deepEqual(active, [['generation:header', [1, 0, 0]]]);
    assert.equal(rows.length + reentry.length, sample.logRows);
    const before = source.find(c => c.id === sample.source)?.before;
    const sites = Object.keys(areas);
    if (['u3', 'u0', 'u5'].includes(id)) sites.reverse();
    for (const [i, cycle] of [rows, reentry].entries()) {
      if (i && !cycle.length) continue;
      const order = i ? [...sites].reverse() : sites;
      assert.deepEqual(cycle.filter(r => r.op === 'move').map(r => [r.site, r.x, r.z]),
        order.map(site => [site, ...areas[site]]));
      const scans = cycle.filter(r => r.op !== 'move' && !r.excluded);
      assert.deepEqual(scans.map(r => [r.site, r.run]), order.flatMap(site => [[site, '1'], [site, '2']]));
      for (const r of cycle.filter(r => r.excluded)) assert.ok(r.op === 'error' || r.read < 2304);
      for (const r of scans) {
        assert.equal(r.op, 'survey');
        assert.equal(r.read, 2304);
        const cells = before?.[r.site];
        assert.deepEqual(r.found, cells?.filter(c => c.diamond).map(c => c.offset) ?? []);
        assert.deepEqual(r.emerald, cells?.filter(c => !c.keys).map(c => c.offset) ?? grid);
      }
    }
  }
});

test('a failing protection callback keeps its prior write and a changed listener starts on the next break', t => {
  const root = scratch(t);
  generate(root);
  const manifest = read(root, 'dispatch', 'behavior_packs/dispatch/manifest.json');
  assert.deepEqual(manifest.dependencies, [{ module_name: '@minecraft/server', version: '2.12.0' }]);
  const records = result('dispatch');
  const held = result('dispatch-held');
  const [log] = result('dispatch-log');
  assert.deepEqual(log.active, [['dispatch:header', [1, 0, 0]]]);
  const order = ['pass', 'deny', 'early', 'late', 'reward', 'swap', 'defer', 'reload'];
  const expected = ['1', '2'].flatMap(run => (run === '1' ? order : [...order].reverse())
    .flatMap(mode => [1, 2, 3].map(step => [run, mode, step])));
  assert.deepEqual(records.map(r => [r.run, r.mode, r.step]), expected);
  for (const { mode, step, start, end, trace, arm, tick } of records) {
    const cancel = step === 1 && (mode === 'deny' || mode === 'late');
    assert.equal(start, 'minecraft:stone');
    assert.equal(end, cancel ? start : 'minecraft:air');
    let previous = arm;
    for (const [when] of trace) {
      assert.ok(when >= previous && when < tick);
      previous = when;
    }
    const events = [['guard', false]];
    if (cancel) events.push(['cancel', true]);
    if (mode === 'reload' && step > 1) events.push(['before-tail', false], ['before-new', false]);
    else events.push(['before-old', cancel], ['before-tail', cancel]);
    if (mode === 'reload' && step === 1) events.push(['before-replaced', null]);
    if (!cancel) {
      events.push(['reward', null]);
      if (mode === 'swap' && step === 1) events.push(['after-replaced', null]);
      if (['swap', 'defer'].includes(mode) && step > 1) events.push(['after-tail', null], ['after-new', null]);
      else events.push(['after-old', null], ['after-tail', null]);
      if (mode === 'defer' && step === 1) events.push(['after-replaced', null]);
    }
    assert.deepEqual(trace.map(([, name, value]) => [name, value]), events);
  }
  for (const { reason, rows } of held) {
    const guards = rows.at(-1).trace.filter(([, name]) => name === 'guard');
    if (reason === 'multiple') assert.ok(guards.length > 1);
    else {
      assert.equal(reason, 'missing');
      assert.equal(guards.length, 0);
    }
  }
  const all = [...records, ...held.flatMap(r => r.rows)].sort((a, b) => a.arm - b.arm);
  assert.equal(log.lines, 2 * all.length);
  const errors = all.flatMap(r => {
    if (r.step !== 1 || !['early', 'late', 'reward'].includes(r.mode)) return [];
    const name = r.mode === 'reward' ? 'reward' : 'guard';
    return r.trace.filter(e => e[1] === name).map(() => 'AW dispatch ' + r.mode + ' ' + r.run);
  });
  assert.deepEqual(log.errors.map(s => s.split(' at ')[0]), errors);
});

test('changing block states shifts the next scheduled tick even at a constant period', t => {
  const root = scratch(t);
  generate(root);
  const periods = { fast: [3, 3], slow: [9, 9], switch: [3, 9], reverse: [3, 9],
    sleep: [0, 9], wake: [0, 9], pulse: [0, 9], steady: [3, 3] };
  for (const [id, [off, on]] of Object.entries(periods)) {
    const b = read(root, 'timer', 'behavior_packs/timer/blocks', id + '.json')['minecraft:block'];
    assert.deepEqual(b.components['aw:timer'], {});
    assert.deepEqual(b.components['minecraft:tick']?.interval_range, off ? [off, off] : undefined);
    assert.deepEqual(b.permutations[0].components['minecraft:tick'].interval_range, [on, on]);
  }
  const runs = result('timer');
  assert.deepEqual(runs.map(r => r.begin.delay), [10, 11, 13, 16, 16, 13, 11, 10, 0, 0]);
  for (const { begin, cells, logRows } of runs) {
    assert.equal(logRows, begin.resume ? 10 : 9);
    assert.deepEqual(cells.map(c => c.id), Object.keys(periods));
    for (const { id, initial, changes, calls, start, tick } of cells) {
      assert.equal(start, begin.tick);
      assert.equal(tick - start, 56);
      const fixed = id === 'fast' || id === 'slow';
      assert.equal(initial, ['reverse', 'sleep', 'pulse'].includes(id));
      const d = begin.delay;
      assert.deepEqual(changes, begin.resume || fixed ? [] :
        [[d, !initial], [d + (id === 'pulse' ? 2 : 17), initial]]);
      let state = initial;
      let next = begin.resume ? ({ slow: 6, reverse: 6, sleep: 6, pulse: 9, wake: 0 }[id] ?? 3) : periods[id][+state];
      const expected = [];
      for (let i = 1; i < 56; i++) {
        if (next === i) {
          expected.push([i, state]);
          next += periods[id][+state];
        }
        if (changes.some(c => c[0] === i)) {
          state = !state;
          next = i + periods[id][+state];
        }
      }
      assert.deepEqual(calls, expected, id + ' ' + d);
    }
  }
});

test('synchronous exceptions in either pack preserve the cancellation boundary', t => {
  const root = scratch(t);
  generate(root);
  const data = result('fault');
  const [log] = result('fault-log');
  assert.equal(log.rows, data.length * 4);
  const seen = new Set();
  const errors = [];
  for (const { order, group, excluded } of data) {
    const { actor, run, mode } = group[0];
    const names = [...order];
    const uuids = names.map(role => read(root, 'fault-' + order, 'behavior_packs/fault-' + role, 'manifest.json').header.uuid);
    assert.deepEqual(read(root, 'fault-' + order, 'world_behavior_packs.json').map(p => p.pack_id), uuids);
    assert.deepEqual(group.map(r => r.role), [...names, ...names]);
    assert.deepEqual(group.map(r => r.op), ['armed', 'armed', 'result', 'result']);
    for (const r of group) assert.deepEqual([r.actor, r.mode, r.run], [actor, mode, run]);
    const rows = group.slice(2);
    const n = rows.find(r => r.role === actor).events.filter(e => e[0] === 'before').length;
    if (mode === 'early' || mode === 'late') {
      for (let i = 0; i < n; i++) errors.push('AW fault ' + actor + ' ' + mode);
    }
    if (excluded) {
      assert.equal(excluded, 'multiple');
      assert.ok(n > 1);
      continue;
    }
    seen.add([order, run, actor, mode].join('/'));
    const deny = mode === 'deny' || mode === 'late';
    for (const row of rows) {
      assert.equal(row.end, deny ? 'minecraft:stone' : 'minecraft:air');
      const skipped = deny && actor === order[0] && row.role !== actor;
      assert.deepEqual(row.events.map(([op, , ...values]) => [op, ...values]),
        skipped ? [] : [['before', false, deny && actor === row.role], ...(deny ? [] : [['after', 'minecraft:stone']])]);
    }
  }
  assert.equal(seen.size, 32);
  assert.equal(data.filter(r => !r.excluded).length, 32);
  assert.deepEqual(log.errors, errors);
});

test('rapid toggles stall a three-tick machine while rewriting an unchanged state keeps its cadence', () => {
  const runs = result('timer-rapid');
  assert.deepEqual(runs.map(r => r.begin.delay), [1, 2, 3, 4, 4, 3, 2, 1]);
  for (const { cells, begin, logRows } of runs) {
    assert.equal(logRows, 9);
    const byId = Object.fromEntries(cells.map(c => [c.id, c]));
    assert.deepEqual(byId.reverse.calls, byId.slow.calls.map(([when]) => [when, true]));
    assert.deepEqual(byId.fast.calls.map(c => c[0]), Array.from({ length: 18 }, (_, i) => (i + 1) * 3));
    assert.deepEqual(byId.slow.calls.map(c => c[0]), [9, 18, 27, 36, 45, 54]);
    const steps = [];
    for (let dt = 10; dt < 40; dt += begin.delay) steps.push(dt);
    assert.deepEqual(byId.reverse.changes, steps.map(i => [i, true]));
    for (const id of ['switch', 'steady']) {
      const cell = byId[id];
      assert.deepEqual(cell.changes, steps.map((dt, i) => [dt, !(i % 2)]));
      let state = false, next = 3;
      const expected = [];
      for (let dt = 1; dt < 56; dt++) {
        if (steps.includes(dt)) state = !state;
        if (dt === next) expected.push([dt, state]);
        if (dt === next || steps.includes(dt)) next = dt + (id === 'switch' && state ? 9 : 3);
      }
      assert.deepEqual(cell.calls, expected);
    }
  }
});

test('a length failure leaves all three keys intact including an earlier deletion', () => {
  const rows = result('batch');
  const names = ['world', 'player', 'item', 'slot'];
  assert.equal(rows.length, 68);
  for (const name of names) {
    const original = [1, 1, 1];
    assert.deepEqual(rows.filter(x => x.name === name && x.op === 'saved').map(x => x.values), [original]);
    for (const run of ['1', '2']) {
      const data = rows.filter(r => r.name === name && r.run === run);
      assert.deepEqual(data.map(r => r.mode), ['ok', 'first', 'middle', 'last', 'split', 'limit', 'delete', 'mixed']);
      for (const r of data) {
        const good = { ok: [2, 3, 4], split: Array(3).fill([12000, true]), limit: [2, [32767, true], 4], delete: [null, 3, 4] }[r.mode];
        assert.deepEqual(r.before, original);
        assert.equal(r.error, good ? null : 'ArgumentOutOfBoundsError');
        assert.deepEqual(r.values, good ? (run === '1' ? good : good.reverse()) : original);
      }
    }
  }
});

test('fractional loot counts match floored endpoints across both table orders', t => {
  const root = scratch(t);
  generate(root);
  const data = result('counts');
  const names = ['zero', 'half', 'one', 'fixed', 'high', 'two', 'narrow', 'wide', 'integers', 'shifted', 'same', 'upper'];
  assert.deepEqual(data.map(r => [r.run, r.name]), [
    ...names.map(n => ['1', n]), ...[...names].reverse().map(n => ['2', n])
  ]);
  for (const row of data) {
    const table = read(root, 'counts', 'behavior_packs/counts/loot_tables/aw', row.name + '.json');
    const { count } = table.pools[0].entries[0].functions[0];
    const lo = Math.floor(count.min ?? count);
    const hi = Math.floor(count.max ?? count);
    assert.match(row.draws, /^[-12]{512}$/);
    assert.deepEqual([...new Set(row.draws)].map(v => v === '-' ? 0 : Number(v)).sort(),
      Array.from({ length: hi - lo + 1 }, (_, i) => lo + i));
  }
  for (const [name, totals] of Object.entries({
    narrow: [513, 511, 0], wide: [342, 336, 346], integers: [315, 351, 358],
    shifted: [0, 497, 527], same: [0, 1024, 0], upper: [358, 338, 328]
  })) {
    const draws = data.filter(r => r.name === name).map(r => r.draws).join('');
    assert.deepEqual(['-', '1', '2'].map(v => draws.split(v).length - 1), totals);
  }
});

function checkRewards(t, pack, size, expected) {
  const root = scratch(t);
  generate(root);
  const rows = result(pack);
  const names = rows.slice(0, size).map(r => r.name);
  assert.equal(new Set(names).size, size);
  assert.equal(rows.length, 2 * (size + 1));
  for (const [i, order] of [names, [...names].reverse()].entries()) {
    const batch = rows.slice(i * (size + 1), (i + 1) * (size + 1));
    assert.ok(batch.every(r => r.pack === pack && r.run === String(i + 1)));
    assert.equal(batch.pop().done, true);
    assert.deepEqual(batch.map(r => r.name), order);
    for (const { name, draws } of batch) {
      const { pools } = read(root, pack, 'behavior_packs', pack, 'loot_tables/aw', name + '.json');
      assert.equal(pools.length, 1);
      assert.equal(pools[0].entries.length, 1);
      const stacks = expected(pools[0].entries[0], pools[0].rolls);
      assert.deepEqual(draws, Array(4).fill(stacks), name);
    }
  }
}

test('loot keeps every stack, applies rolls separately and uses the last set_count', t => {
  checkRewards(t, 'stacks', 16, ({ name, functions }, rolls) => {
    const max = { 'minecraft:stone': 64, 'minecraft:ender_pearl': 16, 'minecraft:iron_pickaxe': 1 }[name];
    assert.ok(max);
    assert.ok(functions.every(f => f.function === 'set_count'));
    const stacks = [];
    for (let i = 0; i < rolls; i++) {
      for (let n = functions.at(-1).count; n > 0; n -= max) {
        stacks.push([name, Math.min(n, max), max, max === 1 ? 0 : null, max === 1 ? 250 : null]);
      }
    }
    return stacks;
  });
});

test('set_damage floors the spent durability after subtracting the remaining fraction', t => {
  checkRewards(t, 'wear', 20, ({ name, functions }, rolls) => {
    assert.equal(rolls, 1);
    const limit = { 'minecraft:iron_pickaxe': 250, 'minecraft:diamond_pickaxe': 1561 }[name];
    assert.ok(limit);
    assert.ok(functions.every(f => f.function === 'set_damage'));
    const value = functions.at(-1)?.damage ?? 1;
    if (typeof value === 'object') assert.equal(value.min, value.max);
    const fraction = Math.fround(value.min ?? value);
    const spent = Math.floor(Math.fround(Math.fround(1 - fraction) * limit));
    return [[name, 1, 1, spent, limit]];
  });
});

test('loot labels survive splitting when applied after the last count', t => {
  checkRewards(t, 'labels', 16, ({ name, functions }, rolls) => {
    assert.equal(rolls, 1);
    let count = 1, title = null, lines = [];
    for (const f of functions) {
      if (f.function === 'set_count') {
        count = f.count;
        title = null;
        lines = [];
      } else if (f.function === 'set_name') title = f.name;
      else {
        assert.equal(f.function, 'set_lore');
        if (f.lore.length) lines = f.lore;
      }
    }
    const max = { 'minecraft:stone': 64, 'minecraft:ender_pearl': 16, 'minecraft:iron_pickaxe': 1 }[name];
    assert.ok(max);
    const stacks = [];
    for (; count > 0; count -= max) stacks.push([name, Math.min(count, max), title, lines]);
    return stacks;
  });
});

test('failed loot conditions suppress their pool, entry or individual set_count', t => {
  const root = scratch(t);
  generate(root);
  const rows = result('gates');
  const names = [];
  for (const [suffix, chances] of Object.entries({ off: [0], on: [1], mixed: [1, 0], reversed: [0, 1] })) {
    for (const level of ['pool', 'entry', 'function', 'last']) {
      const name = level + '_' + suffix;
      names.push(name);
      const { pools: [pool] } = read(root, 'gates', 'behavior_packs/gates/loot_tables/aw', name + '.json');
      const [entry] = pool.entries;
      const [first, last] = entry.functions;
      assert.deepEqual(entry.functions.map(f => f.count), level === 'function' ? [3] : [3, 7]);
      const target = { pool, entry, function: first, last }[level];
      assert.deepEqual(target.conditions, chances.map(chance => ({ condition: 'random_chance', chance })));
      const count = suffix === 'on' ? (last ? 7 : 3) : ({ function: 1, last: 3 }[level] ?? 0);
      const expected = count ? [['minecraft:stone', count, 64, null, null]] : [];
      for (const run of ['1', '2']) {
        assert.deepEqual(rows.find(r => r.name === name && r.run === run)?.draws, Array(4).fill(expected), name);
      }
    }
  }
  assert.deepEqual(rows.map(r => r.done ? 'done' : r.name), [...names, 'done', ...names.reverse(), 'done']);
});

test('block ray thresholds agree across both direction lengths and orders', () => {
  const rows = result('reach');
  const deltas = [[5,0,0], [3,0,4], [4,0,3], [-3,0,-4], [4,0,4], [6,0,8], [4,4,4], [0,5,0], [3,4,0]];
  assert.equal(rows.length, 38);
  for (const run of ['1', '2']) {
    const data = rows.filter(r => r.run === run);
    assert.equal(data.pop().done, true);
    const order = run === '1' ? deltas : [...deltas].reverse();
    assert.deepEqual(data.map(r => [r.delta, r.scale]), order.flatMap(d => [[d, 1], [d, 2]]));
    for (const { delta, hits, first } of data) {
      const limit = delta.reduce((a, b) => a + Math.abs(b), 0);
      assert.equal(first[0], limit);
      assert.equal(hits, '0'.repeat(limit * 4 - 1) + '1'.repeat(65 - limit * 4));
    }
  }
});

test('brewing recipes and lookup controls cover both withdrawal paths', t => {
  const root = scratch(t);
  generate(root);
  const dir = join(root, 'brew/behavior_packs/brew');
  const rows = result('brew');
  for (let i = 0; i < 4; i++) {
    const id = 'aw:result' + i;
    const max = i < 2 ? 1 : 64;
    const kind = i % 2 ? 'container' : 'mix';
    assert.equal(read(dir, 'recipes/brew' + i + '.json')['minecraft:recipe_brewing_' + kind].output, id);
    assert.equal(read(dir, 'items/result' + i + '.json')['minecraft:item'].components['minecraft:max_stack_size'], max);
    const sample = rows.filter(r => r.i === String(i));
    assert.deepEqual(sample.find(r => r.tick === 25096).slots, [null, id, null, null, null]);
    const tests = sample.filter(r => r.op === 'test' && r.tick > 25096);
    const run = ['brewed', 'new', 'give', 'named'];
    assert.deepEqual(tests.map(r => r.source), [...run, 'reload', 'creative', ...run, 'reload']);
    for (const r of tests) {
      const match = ['new', 'give', 'creative'].includes(r.source);
      assert.equal(r.session, r === tests.at(-1) ? 'ui' : 'script');
      assert.deepEqual([r.id, r.amount, r.max, r.byType], [id, 1, max, 5]);
      assert.deepEqual(r.fresh, match ? [5, 5, true] : [null, null, false]);
      assert.deepEqual(r.self, [5, 5, true]);
      assert.deepEqual(r.stack, Array(2).fill(match && max === 64));
    }
  }
});

test('machine display writes distinguish missing events from overwritten clicks', t => {
  const root = scratch(t);
  generate(root);
  const block = read(root, 'switchboard/behavior_packs/switchboard/blocks/switchboard.json')['minecraft:block'];
  assert.deepEqual(block.components['minecraft:tick'], { interval_range: [1, 1], looping: true });
  assert.deepEqual(block.components['aw:switchboard'], {});
  assert.equal(block.permutations, undefined);
  const runs = result('switchboard');
  const order = ['0', '2', '1', '4', 'same', 'stale', 'guard'];
  assert.deepEqual(runs.map(r => r.mode), [...order, ...order.slice().reverse()]);
  const counts = {};
  for (const r of runs) {
    assert.deepEqual([r.gaps, r.errors], [0, 0]);
    assert.ok([0, 1].includes(r.stop - r.start - r.calls));
    const count = counts[r.mode] ??= [0, 0, 0];
    count[0] += r.hits.length;
    for (const [id, ms, , trigger] of r.hits) {
      assert.ok(r.from < id && id < r.to && ms > 0 && [1, 2].includes(trigger));
    }
    const events = r.events.slice();
    while (events.length) {
      const [tick, op, start, first] = events.shift();
      assert.equal(op, 'before');
      count[1]++;
      const clicked = start ^ 1;
      assert.deepEqual(events.shift(), [tick, 'use', clicked, start]);
      let end = clicked;
      if (r.mode === 'guard') {
        assert.deepEqual(events.shift(), [tick, 'skip', clicked]);
      } else if (r.mode !== '0' && (tick - r.start) % (Number(r.mode) || 1) === 0) {
        end = r.mode === 'same' ? clicked : (r.mode === 'stale' ? start : clicked) ^ 2;
        assert.deepEqual(events.shift(), [tick, 'write', end, clicked]);
      }
      assert.deepEqual(events.shift(), [tick, 'after', end, first]);
      const [later, label, state] = events.shift();
      assert.deepEqual([later, label, state & 1], [tick + 2, 'later', end & 1]);
      if ((state & 1) === (clicked & 1)) count[2]++;
    }
  }
  assert.deepEqual(counts, {
    0: [20, 20, 20], 1: [19, 18, 18], 2: [20, 2, 2], 4: [19, 8, 8],
    same: [20, 20, 20], stale: [19, 15, 0], guard: [19, 13, 13]
  });
});

test('inventory toggle defaults and saved form values have separate lifetimes', t => {
  const root = scratch(t);
  generate(root);
  const dir = join(root, 'retain');
  const ui = read(dir, 'resource_packs/retain/ui/inventory_screen.json');
  const panel = ui.recipe_inventory_screen_content.modifications[0].value[0].aw_retain;
  const [a, b, c, d] = panel.controls.map(entry => Object.values(entry)[0]);
  assert.deepEqual([a, b, c, d].map(v => v.toggle_default_state), [false, false, false, true]);
  assert.equal(a.toggle_name, b.toggle_name);
  assert.equal(b.bindings, undefined);
  assert.deepEqual(c.bindings, [{ binding_type: 'view', source_control_name: 'aw_A',
    source_property_name: '#toggle_state', target_property_name: '#toggle_state' }]);
  const rows = result('retain');
  assert.deepEqual(rows.filter(r => r.op === 'spawn').map(r => [r.session, r.value]), [[1, null], [2, true]]);
  assert.deepEqual(rows.filter(r => r.op === 'show').map(r => r.defaultValue), [false, true, true, true, false]);
  assert.deepEqual(rows.filter(r => r.op === 'save').map(r => [r.submitted, r.value]), [[true, true], [false, false]]);
  assert.deepEqual(rows.filter(r => r.op === 'cancel').map(r => r.value), [true, true, false]);
});

test('chest tooltip memory keeps separate slot values and hides empty labels', t => {
  const root = scratch(t);
  generate(root);
  const ui = read(root, 'hover/resource_packs/hover/ui/chest_screen.json');
  const rows = ui.small_chest_panel.modifications[0].value[0].aw_hover.controls;
  const sample = JSON.parse(readFileSync('src/examples/HoverMemory.mdx', 'utf8').split('```json')[1].split('```')[0]);
  const slot = rows[0].aw_slot_0;
  assert.deepEqual(sample.aw_slot_0, { ...slot, controls: [slot.controls[1], slot.controls[4]] });
  const indices = [0, 1, 2, 3, 8];
  rows.forEach((row, i) => {
    const n = indices[i];
    const controls = Object.assign({}, ...row['aw_slot_' + n].controls);
    const memory = controls['aw_memory_' + n];
    const label = controls['aw_safe_' + n];
    assert.equal(memory.collection_index, n);
    assert.equal(label.collection_index, n);
    assert.equal(memory.bindings[1].binding_condition, 'visibility_changed');
    assert.equal(label.bindings[2].source_control_name, 'aw_memory_' + n);
    assert.equal(label.bindings[1].source_property_name, '(not (#item_id_aux = -1))');
  });
  const records = result('hover/observations');
  assert.equal(records.length, 19);
  assert.equal(records.filter(r => r.file.endsWith('Down')).length, 6);
  let last = Array(5).fill(null);
  for (const r of records) {
    const png = readFileSync('trials/addon-runtime/results/hover/' + r.file + '.png');
    assert.equal(png.readUInt32BE(0), 0x89504e47);
    if (r.file.endsWith('Down')) assert.deepEqual(r.raw, Array(5).fill(null));
    last = r.raw.map((name, i) => name ?? last[i]);
    assert.deepEqual(r.old, last);
    assert.deepEqual(r.show, last.map((name, i) => r.aux[i] === -1 ? null : name));
    assert.equal(r.show[4], 'FIXED');
  }
});

test('potion pairs match the published recipe, world-specific descriptors and inventory changes', t => {
  const root = scratch(t);
  generate(root);
  const recipe = (pack, key) => read(root, pack, 'behavior_packs', pack, 'recipes', key + '.json');
  const example = readFileSync('src/examples/FirePotionPair.mdx', 'utf8').split('```json')[1].split('```')[0];
  assert.deepEqual(JSON.parse(example), recipe('potion', 'pair'));
  for (const [pack, count, wins, skipped] of [['potion', 25, 8, 6], ['firepair', 7, 4, 2]]) {
    const [{ wire }, ...rows] = result(pack);
    const mixed = pack === 'firepair';
    assert.equal(wire.length, mixed ? 3 : 5);
    let valid = 0, crafted = 0;
    for (const r of rows) {
      const [key, a, b] = r.test.split(' ');
      const slots = key === 'pair' ? [28, 29] : [28, 29, 30];
      if (r.excluded) {
        assert.equal(r.excluded, 'incomplete-grid');
        assert.ok(r.slots.length < slots.length);
        assert.ok(rows.some(x => !x.excluded && x.test === r.test));
        continue;
      }
      valid++;
      assert.deepEqual(r.slots, slots);
      const pair = [a, b].sort().join('_');
      const name = mixed ? 'fire_' + pair : key;
      const id = mixed ? 'aw:' + name : 'aw:pot_' + key;
      const descriptor = wire.find(x => x.id === id);
      const accept = mixed ? ['12_12', '12_13', '13_13'].includes(pair)
        : key === 'coal' ? [a, b].every(x => /^\d+$/.test(x))
        : pair === (key === 'sugar' ? '13_13' : '12_12');
      if (!accept) {
        assert.deepEqual(r.craft, []);
        assert.deepEqual(r.after, r.before);
        continue;
      }
      crafted++;
      const def = recipe(pack, name);
      const rec = def['minecraft:recipe_shaped'] ?? def['minecraft:recipe_shapeless'];
      assert.equal(rec.description.identifier, id);
      const inputs = rec.ingredients ?? [rec.key.P, rec.key.P];
      assert.deepEqual(descriptor.items.slice(0, 2).map(x => x[1]),
        inputs.slice(0, 2).map(x => x === 'minecraft:potion_type:fire_resistance' ? 12 : x.data ?? 32767));
      assert.deepEqual(r.craft, [descriptor.net]);
      assert.deepEqual(r.after, [[pack === 'potion' && r.n === 15 ? 0 : 4, rec.result.item, 1, null, null, null]]);
    }
    assert.deepEqual([valid, crafted, rows.length - valid], [count, wins, skipped]);
  }
});

test('crafting returns fixed tool data while block interaction increments the named tool', t => {
  const root = scratch(t);
  generate(root);
  const [first, ...a] = result('filetool');
  const [second, ...b] = result('filereturn');
  assert.match(first.diagnostic[0], /aw:wear_extra .*unsupported multiple output types/);
  assert.deepEqual(second.diagnostic, []);
  const dir = pack => join(root, pack, 'behavior_packs', pack);
  const shaped = read(dir('filereturn'), 'recipes', 'batch.json')['minecraft:recipe_shaped'];
  assert.deepEqual(shaped.result[1], { item: 'aw:file', data: 4 });
  const code = readFileSync(join(dir('filetool'), 'scripts/main.js'), 'utf8');
  const sample = readFileSync('src/examples/ToolWear.mdx', 'utf8');
  assert.ok(sample.includes(code.slice(code.indexOf('function clean'), code.indexOf('world.beforeEvents')).trim()));
  assert.deepEqual([...a, ...b].filter(r => r.op === 'craft').map(r => [r.block, r.output]),
    [['minecraft:stonecutter_block', 'minecraft:cobblestone']]);
  for (const i of [1, 5, 7]) {
    assert.equal(a[i].items.length, 1);
    assert.equal(a[i].items[0][1], i === 5 ? 'minecraft:iron_boots' : 'minecraft:iron_helmet');
  }
  assert.deepEqual(a[3].items.map(x => x[1]), ['minecraft:leather_helmet', 'aw:file']);
  for (const i of [13, 16]) {
    assert.deepEqual(a[i].items[0], [0, 'aw:file', 1, 'Rust File', 3]);
    assert.deepEqual(a[i + 2].items, [[0, 'aw:file', 1, 'Rust File', 4], [1, 'minecraft:iron_helmet', 1, null, 0]]);
    assert.equal(a[i].empty, a[i + 2].empty);
  }
  assert.equal(a[18].empty, 0);
  assert.equal(a[19].items[0][4], 9);
  assert.deepEqual(a[21].items, [[1, 'minecraft:iron_helmet', 1, null, 0]]);
  assert.deepEqual(a[22].items, a[24].items);
  assert.deepEqual(b[1].items[0], [0, 'aw:file', 1, null, 0]);
  for (const i of [3, 5, 6]) assert.deepEqual(b[i].items[0], [0, 'aw:file', 1, null, 4]);
  assert.deepEqual(b.slice(4, 7).map(r => r.items.map(x => x[2])), [[1, 4], [1, 3, 1], [1, 2, 2]]);
});

test('piston break sources survive disabled drops and exclude same-tick controls', t => {
  const root = scratch(t);
  generate(root);
  const file = read(root, 'pistontrace', 'behavior_packs', 'pistontrace', 'blocks', 'popped.json');
  assert.equal(file['minecraft:block'].components['minecraft:movable'].movement_type, 'popped');
  for (const name of ['pistontrace', 'pistonsync']) {
    const rows = result(name);
    const sync = name === 'pistonsync';
    const row = (lane, op, t) => rows.find(r => r.lane === lane && r.op === op && r.t === t);
    const breaks = rows.filter(r => r.op === 'break');
    assert.equal(breaks.length, 5);
    assert.equal(rows.filter(r => r.op === 'piston').length, 16);
    assert.equal(rows.filter(r => r.op === 'player').length, 0);
    assert.equal(rows.filter(r => r.op === 'drop').length, sync ? 0 : 6);
    for (const lane of ['direct', 'chain', 'sticky']) {
      const b = row(lane, 'break', 4);
      const p = row(lane, 'piston', 4);
      assert.deepEqual(b.source, p.base);
      assert.equal(b.old, 'aw:popped');
      assert.equal(b.mark, true);
      assert.equal(b.current[1], lane === 'chain' ? 2 : 1);
      assert.deepEqual(p.locations, lane === 'chain' ? [[1, 0, 3]] : []);
      assert.deepEqual(p.blocks.map(x => x.slice(1)), p.locations);
    }
    for (const lane of ['command', 'silent']) assert.equal(row(lane, 'break', sync ? 4 : 0).source, null);
    for (const lane of ['torch', 'air']) assert.deepEqual(row(lane, 'piston', 4).locations, []);
    assert.deepEqual(row('torchChain', 'piston', 4).locations, [[1, 0, 15]]);
    assert.equal(row('torchChain', 'before', 0).line[2][0], 'minecraft:torch');
    assert.equal(row('torchChain', 'read', 10).line[2][0], 'minecraft:stone');
    assert.deepEqual(row('move', 'read', 20).line[2], ['aw:push_pull', true]);
    assert.deepEqual(row('pull', 'read', 20).line[1], ['aw:push_pull', true]);
    assert.equal(row('stop', 'read', 20).line[1][0], 'aw:immovable');
  }
});

test('wall torch input, falling events and outgoing lamp power are distinct', () => {
  const example = readFileSync('src/examples/TorchInput.mdx', 'utf8').split('```js')[1].split('```')[0].trim();
  assert.ok(readFileSync('trials/addon-runtime/torchpower.js', 'utf8').replaceAll('\r', '').includes(example.replaceAll('\r', '')));
  const faces = { east: 'west', west: 'east', north: 'south', south: 'north' };
  for (const name of ['torches', 'torchfilter']) {
    const rows = result(name);
    const matrix = rows.filter(r => r.op === 'read' && r.t === 24);
    assert.equal(new Set(matrix.map(r => r.row + '/' + r.col)).size, 56);
    for (const { row, col, target, lamp, face } of matrix) {
      const wall = Object.hasOwn(faces, row);
      if (wall) assert.equal(face, faces[row]);
      const power = row === 'above' || (wall && col === 'lamp') ? 0 : 15;
      assert.equal(target[1], power);
      assert.equal(lamp[1], row === 'below' && ['lamp', 'pass', 'both'].includes(col) ? 15 : 0);
      if (col === 'lamp') continue;
      const events = rows.filter(r => r.op === 'event' && r.t <= 56 && r.row === row && r.col === col);
      const levels = power ? [15] : [];
      assert.deepEqual(events.map(e => e.level), col === 'zero' ? [0, ...levels, ...(power ? [0] : [])] : levels);
      if (name === 'torchfilter') for (const e of events) assert.equal(e.filtered, wall ? 0 : e.level);
    }
  }
  const hand = col => result('torches').filter(r => r.op === 'hand' && r.col === col).map(r => r.target[1]);
  assert.deepEqual(hand('lamp'), [0, 15, 0, 0]);
  assert.deepEqual(hand('base'), [15, 15, 15, 0]);
});

test('edge offsets are evaluated at spawn and the render probe changes in place', t => {
  const root = scratch(t);
  generate(root);
  const effect = key => read(root, 'edges', 'resource_packs', 'edges', 'particles', key + '.particle.json').particle_effect.components;
  const example = JSON.parse(readFileSync('src/examples/EdgeSpawn.mdx', 'utf8').split('```json')[1].split('```')[0]);
  assert.deepEqual(example, Object.fromEntries(Object.entries(effect('spawn')).slice(0, 4)));
  assert.equal(example['minecraft:emitter_rate_instant'].num_particles, 192);
  assert.deepEqual(effect('late')['minecraft:emitter_shape_point'].offset, ['v.x', 'v.y', 'v.z']);
  assert.equal(effect('pulse')['minecraft:emitter_shape_point'].offset[0], 'v.late*2');
  const [a, b] = result('edges');
  assert.deepEqual(a.spawn, b.spawn);
  assert.deepEqual(a.late, b.late);
  assert.ok(a.spawn[4] > a.late[4] * 10);
  const center = ([x, y, u, v]) => [(x + u) / 2, (y + v) / 2];
  assert.deepEqual(center(a.pulseRed), center(b.pulseGreen));
  assert.ok(b.pulseGreen[4] > a.pulseRed[4]);
});

test('child time curves depend on parent context and event type', t => {
  const root = scratch(t);
  generate(root);
  const particle = key => read(root, 'cloudfade', 'resource_packs', 'daylight', 'particles', key + '.particle.json');
  assert.equal(particle('clock_1').particle_effect.events.begin.particle_effect.type, 'emitter_bound');
  const example = readFileSync('src/examples/CloudTime.mdx', 'utf8').split('```json')[1].split('```')[0];
  assert.deepEqual(JSON.parse(example), particle('clock_1_child'));
  const rows = result('daylight');
  const sample = name => rows.find(x => x.frame === name).children[1];
  for (const row of rows.slice(0, 10)) {
    const [a, b, c] = row.children;
    assert.deepEqual(a.slice(0, 2), [0, 0]);
    assert.deepEqual(c.slice(0, 2), [0, 0]);
    assert.deepEqual(b.slice(0, 2), row.parents[1].slice(0, 2));
  }
  assert.deepEqual(rows.slice(5, 10).map(r => r.children[1][0]), [119, 180, 0, 59, 119]);
  assert.deepEqual(sample('cloudNoon'), sample('lightNoon'));
  assert.ok(sample('lightNight')[0] - sample('cloudNight')[0] > 150);
});

test('particle position query follows the actor while explicit coordinates stay fixed', t => {
  const root = scratch(t);
  generate(root);
  const [zero, far, move] = result('positions');
  for (const r of [zero, far, move]) {
    assert.deepEqual(r.fixed, [119, 119, 119]);
    assert.deepEqual(r.script, r.fixed);
  }
  assert.deepEqual(zero.mapped, zero.fixed);
  assert.deepEqual(far.mapped, move.mapped);
  assert.notDeepEqual(far.mapped, zero.mapped);
  assert.ok(far.actor[0] > move.actor[0] && far.actor[1] < move.actor[1] && far.actor[2] > move.actor[2]);
  const folder = join(root, 'positions', 'resource_packs', 'positions', 'particles');
  const color = key => read(folder, key + '.particle.json').particle_effect.components['minecraft:particle_appearance_tinting'].color;
  assert.deepEqual(color('script'), color('clock_0'));
  assert.equal(color('mapped')[0], '0.5+v.wx/32');
});

test('particle depth grid disappears behind opaque walls and returns after removal', t => {
  const root = scratch(t);
  generate(root);
  const dir = join(root, 'walls', 'resource_packs', 'walls');
  const materials = read(dir, 'materials', 'particles.material').materials;
  for (const base of ['alpha', 'blend', 'opaque']) {
    for (const kind of ['plain', 'disable', 'always', 'greater', 'write']) {
      const key = base + '_' + kind;
      const params = read(dir, 'particles', key + '.particle.json').particle_effect.description.basic_render_parameters;
      assert.equal(params.material, kind === 'plain' ? 'particles_' + base : 'aw_' + key);
      if (kind !== 'plain') assert.ok(materials[params.material + ':particles_' + base]);
    }
  }
  const [open, stone, dark, clear, half, glass, front] = result('walls');
  assert.deepEqual([open, stone, dark, clear, half, glass, front].map(r => r.grid.flat().filter(Boolean).length),
    [15, 0, 0, 15, 6, 15, 1]);
  assert.equal(stone.pixels + dark.pixels, 0);
  assert.equal(open.pixels, clear.pixels);
  assert.equal(front.grid[1][2], 1);
});

test('two east culling rules rotate together and preserve full collision', t => {
  const root = scratch(t);
  generate(root);
  const dir = join(root, 'rails', 'resource_packs', 'rails', 'block_culling');
  const rules = name => read(dir, name + '.json')['minecraft:block_culling_rules'].rules;
  assert.deepEqual(rules('single'), rules('pair').slice(0, 1));
  assert.deepEqual(rules('pair'), ['first', 'second'].map(bone =>
    ({ direction: 'east', condition: 'same_block', geometry_part: { bone } })));
  const rows = result('rails');
  for (const row of rows.slice(0, 7)) {
    const index = ['railSouth', 'railWest', 'railNorth', 'railEast'].indexOf(row.frame);
    const expected = Array.from({ length: 5 }, () => [49, 49, 49]);
    if (index >= 0) expected[index] = [0, 49, 0];
    if (index === 3) expected[4] = [49, 49, 0];
    assert.deepEqual(row.grid, expected);
  }
  assert.deepEqual(rows.slice(7).map(r => [r.stand, r.y]), [['open', -51], ['east', -51], ['off', -52]]);
});

test('double chest mirrors persist while two extra controls leave diamonds on the cursor', t => {
  const root = scratch(t);
  generate(root);
  const panel = read(root, 'extra', 'resource_packs', 'extra', 'ui', 'chest_screen.json').large_chest_panel;
  const cells = panel.modifications[0].value.map(r => Object.values(r)[0].controls[1].item);
  assert.deepEqual(cells.map(c => Object.values(c.controls[0])[0].collection_index), [52, 53, 54, 55]);
  const rows = result('extra');
  const [start, saved, reload, final] = rows;
  for (const r of [start, saved, reload, final]) {
    assert.equal(r.size, 54);
    assert.deepEqual(r.slots.slice(2), ['Error', 'Error']);
  }
  assert.deepEqual(saved.slots.slice(0, 2), start.slots.slice(0, 2).reverse());
  assert.deepEqual(reload.slots, saved.slots);
  assert.deepEqual(final.slots, saved.slots);
  const pixels = k => rows.find(r => r.frame === 'extra' + k).cyan;
  for (const [a, b, c] of [['Pick', 'Next', 'Last'], ['Hold', 'Again', 'AgainLast']]) {
    assert.ok(pixels(a)[6] > 50);
    assert.deepEqual(pixels(a).slice(2, 4), [0, 0]);
    assert.deepEqual(pixels(a), pixels(b));
    assert.deepEqual(pixels(b), pixels(c));
  }
  assert.deepEqual(pixels('Merge'), pixels('Reload'));
});

test('four quarter turns and fifteen visual states resolve sixty yaw bins after reload', t => {
  const root = scratch(t);
  generate(root);
  const block = read(root, 'spin', 'behavior_packs', 'spin', 'blocks', 'spin.json')['minecraft:block'];
  assert.deepEqual(block.description.states['aw:f'], Array.from({ length: 15 }, (_, i) => i));
  assert.equal(block.components['minecraft:geometry'].n_way_visual_rotation.y, 'aw:f');
  assert.deepEqual(block.permutations.map(p => p.components['minecraft:transformation'].rotation[1]), [90, 180, 270]);
  const [grid, order, reload, ...placed] = result('spin');
  assert.deepEqual(reload.cells, order.cells);
  assert.deepEqual(reload.angles, order.angles);
  const wrap = a => (a % 60 + 60) % 60;
  const hits = ['00100', '00010', '10000', '01000'];
  for (const frame of [grid, order]) {
    assert.equal(frame.cells.length, 60);
    assert.equal(new Set(frame.angles.map(a => wrap(Math.round(a / 6)))).size, 60);
    frame.cells.forEach(([q, f, ray], i) => {
      assert.equal(ray, hits[q]);
      const step = wrap(4 * f - 15 * q);
      assert.equal(wrap(Math.round(frame.angles[i] / 6)), step);
      if (frame === order) assert.equal(step, i);
    });
  }
  const cycles = placed.splice(24);
  assert.equal(placed.length, 24);
  assert.equal(cycles.length, 2);
  for (const { ticks, states } of cycles) {
    assert.equal(states.length, 61);
    states.forEach(([a, b], i) => {
      assert.equal(ticks[i] - ticks[0], 2 * i);
      assert.equal(wrap(4 * a[1] - 15 * a[0]), wrap(i));
      assert.equal(wrap(4 * b[1] - 15 * b[0]), wrap(-i));
    });
    assert.deepEqual(states[0], states[60]);
  }
  for (const { yaw, q, f } of placed) assert.equal(wrap(4 * f - 15 * q), wrap(Math.round(yaw / 6)));
});

test('cooperating packs accept one reply and distinguish filtered dispatch from command success', t => {
  const root = scratch(t);
  generate(root);
  const rows = result('registry');
  for (const [name, roles] of [['registry', ['ask', 'offer']], ['registryrev', ['offer', 'ask']], ['registryone', ['ask']]]) {
    const packs = read(root, name, 'world_behavior_packs.json');
    assert.deepEqual(packs.map(p => p.pack_id), roles.map(role =>
      read(root, name, 'behavior_packs', role, 'manifest.json').header.uuid));
    const run = rows.filter(r => r.world === name);
    assert.equal(run.at(-1).done, true);
    const paired = roles.length === 2;
    assert.deepEqual(run.filter(r => r.closed).map(r => r.found), [paired ? [['mill', [2, 'grind']]] : [], []]);
    const replies = run.filter(r => r.reply);
    assert.deepEqual(replies.map(r => r.result), paired ? ['invalid', 'unknown', 'accepted', 'duplicate', 'unknown'] : []);
    if (paired) {
      assert.ok(replies.every(r => r.source === 'Server' && !r.entity && !r.initiator && !r.block));
      assert.equal(replies.at(-1).tick - run[0].tick, 12);
    }
    const received = run.filter(r => r.received).map(r => r.received);
    for (const prefix of ['a', 'k']) {
      assert.ok(received.includes('awsize:api' + prefix + '2049'));
      assert.ok(received.includes('awsize:cmd' + prefix + '2048'));
      assert.ok(!received.includes('awsize:cmd' + prefix + '2049'));
    }
    const labels = key => run.find(r => r.key === key)?.labels;
    assert.deepEqual(labels('api/coop:sub:test'), ['all']);
    assert.deepEqual(labels('api/coop:sub.test'), ['coop', 'all', 'first-coop']);
    assert.deepEqual(labels('api/bee:test'), ['bee', 'all', 'first-bee']);
    assert.equal(labels('cmd/coop:sub:test'), undefined);
    assert.ok(!run.some(r => r.labels?.includes('empty')));
  }
  assert.deepEqual(rows.filter(r => r.command).map(r => r.success), [0, 1, 0, 1, 1, 1, 1, 0, 0]);
  const after = rows.filter(r => r.hit?.[0] === 'after').map(r => r.hit.slice(1));
  assert.deepEqual(after, [['combined', 'coop:test'], ['combined', 'bee:test'], ['outside', 'bee:test']]);
});

test('target changes, death and removal differ and stable target codes survive sharing', t => {
  const root = scratch(t);
  generate(root);
  const def = read(root, 'aimcopy', 'behavior_packs', 'aimcopy', 'entities', 'hunter.json')['minecraft:entity'];
  const example = readFileSync(new URL('../src/examples/TargetLink.mdx', import.meta.url), 'utf8');
  const fragment = JSON.parse(example.split('```')[1].slice(4));
  for (const [k, fields] of Object.entries(fragment)) {
    for (const [id, value] of Object.entries(fields)) assert.deepEqual(def[k][id], value);
  }
  const all = result('aim');
  for (const run of [1, 2]) {
    const events = all.filter(r => r.run === run);
    const at = t => events.filter(e => e.t === t && e.signal).map(e => e.actor);
    assert.deepEqual(at(76), ['A', 'H']);
    assert.deepEqual(at(236), ['B', 'H']);
    assert.deepEqual(at(316), ['H']);
    assert.deepEqual(at(396), ['A', 'H']);
    assert.ok(events.every(e => !e.signal?.endsWith('.other')));
    assert.ok(events.filter(e => e.getters).every(e => e.getters.H === 'absent'));
    const shared = events.find(e => e.locks?.H && e.locks.R);
    assert.notEqual(shared.scores.H, shared.scores.R);
    assert.equal(shared.scores.C, 7);
    assert.equal(events.at(-1).done, true);
  }
  const samples = all.filter(r => r.run === 'copy' && r.t % 70 === 40);
  assert.deepEqual(samples.map(s => s.row.map(p => p[1])), [
    [1, 2, 3, 4], [15, 15, 16, 16], [0, 0, 27, 27],
    [31, 32, 33, 34], [45, 45, 46, 46], [0, 0, 57, 57]
  ]);
  let previous = Array(32).fill(0), simultaneous = 0;
  const crowd = all.filter(r => r.run === 'crowd' && r.scores);
  for (const { t, scores } of crowd) {
    assert.equal(scores.length, 32);
    const changed = scores.map((x, i) => x && x !== previous[i]);
    if (changed.slice(0, 16).some(Boolean) && changed.slice(16).some(Boolean)) simultaneous++;
    scores.forEach((x, i) => {
      if (x || t % 70 === 40) assert.equal(x, i < 16 ? 11 : 22);
      if (t % 70 === 65) assert.equal(x, 0);
    });
    previous = scores;
  }
  assert.equal(simultaneous, 30);
});

test('vault distinguishes overwrite, exchange, remainder and cursor recovery with and without space', t => {
  const root = scratch(t);
  generate(root);
  const bp = [root, 'vault', 'behavior_packs', 'vault'];
  assert.equal(read(...bp, 'manifest.json').dependencies[0].version, '2.12.0');
  const js = readFileSync(join(...bp, 'scripts', 'main.js'), 'utf8').replaceAll('\r', '');
  const example = readFileSync(new URL('../src/examples/VaultDeposit.mdx', import.meta.url), 'utf8');
  assert.ok(js.includes(example.trim().split('\n').slice(1, -1).join('\n').replaceAll('\r', '')));
  const all = result('vault');
  const stone = n => ['minecraft:stone', n];
  const dirt = ['minecraft:dirt', 3];
  for (const run of ['room', 'full']) {
    const rows = all.filter(x => x.run === run);
    assert.equal(rows.filter(x => x.test).length, 16);
    const probe = name => rows.find(x => x.test === name);
    for (const name of ['move occupied', 'move equal', 'move different count'])
      assert.deepEqual(probe(name).after, [null, stone(5), null]);
    assert.deepEqual(probe('move empty source').after, empty);
    assert.equal(probe('move empty source').error, null);
    for (const name of ['move same slot', 'move invalid']) assert.deepEqual(probe(name).after, probe(name).before);
    assert.equal(probe('move invalid').error, 'Error');
    assert.deepEqual(probe('swap occupied').after, [dirt, stone(5), null]);
    assert.deepEqual(probe('swap empty source').after, [dirt, null, null]);
    for (const [name, count] of [['transfer partial', 3], ['transfer full', 5]]) {
      assert.deepEqual(probe(name).after[0], stone(count));
      assert.deepEqual(probe(name).rest, stone(count));
    }
    assert.deepEqual(probe('transfer gap first').after, [null, stone(5), stone(62)]);
    for (const name of ['transfer merge first', 'transfer self'])
      assert.deepEqual(probe(name).after, [null, stone(64), stone(3)]);
    assert.deepEqual(rows.find(x => x.occupied), { run, occupied: 'occupied', moved: 'moved', repeated: 'stale',
      first: ['minecraft:emerald', 5] });
    const stages = rows.filter(x => x.stage);
    assert.deepEqual(stages.map(x => x.stage), run === 'room'
      ? ['before', 'deposit', 'closed', 'swap', 'reload', 'escape', 'settled', 'last']
      : ['before', 'deposit', 'swap', 'full', 'escape', 'settled', 'recovered']);
    if (run === 'full') assert.equal(rows.find(x => 'empty' in x).empty, 0);
    for (const r of stages) {
      assert.equal(r.owner, true);
      const ground = run === 'full' && ['escape', 'settled'].includes(r.stage);
      assert.equal(r.drops, ground ? 1 : 0);
      assert.equal(r.found.length + r.drops, 1);
      const { where, slot, ...tool } = (ground ? r.dropped : r.found)[0];
      assert.deepEqual(tool, { item: ['minecraft:diamond_pickaxe', 1], name: 'Field pick',
        lore: ['First line', 'Second line'], serial: 'v1', damage: 137, enchant: [['unbreaking', 2]] });
      if (!ground) {
        const chest = ['deposit', 'closed', 'swap', 'reload', 'full'].includes(r.stage);
        assert.equal(where, chest ? 'chest' : 'player');
        assert.equal(slot, chest ? (['closed', 'deposit'].includes(r.stage) ? 1 : 0)
          : (['before', 'recovered'].includes(r.stage) ? 8 : 1));
      }
    }
  }
});

test('vaultpair rechecks source and destination in both orders on BDS with two simulated players', t => {
  const root = scratch(t);
  generate(root);
  const bp = [root, 'vaultpair', 'behavior_packs', 'vaultpair'];
  assert.deepEqual(read(...bp, 'manifest.json').dependencies, [
    { module_name: '@minecraft/server', version: '2.12.0' },
    { module_name: '@minecraft/server-gametest', version: '1.0.0-beta' }
  ]);
  const snippet = readFileSync(new URL('../src/examples/VaultDeposit.mdx', import.meta.url), 'utf8');
  const script = readFileSync(join(...bp, 'scripts', 'main.js'), 'utf8').replaceAll('\r', '');
  assert.ok(script.includes(snippet.trim().split('\n').slice(1, -1).join('\n').replaceAll('\r', '')));
  const all = result('vaultpair');
  const expected = { take: ['moved', 'stale'], put: ['moved', 'occupied'],
    filled: ['occupied', 'moved'], replaced: ['stale', 'stale'] };
  for (const run of [1, 2]) {
    const rows = all.filter(r => r.run === run);
    assert.equal(rows.length, 34);
    assert.deepEqual(rows[0], { run, players: 2, sizes: [27, 36, 36] });
    assert.deepEqual(rows.at(-1), { run, done: true });
    for (let round = 0; round < 8; round++) {
      const order = round % 2 ? [1, 0] : [0, 1];
      for (const [mode, statuses] of Object.entries(expected)) {
        const row = rows.find(r => r.round === round && r.mode === mode);
        assert.deepEqual(row.order, order);
        assert.deepEqual(row.calls, order.map((i, j) => [i, 1, statuses[j]]));
        assert.deepEqual(row.all.slice().sort(), row.atDispatch.filter(Boolean).sort());
        assert.equal(row.drops, 0);
        if (mode === 'take') assert.equal(row.after[1 + order[0]], 'C');
        if (mode === 'put') assert.equal(row.after[0], 'P' + order[0]);
        if (mode === 'filled') assert.equal(row.after[1 + order[1]], 'C');
        if (mode === 'replaced') assert.deepEqual(row.after, ['R', null, null]);
      }
    }
  }
});

test('four-cell workbench maps input, reopens, restores a rejected grant and refunds on break', t => {
  const root = scratch(t);
  generate(root);
  for (const kit of ['bench', 'benchpair']) {
    const bp = [root, kit, 'behavior_packs', kit], rp = [root, kit, 'resource_packs', 'bench'];
    const def = read(...bp, 'blocks', 'bench.json')['minecraft:block'];
    assert.deepEqual(def.description.states['aw:grid'], Array.from({ length: 16 }, (_, i) => i));
    const manifest = read(...bp, 'manifest.json');
    assert.equal(manifest.dependencies[1].uuid, read(...rp, 'manifest.json').header.uuid);
    assert.deepEqual(manifest.dependencies.map(d => d.module_name).filter(Boolean),
      kit === 'bench' ? ['@minecraft/server'] : ['@minecraft/server', '@minecraft/server-gametest']);
    const visibility = def.components['minecraft:geometry'].bone_visibility;
    const bones = read(...rp, 'models', 'blocks', 'bench.geo.json')['minecraft:geometry'][0].bones;
    assert.deepEqual(Object.keys(visibility), bones.slice(1).map(b => b.name));
    const script = readFileSync(join(...bp, 'scripts', kit === 'bench' ? 'main.js' : 'bench.js'), 'utf8');
    assert.ok(script.includes('e.isFirstEvent'));
    assert.ok(script.includes('rev(b) !== revision'));
  }
  const rows = result('bench');
  const example = readFileSync(new URL('../src/examples/BenchGrid.mdx', import.meta.url), 'utf8');
  const top = Function(example.trim().split('\n').slice(1, -1).join('\n') + '\nreturn readTop;')();
  for (const run of ['creative', 'survival']) {
    const records = rows.filter(r => r.run === run);
    const at = name => records.find(r => r.stage === name);
    const held = records.slice(0, records.indexOf(at('held')));
    assert.equal(held.filter(r => r.origin).length, 1);
    assert.ok(held.some(r => r.held));
    assert.deepEqual(at('held').bag, [[12, 0]]);
    for (const r of records.filter(r => r.stage)) {
      const loose = r.drops.filter(([id]) => id === 'minecraft:iron_ingot').reduce((s, a) => s + a[1], 0);
      const [ingots, doors] = r.bag[0];
      assert.equal(ingots + 4 * doors + loose + [1, 2, 4, 8].filter(bit => r.mask & bit).length, 13);
    }
    for (const [i, row] of records.entries()) {
      if (!row.point || row.face !== 'Up') continue;
      const next = records.slice(i + 1).find(r => r.result);
      const view = top(row.mask, { x: row.point[0], z: row.point[2] }, { x: 0, z: 2 });
      if (['put', 'take'].includes(next.result)) assert.equal(next.mask, view[next.result]);
      if (next.result === 'occupied') assert.equal(view.occupied, true);
    }
    if (run === 'creative') {
      assert.ok(records.some(r => r.result === 'hand'));
      assert.equal(at('rejoin').mask, 15);
      assert.equal(at('rejoin').revision, at('four').revision);
      assert.deepEqual(at('crafted').bag, [[9, 1]]);
      assert.equal(at('headCheck').mask, 4);
      assert.deepEqual(at('destroy').drops, [['minecraft:iron_ingot', 4]]);
    } else {
      assert.deepEqual(records.filter(r => r.t === 27396 && r.ray)[0].ray, ['Up', 0.2838, 0.875, 0.448]);
      assert.equal(records.find(r => r.t === 27396 && r.point).index, 2);
      assert.equal(at('denied').mask, 15);
      assert.deepEqual(at('denied').bag, [[9, 0]]);
      assert.equal(at('retry').mask, 0);
      assert.deepEqual(at('retry').bag, [[9, 1]]);
      assert.equal(records.find(r => r.broke).refund, 2);
      assert.deepEqual(at('pickup').bag, [[9, 1]]);
    }
  }
});

test('workbench paired BDS uses separate simulation acceptance from committed grants', () => {
  const all = result('bench');
  for (const run of ['pair1', 'pair2', 'fast']) {
    const rows = all.filter(r => r.run === run);
    assert.equal(rows.at(-1).done, true);
    assert.deepEqual(rows.filter(r => r.method).map(r => r.ack), [[false, false], [false, false]]);
    const actions = rows.filter(r => r.action);
    assert.equal(actions.length, 24);
    for (const [j, r] of actions.entries()) {
      const accepted = run !== 'fast' || j % 2 === 0;
      assert.deepEqual(r.ack, [accepted, accepted]);
      if (j) assert.equal(r.t - actions[j - 1].t, run === 'fast' ? 7 : 14);
      const requests = rows.filter(x => x.t === r.t && x.origin === 'event');
      assert.deepEqual(requests.map(x => x.who), accepted ? r.order.map(i => 'AB'[i]) : []);
      assert.deepEqual(requests.map(x => rows.find(y => y.req === x.req && y.result).result),
        accepted ? [r.action, 'changed'] : []);
    }
    const at = stage => rows.find(r => r.stage === stage);
    assert.equal(at('restored').mask, 15);
    assert.equal(at('restored').revision, 1);
    assert.deepEqual(at('retried').bag, [[0, 0], [0, 1]]);
    assert.deepEqual(at('removed').drops, []);
    assert.equal(rows.find(r => r.requestedCraft).t, rows.find(r => r.requestedBreak).t);
    assert.deepEqual(at('broken').drops, [['minecraft:iron_ingot', 4]]);
    assert.deepEqual(at('broken').bag, [[0, 0], [0, 0]]);
  }
  const pace = all.filter(r => r.run === 'pace' && r.delay);
  assert.equal(pace.length, 15);
  for (const r of pace) {
    assert.equal(r.elapsed, r.delay);
    assert.deepEqual(r.first, [true, true]);
    assert.deepEqual(r.second, [r.delay >= 10, r.delay >= 10]);
  }
  const split = all.filter(r => r.run === 'split' && r.split);
  assert.equal(split.length, 7);
  for (const r of split) {
    assert.equal(r.elapsed, r.split);
    assert.equal(r.first && r.control, true);
    assert.equal(r.next, r.split >= 10);
  }
});

test('API comparison keeps incompatible majors and failures separate without executing inputs', t => {
  const dir = scratch(t);
  mkdirSync(join(dir, 'node_modules'));
  writeFileSync(join(dir, 'node_modules', 'extra.ts'), 'throw 1;');
  writeFileSync(join(dir, 'types.d.ts'), 'declare const a: number;');
  assert.throws(() => inputFiles(dir), /No JS or TS/);
  writeFileSync(join(dir, 'example.mjs'), 'throw 2;');
  assert.deepEqual(inputFiles(dir).map(f => basename(f)), ['example.mjs', 'types.d.ts']);
  assert.equal(versions.length, 33);
  const plan = packagePlan();
  assert.deepEqual(Object.values(plan.dependencies).filter(n => n.startsWith('npm:')),
    versions.map(v => 'npm:@minecraft/server@' + v));
  const ranges = intervals(versions.map(version => ({ version, ok: !['1.8.0', '2.11.0'].includes(version) })));
  assert.deepEqual(ranges, [['1.0.0', '1.7.0'], ['1.9.0', '1.19.0'], ['2.0.0', '2.10.0'], ['2.12.0', '2.12.0']]);
  const expected = {
    before: [['1.15.0', '1.19.0'], ['2.0.0', '2.12.0']], old: [['1.4.0', '1.19.0']],
    method: [['1.15.0', '1.19.0']], property: [['2.0.0', '2.12.0']], dynamic: [['2.10.0', '2.12.0']], mixed: []
  };
  const scans = result('levels').filter(r => r.case);
  assert.equal(scans.length, 6);
  for (const row of scans) {
    assert.equal(row.compiler, '5.6.3');
    assert.equal(row.errorsByVersion.length, 33);
    assert.deepEqual(row.ranges, expected[row.case]);
    assert.deepEqual(intervals(versions.map((version, i) => ({
      version, ok: row.errorsByVersion[i].length === 0
    }))), row.ranges);
  }
});

test('requested, promoted and observed module versions stay distinct in stacks and single-pack worlds', t => {
  const root = scratch(t);
  generate(root);
  const results = result('levels');
  for (const [kit, run, requests] of [
    ['levels', 'asc', versions], ['levelsback', 'desc', [...versions].reverse()],
    ['levelscancel', 'cancel', versions], ['solo1', 'solo1', ['1.0.0']], ['solo2', 'solo2', ['2.0.0']]
  ]) {
    const solo = requests.length === 1;
    const order = read(root, kit, 'world_behavior_packs.json').map(x => x.pack_id);
    const rows = results.filter(r => r.run === run);
    assert.equal(order.length, requests.length);
    assert.equal(new Set(order).size, requests.length);
    assert.equal(rows.filter(r => r.load).length, requests.length);
    for (const [i, api] of requests.entries()) {
      const name = 'api-' + api.replaceAll('.', '-');
      const dir = join(root, kit, 'behavior_packs', name);
      const pack = read(dir, 'manifest.json');
      assert.equal(order[i], pack.header.uuid);
      assert.deepEqual(pack.header.min_engine_version, [1, 26, 70]);
      assert.deepEqual(pack.dependencies, [{ module_name: '@minecraft/server', version: api }]);
      assert.ok(readFileSync(join(dir, 'scripts', 'main.js'), 'utf8').includes(JSON.stringify({ api, cancel: run === 'cancel' })));
      const row = rows.find(r => r.api === api);
      const legacy = api.startsWith('1.');
      const top = legacy ? '1.19.0' : '2.12.0';
      assert.equal(row.promotedTo, top === api ? null : top);
      assert.equal(row.before, true);
      assert.equal(row.old, legacy);
      assert.equal(row.props, legacy ? 'undefined' : 'function');
      if (run === 'cancel' && api !== '2.0.0') assert.deepEqual(row.clickTicks, []);
      else {
        assert.equal(row.clickTicks.length, solo ? 2 : 4);
        assert.equal(new Set(row.clickTicks).size, row.clickTicks.length);
        assert.equal(row.valid, legacy ? 'function' : 'boolean');
        assert.equal(row.component, legacy ? 'undefined' : 'function');
      }
      if (!solo) {
        assert.deepEqual(rows.filter(r => r.called?.includes(api)).map(r => r.tick), row.clickTicks);
        if (row.clickTicks.length) assert.equal(row.first, true);
        if (!legacy && run !== 'cancel') assert.equal(row.own, api === '2.12.0' ? 42 : null);
      }
    }
    if (!solo) {
      assert.equal(rows.filter(r => r.promotedTo).length, 31);
      const aims = rows.filter(r => r.aim);
      assert.deepEqual(aims.map(r => r.aim), ['00u', '33u', '70u', '73s']);
      for (const aim of aims) {
        if (run === 'cancel') assert.deepEqual(aim.called, ['2.0.0']);
        else assert.deepEqual([...aim.called].sort(), [...versions].sort());
      }
    }
  }
});

test('the six faces at eight signed positions keep event and ray coordinates separate', t => {
  const root = scratch(t);
  generate(root);
  const apis = ['1.15.0', '1.19.0', '2.0.0', '2.12.0'];
  for (const kit of ['faces', 'facesdual']) {
    const expected = apis.map(api => {
      const path = join(root, kit, 'behavior_packs', 'api-' + api.replaceAll('.', '-'));
      const manifest = read(path, 'manifest.json');
      assert.equal(manifest.dependencies[0].version, api);
      assert.equal(readFileSync(join(path, 'scripts', 'main.js'), 'utf8').includes('"dual":true'), kit === 'facesdual');
      return manifest.header.uuid;
    });
    assert.deepEqual(read(root, kit, 'world_behavior_packs.json').map(p => p.pack_id), expected);
  }
  const directions = ['West', 'East', 'Down', 'Up', 'North', 'South'];
  const Direction = Object.fromEntries(directions.map(face => [face, face]));
  const code = readFileSync(new URL('../src/examples/FacePair.mdx', import.meta.url), 'utf8');
  const [pair, ray] = Function('Direction', code.trim().split('\n').slice(2, -1).join('\n') +
    '\nreturn [facePairV2, fullCubeRayPointV2];')(Direction);
  const xyz = ([x, y, z]) => ({ x, y, z });
  const close = (x, y, tolerance = 0.000011) => assert.ok(Math.abs(x - y) < tolerance, x + ' vs ' + y);
  const records = result('faces');
  assert.deepEqual(records[0], { run: 'faceall', missed: '10u', retry: 'faceunder' });
  const cases = records.filter(r => r.v1);
  assert.equal(cases.length, 192);
  assert.equal(new Set(cases.map(r => r.aim)).size, 192);
  let reversed = 0, otherFace = 0, otherCell = 0;
  for (const r of cases) {
    assert.match(r.aim, /^[0-7][0-3][udnsew]$/);
    const site = Number(r.aim[0]);
    assert.deepEqual(r.pos, [site & 2 ? -4 : 3, site & 4 ? -40 : 64, site & 1 ? -4 : 3]);
    assert.equal(r.face[0].toLowerCase(), r.aim[2]);
    assert.equal(r.run, r.aim.endsWith('d') || r.aim === '10u' ? 'faceunder' : 'faceall');
    const axis = Math.floor(directions.indexOf(r.face) / 2);
    const axes = [[2, 1], [0, 2], [0, 1]][axis];
    const block = { location: xyz(r.pos) };
    const values = pair({ block, blockFace: r.face, faceLocation: xyz(r.v2) });
    const local = r.v1.map((n, i) => n - r.pos[i]);
    const cell = v => Number(v[0] >= 0.5) + 2 * Number(v[1] >= 0.5);
    const index = v => cell(axes.map(i => v[i]));
    assert.equal(index(local), Number(r.aim[1]));
    assert.equal(cell(values), index(local));
    if (index(r.v2) !== index(local)) reversed++;
    assert.equal(r.v2[axis], 0);
    axes.forEach((i, j) => close(values[j], local[i]));
    r.v1.forEach((n, i) => {
      close(r.v2[i], Math.abs(n - Math.trunc(n)));
      close(local[i], r.offset[i], 0.00042);
    });
    assert.equal(r.ray1[0], r.face);
    assert.equal(r.ray2[0], r.face);
    const worldPoint = ray({ block, face: r.ray2[0], faceLocation: xyz(r.ray2.slice(1)) });
    Object.values(worldPoint).forEach((n, i) => {
      close(n, r.v1[i], 0.000051);
      close(n - r.pos[i], r.ray1[i + 1]);
    });
    assert.equal(r.ray2[axis + 1], 0);
    close(r.eye[1] - r.head[1], 0.1, 0.000021);
    if (r.view2[0] !== r.face) otherFace++;
    else if (index(r.view2.slice(1)) !== index(local)) otherCell++;
  }
  assert.deepEqual([reversed, otherFace, otherCell], [144, 16, 16]);
  const dual = records.filter(r => r.run === 'dual');
  assert.equal(dual.length, 16);
  assert.equal(dual.filter(r => r.held === 'wool').length, 14);
  assert.equal(new Set(dual.filter(r => r.held === 'wool').map(r => r.face)).size, 6);
  for (const r of dual) {
    assert.deepEqual(Object.keys(r.before).sort(), apis);
    assert.deepEqual(r.after, r.held === 'wool' ? r.before : {});
    assert.deepEqual(r.before['1.15.0'], r.before['1.19.0']);
    assert.deepEqual(r.before['2.0.0'], r.before['2.12.0']);
  }
});

test('signed workbench cells consume one ingot and ambiguous top edges leave items alone', () => {
  const records = result('faces');
  const bench = records.filter(r => r.run === 'benchneg');
  const script = readFileSync(new URL('../trials/addon-runtime/bench.js', import.meta.url), 'utf8').replaceAll('\r', '');
  const example = readFileSync(new URL('../src/examples/BenchGrid.mdx', import.meta.url), 'utf8').replaceAll('\r', '');
  const face = readFileSync(new URL('../src/examples/FacePair.mdx', import.meta.url), 'utf8');
  const pair = Function('Direction', face.trim().split('\n').slice(2, -1).join('\n') +
    '\nreturn facePairV2;')({ Up: 'Up' });
  const readTop = Function(example.trim().split('\n').slice(1, -1).join('\n') + '\nreturn readTop;')();
  assert.ok(script.includes(example.slice(example.indexOf('function cell('), example.indexOf('function readTop')).trim()));
  const requests = bench.filter(r => r.origin);
  assert.equal(requests.length, 12);
  assert.deepEqual(requests.filter(r => r.index === 0).map(r => r.pos), [[2, 64, -2], [-2, 64, 2], [-2, 64, -2]]);
  for (const [i, row] of requests.entries()) {
    const next = bench.find(r => r.req === row.req && r.result);
    assert.equal(row.index, i % 4);
    assert.equal(row.point[1], 0.875);
    assert.equal(next.result, 'put');
    assert.equal(next.mask, [1, 3, 7, 15][i % 4]);
    assert.equal(next.mask, readTop(row.mask, { x: row.point[0], z: row.point[2] }, { x: row.pos[0], z: row.pos[2] }).put);
    assert.deepEqual(next.items, [12 - i, 0]);
  }
  const raw = records.filter(r => r.run === 'edgesraw');
  const guarded = records.filter(r => r.run === 'edgesfixed');
  assert.equal(raw.length, 28);
  assert.equal(guarded.length, 28);
  let refused = 0;
  for (const [i, r] of guarded.entries()) {
    for (const key of ['target', 'axis', 'n', 'point']) assert.deepEqual(r[key], raw[i][key]);
    const pos = { x: r.target[0], y: r.target[1], z: r.target[2] };
    const point = { x: r.point[0], y: r.point[1], z: r.point[2] };
    const cell = readTop(0, point, pos);
    const coords = pair({ block: { location: pos }, blockFace: 'Up', faceLocation: point });
    if (r.n === 0 || r.n === 1) {
      refused++;
      assert.equal(point[r.axis], 0);
      assert.equal(raw[i].remaining, 4);
      assert.equal(cell, undefined);
      assert.equal(coords, undefined);
      assert.equal(r.index, null);
      assert.equal(r.grid, 0);
      assert.equal(r.remaining, 5);
    } else {
      assert.equal(r.remaining, 4);
      assert.equal(r.index, r.n < 0.5 ? 0 : r.axis === 'x' ? 1 : 2);
      assert.equal(r.grid, 1 << r.index);
      assert.equal(cell.put, r.grid);
      assert.ok(Math.abs(coords[r.axis === 'x' ? 0 : 1] - r.n) < 0.000051);
    }
  }
  assert.equal(refused, 8);
  const pairs = records.filter(r => r.run === 'pairguard' && r.action);
  assert.equal(pairs.length, 24);
  for (const r of pairs) assert.deepEqual(r.results, [r.action, 'changed']);
});

test('versioned block codes invert every field combination and reject invalid data before writing', t => {
  const root = scratch(t);
  generate(root);
  const rows = result('palette');
  const original = makePalette(schemaFor(1));
  const codes = Array.from({ length: 48 }, (_, i) => i);
  assert.deepEqual(original.decode(26), { type: 'aw:dial', states: { 'aw:side': 'n', 'aw:level': 4, 'aw:armed': false } });
  const reverse = obj => Object.fromEntries(Object.entries(obj).reverse());
  const source = { version: 1, codes: [...codes] };
  const resolve = (id, states) => ({ type: { id }, getAllStates: () => reverse(states) });
  const manifest = n => read(root, 'palette' + n, 'behavior_packs', 'palette', 'manifest.json');
  for (const revision of [1, 2, 3, 4]) {
    const dir = join(root, 'palette' + revision, 'behavior_packs', 'palette');
    const pack = manifest(revision);
    assert.equal(pack.header.uuid, manifest(1).header.uuid);
    assert.deepEqual(pack.header.version, [1, 0, revision - 1]);
    assert.deepEqual(pack.dependencies, [{ module_name: '@minecraft/server', version: '2.12.0' }]);
    assert.equal(readFileSync(join(dir, 'scripts', 'codec.js'), 'utf8'),
      readFileSync(new URL('../trials/addon-runtime/palette.mjs', import.meta.url), 'utf8'));
    const fields = Object.entries(read(dir, 'blocks', 'dial.json')['minecraft:block'].description.states);
    assert.deepEqual(fields, schemaFor(revision).at(-1)[1]);
    const target = makePalette(schemaFor(revision));
    assert.equal(target.count, revision > 2 ? 40 : 48);
    for (let i = 0; i < target.count; i++) {
      const { type, states } = target.decode(i);
      assert.equal(target.encode(type, reverse(states)), i);
    }
    const batch = rows.filter(r => r.run === 'check' + revision);
    assert.equal(batch.find(r => r.checked).distinct, target.count);
    assert.deepEqual(batch.find(r => r.limits).limits, [2 ** 31, 2 ** 32 + 1, Number.MAX_SAFE_INTEGER]);
    assert.deepEqual(batch.filter(r => 'code' in r).map(r => r.code), codes);
    for (const r of batch.filter(r => 'code' in r)) {
      const { type, states } = original.decode(r.code);
      if (r.code >= target.count) assert.equal(r.direct, null);
      else {
        const readAs = target.decode(r.code);
        assert.equal(r.direct, original.encode(readAs.type, readAs.states) === r.code);
      }
      if (revision > 2 && states['aw:level'] === 4) {
        assert.throws(() => target.encode(type, states), /aw:level/);
        assert.equal(r.translated, null);
        assert.deepEqual(r.live, r.resolved);
        assert.deepEqual(r.live, { type, states: { ...states, 'aw:level': revision === 3 ? 7 : 0 } });
      } else {
        assert.equal(r.translated, target.encode(type, states));
        assert.equal(r.resolved, 'exact');
        if (r.code < 4 || r.code >= 24) assert.equal(r.live, 'exact');
        else assert.equal(r.live, undefined);
      }
    }
  }
  assert.equal(rows.filter(r => r.run === 'check2' && r.direct === false).length, 23);
  const moved = translate(source, 2, resolve);
  assert.equal(moved.codes[26], 35);
  assert.deepEqual(translate(moved, 1, resolve), source);
  assert.throws(() => translate(source, 3, resolve), /Entry 26.*aw:level/);
  assert.throws(() => translate(source, 4, resolve), /Entry 26.*aw:level/);
  assert.throws(() => translate(source, 1, () => resolve('minecraft:stone', { stone_type: 'stone' })), /Engine changed/);
  assert.deepEqual(source, { version: 1, codes });
  const stored = rows.find(r => r.stored);
  assert.deepEqual([stored.stored, stored.lengths, stored.delta], [28, [3760, 157], [3772, 169]]);
  for (const bad of [-1, 0.5, NaN, Infinity, 48, '1', null]) assert.throws(() => original.decode(bad));
  assert.throws(() => schemaFor(0));
  assert.throws(() => original.encode('missing', {}));
  assert.throws(() => original.encode('minecraft:stone', {}));
  assert.throws(() => original.encode('minecraft:stone', { stone_type: 'granite' }));
  assert.throws(() => original.encode('minecraft:stone', { other: 'stone' }));
  assert.throws(() => original.encode('aw:dial', { ...original.decode(26).states, 'aw:level': '4' }));
  assert.throws(() => makePalette([['x', []], ['x', []]]));
  for (const fields of [[['x', [1, 1]]], [['x', [1]], ['x', [2]]], [['x', []]]]) {
    assert.throws(() => makePalette([['t', fields]]));
  }
  const bits = Array.from({ length: 53 }, (_, i) => ['k' + i, [false, true]]);
  assert.throws(() => makePalette([['x', bits]]), /safe integer/);
  const large = makePalette([['x', bits.slice(1)]]);
  const wide = 2 ** 52 - 3;
  assert.equal(large.encode('x', large.decode(wide).states), wide);
  const noIterator = ['x', 'y'];
  Object.defineProperty(noIterator, Symbol.iterator, { value: undefined });
  assert.throws(() => new Set(noIterator));
  assert.equal(makePalette([['a', [['b', noIterator]]]]).encode('a', { b: 'y' }), 1);
});

test('state value iteration and conflicting direction aliases agree across client and BDS', () => {
  const rows = result('palette');
  const section = tag => rows.filter(r => r.run === tag).map(({ run, ...data }) => data);
  const a = section('local');
  assert.deepEqual(a, section('bds'));
  const lists = a.filter(r => r.list);
  assert.equal(lists.length, 7);
  for (const r of lists) {
    assert.equal(r.array, true);
    assert.equal(r.iterator, 'undefined');
    for (const k of ['copy', 'distinct', 'forOf']) assert.match(r[k], /not iterable/);
    for (const k of ['from', 'slice', 'json']) assert.equal(r[k], r.length);
    assert.equal(r.equal, true);
    assert.equal(r.index.length, r.length);
  }
  const scans = a.filter(r => r.scan);
  assert.equal(scans.length, 15);
  const total = k => scans.reduce((n, row) => n + row[k], 0);
  assert.deepEqual(['product', 'exact', 'chained', 'invalid', 'withErrors'].map(total), [331, 183, 183, 0, 0]);
  for (const s of scans) {
    assert.equal(s.fields.reduce((n, [, size]) => n * size, 1), s.product);
    assert.equal(Object.values(s.types).reduce((n, x) => n + x, 0), s.product);
    assert.equal(s.exact, s.chained);
  }
  for (const [id, product, exact] of [['stone', 7, 1], ['oak_log', 12, 3], ['acacia_button', 12, 12],
    ['yellow_candle', 8, 8], ['chest', 24, 4], ['wooden_door', 128, 32]]) {
    const s = scans.find(s => s.scan === 'minecraft:' + id);
    assert.deepEqual([s.product, s.exact], [product, exact]);
  }
  const links = section('linklocal');
  assert.deepEqual(links, section('linkbds'));
  for (const [type, names, changed] of [['minecraft:chest', ['north', 'north', 'north', 'south', 'west', 'east'], 18],
    ['minecraft:wooden_door', ['south', 'west', 'north', 'east'], 12]]) {
    const pairs = links.filter(r => r.direction === type && r.facing);
    assert.equal(pairs.length, names.length * 4);
    assert.equal(pairs.filter(r => r.oldFirst[1] !== r.newFirst[1]).length, changed);
    for (const r of pairs) {
      assert.equal(r.onlyOld[1], names[r.n]);
      assert.equal(r.onlyNew[1], r.facing);
      for (const k of ['newFirst', 'endOld', 'writeOld']) assert.deepEqual(r[k], r.onlyOld);
      for (const k of ['oldFirst', 'endNew', 'writeNew']) assert.deepEqual(r[k], r.onlyNew);
    }
  }
});

test('the wiki example upgrades whole lists only and reloaded copies keep the expected data', () => {
  const rows = result('palette');
  const js = readFileSync(new URL('../src/examples/StatePalette.mdx', import.meta.url), 'utf8');
  let saved;
  const world = { getDynamicProperty: () => saved, setDynamicProperty: (key, value) => { saved = value; } };
  const BlockPermutation = { resolve: (id, states) => ({ type: { id }, getAllStates: () => states }) };
  const [snapshot, migrate] = Function('world', 'BlockPermutation', 'makePalette', 'schemaFor', 'translate',
    js.trim().split('\n').slice(3, -1).join('\n') + '\nreturn [snapshot, migrate];'
  )(world, BlockPermutation, makePalette, schemaFor, translate);
  const table = makePalette(schemaFor(1));
  const blocks = Array.from({ length: table.count }, (_, i) => {
    const r = table.decode(i);
    return { typeId: r.type, permutation: BlockPermutation.resolve(r.type, r.states) };
  });
  const original = JSON.stringify(snapshot(blocks, 1));
  assert.equal(original.length, rows.find(r => r.stored).lengths[1]);
  assert.throws(() => migrate('aw:palette', 2));
  for (const v of [2, 3]) {
    saved = original;
    if (v === 2) migrate('aw:palette', v);
    else {
      assert.throws(() => migrate('aw:palette', v), /Entry 26/);
      assert.equal(saved, original);
      assert.equal(rows.find(r => r.run === 'move3' && r.blocked).unchanged, true);
    }
    for (const run of ['move' + v, 'verify' + v]) {
      const log = rows.find(r => r.run === run && 'storedVersion' in r);
      assert.deepEqual(JSON.parse(saved), { version: log.storedVersion, codes: log.codes });
      assert.equal(log.matched, 48);
      assert.equal(log.storedVersion, v === 2 ? 2 : 1);
    }
  }
});

test('queue rotates equal priorities, limits work and recovers after a throwing step', t => {
  const root = scratch(t);
  generate(root);
  const bp = join(root, 'jobs/behavior_packs/jobs');
  assert.deepEqual(read(bp, 'manifest.json').dependencies, [{ module_name: '@minecraft/server', version: '2.12.0' }]);
  assert.equal(readFileSync(join(bp, 'scripts/queue.js'), 'utf8'),
    readFileSync(new URL('../trials/addon-runtime/queue.mjs', import.meta.url), 'utf8'));
  assert.throws(() => makeQueue('unknown'));
  const q = makeQueue(), seen = [];
  for (const n of [-1, 4, NaN, 1.2]) assert.throws(() => q.enqueue(n, () => true));
  assert.throws(() => q.drain(-1));
  const skip = q.enqueue(0, () => assert.fail());
  skip();
  const cancel = q.enqueue(0, () => { seen.push(1); cancel(); return false; });
  q.enqueue(0, () => q.drain(99));
  q.enqueue(3, () => { seen.push(2); return true; });
  assert.equal(q.drain(0), 0);
  assert.equal(q.drain(2), 2);
  assert.deepEqual(seen, [1]);
  assert.throws(() => q.drain(2), /nested/);
  assert.equal(q.pending, 1);
  assert.equal(q.drain(8), 1);
  assert.deepEqual(seen, [1, 2]);
  // Sustained demand in every lane, independent of engine timing.
  for (const [policy, expected] of [['fair', [800, 400, 300, 100]], ['priority', [1600, 0, 0, 0]]]) {
    const demand = makeQueue(policy), counts = [0, 0, 0, 0];
    counts.forEach((_, i) => demand.enqueue(i, () => { counts[i]++; return false; }));
    for (let i = 0; i < 100; i++) demand.drain(16);
    assert.deepEqual(counts, expected);
  }
});

test('six block queues replay every measured tick and distinguish input wait from throughput', () => {
  const rows = result('jobs').filter(r => r.policy);
  const clicks = [], native = [];
  for (const world of ['up', 'down']) {
    const list = rows.filter(r => r.world === world);
    const order = ['fifo', 'priority', 'fair'];
    assert.deepEqual(list.map(r => r.policy), world === 'up'
      ? [...order, 'native', 'nativeback'] : [...order.reverse(), 'nativeback', 'native']);
    for (const r of list) {
      const steps = [], totals = [0, 0, 0, 0, 0, 0];
      for (const [from, to, ...writes] of r.runs) {
        assert.equal(from, steps.length + 1);
        assert.ok(from <= to && to <= r.end);
        for (let dt = from; dt <= to; dt++) {
          steps.push(writes);
          writes.forEach((n, i) => { totals[i] += n; });
        }
      }
      assert.equal(r.errors, 0);
      assert.equal(r.end, steps.length);
      assert.deepEqual(r.count, [2048, 512, 384, 128]);
      assert.deepEqual(totals.slice(0, 4), r.count);
      if (r.policy.startsWith('native')) {
        assert.deepEqual([r.end, ...totals.slice(4), r.inputs.length], [2, 0, 0, 0]);
        native.push(steps[0].reduce((a, b) => a + b));
        continue;
      }
      assert.deepEqual([r.end, ...totals.slice(4), r.inputs.length], [193, 12, 4, 16]);
      assert.deepEqual(r.inputs.filter(x => !x.manual).map(x => x.queued), Array.from({ length: 12 }, (_, i) => 1 + 12 * i));
      const q = makeQueue(r.policy), left = [...r.count];
      let writes, tick;
      left.forEach((_, i) => q.enqueue(i, () => { writes[i]++; return --left[i] === 0; }));
      for (tick = 1; tick <= r.end; tick++) {
        writes = [0, 0, 0, 0, 0, 0];
        for (const input of r.inputs.filter(x => x.queued === tick)) {
          q.enqueue(0, () => {
            writes[input.manual ? 5 : 4]++;
            assert.equal(input.applied, tick);
            assert.equal(input.wait, tick - input.queued);
            if (r.policy === 'fifo' && input.manual) clicks.push(input.wait);
            if (r.policy !== 'fifo') assert.equal(input.wait, 0);
            return true;
          });
        }
        assert.equal(q.drain(16), 16);
        assert.deepEqual(writes, steps[tick - 1]);
      }
      assert.equal(q.pending, 0);
      const times = [steps.findLastIndex(x => x[0]) + 1, steps.findIndex(x => x[3]) + 1, steps.findLastIndex(x => x[3]) + 1];
      assert.deepEqual(times, { fifo: [128, 185, 192], priority: [129, 186, 193], fair: [193, 1, 128] }[r.policy]);
    }
  }
  assert.deepEqual([clicks.length, Math.min(...clicks), Math.max(...clicks)], [8, 63, 168]);
  assert.deepEqual([Math.min(...native), Math.max(...native)], [1490, 1952]);
});

test('clearJob, generator return and explicit release have distinct cleanup results', () => {
  const rows = result('jobs');
  const local = rows.filter(r => r.done === 'cancel');
  assert.equal(local.length, 2);
  for (const r of local) assert.deepEqual([r.early, r.self, r.ordinary, r.finalized], [0, 3, 12, ['ordinary']]);
  const bds = rows.filter(r => r.bds);
  assert.equal(bds.length, 2);
  assert.deepEqual(bds[0].cleanup, bds[1].cleanup);
  assert.deepEqual(bds[0].cleanup.map(r => [r.mode, r.steps, r.finally, r.release, r.held, r.returned ?? null]), [
    ['ordinary', 12, 1, 1, false, null], ['earlyReturn', 0, 0, 0, true, true],
    ['earlyRelease', 0, 0, 1, false, null], ['self', 3, 0, 0, true, null],
    ['selfReturn', 3, 1, 1, false, true], ['selfRelease', 3, 0, 1, false, null],
    ['cooperate', 3, 1, 1, false, null]
  ]);
});

test('offline awards survive the BDS save and local return with and without a matching fake', t => {
  const dir = scratch(t);
  generate(dir);
  for (const name of ['ledger', 'aliases', 'ledgerpair']) {
    const manifest = read(dir, name, 'behavior_packs', name, 'manifest.json');
    assert.deepEqual(manifest.header.min_engine_version, [1, 26, 70]);
    const versions = manifest.dependencies.map(d => d.version);
    assert.deepEqual(versions, name === 'ledgerpair' ? ['2.12.0', '1.0.0-beta'] : ['2.12.0']);
  }
  const rows = result('ledger');
  const at = (name, phase) => rows.find(r => r.case === name && r.phase === phase);
  const errors = Array(3).fill('throws:Error');
  for (const name of ['solo', 'twin']) {
    assert.equal(at(name, 'new').hasIdentity, false);
    assert.equal(at(name, 'new').missing, 'throws:Error');
    assert.deepEqual(at(name, 'player').direct, [7401, 20, null]);
    assert.deepEqual(at(name, 'player').text, errors);
    const control = name === 'twin';
    const award = at(name, 'award');
    assert.deepEqual([award.sum, award.created, award.textSum], [27, true, control ? 950 : null]);
    for (const phase of ['offline', 'written', 'rejoin']) {
      const r = at(name, phase);
      const live = phase === 'rejoin', after = phase !== 'offline';
      assert.equal(r.online, live ? 1 : 0);
      assert.equal(r.match, true);
      const player = r.rows.find(i => i.type === 'Player');
      assert.ok(player.bound && player.valid && player.savedId);
      assert.equal(player.live, live ? 'minecraft:player' : 'throws:Error');
      assert.equal(player.alias, live ? -1 : 1);
      assert.deepEqual(player.scores, after ? [7401, 27, 3] : [7401, 20, null]);
      if (live) assert.deepEqual(r.direct, player.scores);
      if (control) {
        const fake = r.rows.find(i => i.type === 'FakePlayer');
        assert.equal(fake.bound, false);
        assert.deepEqual(fake.scores, [7401, after ? 950 : 900, null]);
        assert.deepEqual(r.text, fake.scores);
      } else assert.equal(r.rows.length, 1);
    }
  }
  assert.deepEqual(at('solo', 'rejoin').text, errors);
  assert.deepEqual(at('drop', 'drop').absent, [false, null]);
  assert.equal(at('drop', 'drop').sum, 11);
  assert.deepEqual(at('drop', 'rejoin').direct, [7401, 11, null]);
  const reset = at('gone', 'unpin');
  assert.deepEqual([reset.removed, reset.valid, reset.listed], [[true, false, true], false, false]);
  assert.equal(at('gone', 'empty').before.valid, false);
  assert.deepEqual(at('gone', 'empty').before.scores, errors);
  const again = at('gone', 'rejoin');
  assert.equal(again.rows.length, 1);
  assert.equal(again.before.savedId, false);
  assert.deepEqual(again.direct, [7401, 900, null]);
  assert.deepEqual(again.text, errors);
});

test('an exact name can convert a fake participant unless a player identity is retained', () => {
  const rows = result('ledger').filter(r => r.mode);
  assert.equal(rows.length, 18);
  for (const mode of ['exact', 'case', 'different', 'pin', 'gone', 'first']) {
    const all = rows.filter(r => r.mode === mode);
    assert.deepEqual(all.map(r => r.phase), ['made', 'spawn', 'check']);
    const anchored = ['pin', 'first'].includes(mode);
    for (const r of all) {
      const changed = ['exact', 'gone'].includes(mode) && r.phase !== 'made';
      const named = r.rows.find(x => x.from === 'named');
      const extra = r.rows.find(x => x.from === 'prefixed');
      assert.equal(named.exact, !['case', 'different'].includes(mode));
      assert.equal(named.fold, mode !== 'different');
      assert.equal(named.type, changed ? 'Player' : 'FakePlayer');
      assert.deepEqual(named.scores, [null, 900, 42]);
      assert.equal(extra.type, 'FakePlayer');
      assert.deepEqual(extra.scores, [null, 755, null]);
      assert.equal(r.player, changed ? 'named' : anchored ? 'old' : null);
      assert.equal(r.unchanged, true);
      assert.deepEqual(r.direct, changed ? named.scores : anchored ? [13, null, null] : Array(3).fill('throws:Error'));
      assert.deepEqual(r.text, !changed && named.exact ? named.scores : Array(3).fill('throws:Error'));
    }
  }
});

test('two disconnected simulated players share a display name but retain distinct score rows', () => {
  const data = result('ledger');
  for (const pair of [1, 2]) {
    const rows = data.filter(r => r.pair === pair);
    const [live, collision, one, none, award, paid, back, created] = rows;
    assert.deepEqual([live, one, none, paid, back].map(r => [r.online, r.equalName]),
      [[2, false], [1, false], [0, true], [0, true], [2, true]]);
    assert.deepEqual([collision.ambiguous, collision.missing], [false, false]);
    assert.deepEqual(one.list.map(x => x.current), ['throws:Error', 21]);
    assert.deepEqual(none.list.map(x => x.entity), ['throws:Error', 'throws:Error']);
    assert.deepEqual(award.sums, [27, 29]);
    for (const row of [paid, back]) {
      assert.deepEqual(row.list.map(x => x.fresh), award.sums);
      assert.deepEqual(row.list.map(x => x.old), award.sums);
      assert.ok(row.list.every(x => x.linked && !x.player && x.current === 'throws:Error'));
    }
    assert.ok(created.newPlayers.every(x => !x.equal && x.coin === 'throws:Error' && x.owner === 'throws:Error'));
  }
});

test('interactive block families cover the default tags without classifying fence gates as doors', t => {
  const dir = scratch(t);
  generate(dir);
  const bp = join(dir, 'blockguard/behavior_packs/guard');
  assert.equal(read(bp, 'manifest.json').header.uuid, 'ca92d35e-f182-4763-a0ba-c5f85283313d');
  const script = readFileSync(join(bp, 'scripts/main.js'), 'utf8');
  assert.equal(script, readFileSync(new URL('../trials/addon-runtime/blockguard.js', import.meta.url), 'utf8'));
  const old = readFileSync(join(dir, 'guard-none-AB/behavior_packs/guard-A/scripts/main.js'), 'utf8');
  assert.match(old, /playerBreakBlock/);
  assert.doesNotMatch(old, /function family/);
  const snippet = readFileSync(new URL('../src/examples/InteractionGuard.mdx', import.meta.url), 'utf8');
  const family = s => s.replaceAll('\r', '').match(/function family\(id\) \{[\s\S]*?\n\}/)[0];
  assert.equal(family(script), family(snippet));
  const rows = result('blockguard');
  assert.deepEqual(rows.find(r => r.checked), { checked: 1507, failed: 0, oneWay: 13, hatches: 0, storage: 12 });
  const byGroup = name => rows.filter(r => r.group === name);
  assert.deepEqual(['door', 'hatch', 'button', 'other'].map(k => byGroup(k).length), [22, 22, 15, 7]);
  const tags = (k, tag) => byGroup(k).filter(x => x.tags.includes(tag)).length;
  assert.equal(tags('door', 'one_way_collidable'), 22);
  assert.equal(tags('hatch', 'one_way_collidable'), 22);
  assert.equal(tags('hatch', 'trapdoors'), 22);
  assert.ok(byGroup('hatch').some(r => r.id === 'minecraft:trapdoor'));
  assert.ok(!byGroup('button')[0].tags.some(tag => tags('button', tag) === 15));
  const extra = rows.find(r => r.extra === 'oneWay').hits;
  assert.equal(extra.length, 13);
  assert.ok(extra.every(x => x.endsWith('fence_gate')));
});

test('repeating the cancel check protects all fourteen targets while cancelling only the initial input misses them', () => {
  const data = result('blockguard');
  const gaps = data.filter(r => r.held);
  assert.deepEqual(gaps.map(x => [x.world, x.n, x.held]), [[2, 19, 'no-new-press'], [2, 23, 'no-before']]);
  assert.equal(gaps[0].before[0][7], false);
  assert.equal(gaps[1].before.length, 0);
  const matrix = data.filter(r => !r.held && ['matrix', 'retry'].includes(r.part));
  for (const r of matrix.filter(x => x.replaces)) {
    const a = gaps.find(x => x.n === r.replaces);
    assert.deepEqual([r.world, r.target, r.policy], [a.world, a.target, a.policy]);
  }
  const targets = ['upper', 'lower', 'copper', 'oak', 'hatch', 'button', 'wood', 'lever',
    'chest', 'barrel', 'trapped', 'metal', 'ender', 'craft'];
  const latencies = [];
  assert.equal(matrix.length, 84);
  for (const world of [1, 2]) for (const [j, target] of targets.entries()) {
    const group = matrix.filter(r => r.world === world && r.target === target);
    assert.equal(group.length, 3);
    const ok = group.find(r => r.policy === 'pass');
    const deny = group.find(r => !['first', 'pass'].includes(r.policy));
    const first = group.find(r => r.policy === 'first');
    assert.equal(ok.before[0][7], true);
    assert.ok(ok.after.length > 0);
    assert.ok(deny.before.length > 1 && deny.before[0][7] && deny.before.every(b => b[11]));
    assert.equal(deny.after.length + deny.place.length + deny.open.length, 0);
    // Natural copper oxidation changed the type in one run while the hatch stayed closed.
    assert.ok(deny.changes.every(([, state]) => state[1][1] !== true));
    if (world === 1 && target === 'hatch') {
      assert.deepEqual(deny.changes.map(([, state]) => state[1].slice(0, 2)),
        [['copper_trapdoor', false], ['exposed_copper_trapdoor', false]]);
    }
    assert.ok(first.before[0][7] && first.before[0][11]);
    assert.equal(first.after[0][7], false);
    assert.equal(first.after[0][4], first.before[0][4]);
    latencies.push(first.after[0][0] - first.before[0][0]);
    for (const allow of [first, ok]) {
      assert.equal(allow.open.length, j >= 8 ? 1 : 0);
      if (j < 8) assert.ok(allow.changes.some(x => x[1][1][1] === true));
      if (target === 'upper' || target === 'lower') assert.equal(allow.before[0][6], target === 'upper');
    }
  }
  assert.deepEqual([latencies.length, Math.min(...latencies), Math.max(...latencies)], [28, 4, 7]);
});

test('placement exceptions are narrow and interaction cancellation leaves other paths open', () => {
  const rows = result('blockguard');
  for (const world of [1, 2]) {
    const list = rows.filter(r => r.world === world && r.part === 'control');
    assert.equal(list.length, 26);
    if (world === 2) list.reverse();
    for (const i of [0, 1, 2]) assert.equal(list[i].open.length, 1);
    assert.equal(list[2].before[0][8], true);
    assert.equal(list[2].before[0][9], null);
    for (const i of [7, 10]) {
      const r = list[i];
      assert.deepEqual(r.before[0].slice(8), [true, 'minecraft:red_wool', 'North', false]);
      assert.deepEqual([r.place.length, r.open.length, r.final[2][0]], [1, 0, 'red_wool']);
    }
    for (const i of [4, 5, 6, 8, 11, 16]) assert.equal(list[i].open.length + list[i].place.length, 0);
    for (const i of [12, 13, 14]) {
      assert.equal(list[i].place.length, 0);
      assert.ok(list[i].changes.some(x => x[1][1][1] === true));
    }
    for (const r of list.slice(-4)) {
      assert.equal(r.policy, 'power');
      assert.equal(r.before.length + r.after.length, 0);
      assert.equal(r.final[1][1], true);
    }
  }
  const left = rows.filter(r => r.part === 'left');
  assert.equal(left.length, 2);
  assert.ok(left.every(r => !r.before.length && r.final[1][0] === 'air'));
});

test('armor meter separates slot damage, item-context errors and an unresolved query', t => {
  const root = scratch(t);
  generate(root);
  const piece = (mode, ...path) => read(root, mode, 'resource_packs/armorgauge', ...path);
  for (const [i, slot] of ['head', 'chest', 'legs', 'feet'].entries()) {
    const item = read(root, 'armorslots/behavior_packs/armorgauge/items', slot + '.json')['minecraft:item'];
    const max = item.components['minecraft:durability'].max_durability;
    assert.equal(item.components['minecraft:wearable'].slot, 'slot.armor.' + slot);
    const bits = (mode, file = slot) => Object.values(piece(mode, 'render_controllers', file + '.json').render_controllers)[0].part_visibility;
    for (const [file, top] of [[slot, max], ['iron_' + slot, [165, 240, 225, 195][i]]]) {
      const v = bits('armorslots', file);
      assert.equal(v.length, 18);
      assert.ok(v.every(x => Object.values(x)[0].includes('query.armor_damage_slot(' + i + ')')));
      assert.ok(v.slice(0, 9).every(x => Object.values(x)[0].includes('(' + top + ' - ')));
    }
    assert.equal(JSON.stringify(bits('armorname')).includes('item_remaining_durability'), i === 0);
    assert.match(bits('armorgauge')[0].bit_0_0, /query\.remaining_durability/);
    assert.match(bits('armorgauge')[9].bit_1_0, /query\.max_durability/);
  }
  const rows = result('armorgauge');
  const frames = rows.filter(r => r.frame && r.mode === 'armorslots');
  assert.equal(frames.length, 11);
  assert.equal(frames.flatMap(r => r.display).filter(Boolean).length, 42);
  for (const r of frames) {
    assert.deepEqual(r.display, r.rows.slice(0, 4).map(x => x && x.slice(2)));
  }
  const [missing, unresolved] = rows.slice(-2);
  assert.deepEqual(missing.display, Array(4).fill([0, 0]));
  assert.ok(missing.diagnostics.every(x => x.includes('does not have an item')));
  assert.deepEqual(unresolved.display, [null, ...frames[0].display.slice(1)]);
  assert.match(unresolved.diagnostics[0], /Failed to resolve query query\.item_remaining_durability/);
});

test('armor meter keeps zero distinct from a broken piece and observes writeback and locks', () => {
  const rows = result('armorgauge');
  const first = rows.filter(r => r.run === 1);
  assert.equal(first.length, 20);
  assert.ok(rows.every(r => r.unchanged));
  const gear = i => first[i - 1].rows.slice(0, 4);
  assert.deepEqual(gear(1), gear(2));
  assert.deepEqual(gear(2), gear(4));
  assert.deepEqual(gear(5).map(x => x[2]), first[3].copies);
  assert.deepEqual(first[5].rows[4], gear(5)[0]);
  assert.equal(gear(6)[0], null);
  assert.deepEqual(gear(9), gear(11));
  assert.ok(first[10].locked.every(Boolean));
  assert.ok(first[12].locked.every(x => !x));
  assert.deepEqual(gear(13).map(x => x[2]), gear(11).map(x => x[2] + 1));
  assert.deepEqual([16, 17, 18].map(i => gear(i)[3]?.[3] ?? null), [1, 0, null]);
  assert.deepEqual(gear(19), [['minecraft:carved_pumpkin'], null, null, null]);
  assert.deepEqual(first.at(-1).rows, rows.find(r => r.run === 2).rows);
});

test('armor meter checks three property lifetimes on both custom and iron armor', () => {
  const probes = result('armorgauge').filter(r => r.step === 'life');
  assert.deepEqual(probes.map(r => r.rows[0][0]), ['aw:gauge_head', 'minecraft:iron_helmet', 'minecraft:iron_helmet']);
  for (const row of probes) for (const key of ['damage', 'maxDurability', 'unbreakable']) {
    assert.deepEqual(row.lifetime[key + '.saved'], { same: 32 });
    const failure = key === 'unbreakable' ? 'InvalidItemStackError' : 'Error';
    for (const mode of ['chain', 'helper', 'detached']) {
      assert.deepEqual(row.lifetime[key + '.' + mode], { [failure]: 32 });
    }
  }
});

test('swing subscription filters reproduce tick lists for hand and source together', () => {
  const types = result('swing-types');
  assert.deepEqual(types.tests.map(([v]) => v), versions);
  assert.deepEqual(types.tests.filter(([, pass]) => pass).map(([v]) => v), versions.slice(25));
  const rows = result('swing');
  assert.equal(rows.length, 126);
  const core = rows.filter(x => [1, 2].includes(x.world));
  assert.equal(core.length, 84);
  const counts = {};
  for (const row of rows) {
    const expected = {};
    function add(name, tick) {
      (expected[name] ??= []).push(tick);
      if (row.world === 1 || row.world === 2) counts[name] = (counts[name] ?? 0) + 1;
    }
    for (const [tick, kind, src, hand] of row.events) {
      if (kind !== 'swing') continue;
      add(hand ? 'item' : 'empty', tick);
      if (['Mine', 'Attack', 'Build'].includes(src)) add(src.toLowerCase(), tick);
      if (src === 'Attack') add(hand ? 'attackItem' : 'attackEmpty', tick);
    }
    assert.deepEqual(row.filters, expected);
  }
  assert.deepEqual(counts, { attack: 283, attackItem: 234, attackEmpty: 49, item: 246, empty: 69, mine: 24, build: 2 });
  assert.deepEqual(rows.filter(x => x.blockedByWool).map(x => [x.n, x.ray[1]]),
    [10, 11, 12].map(n => [n, 'minecraft:red_wool']));
});

test('swing counts distinguish attack, hit, cancelled damage and resistance', () => {
  const rows = result('swing').filter(x => [1, 2].includes(x.world));
  const events = (x, name) => x.events.filter(e => e[1] === name);
  const single = rows.filter(x => x.pattern === 'tap' && events(x, 'hit').length);
  assert.equal(single.length, 13);
  assert.deepEqual(single.filter(x => x.target === 'cancel').map(x => events(x, 'hurt').length), [0, 0, 0]);
  assert.deepEqual(single.filter(x => x.target === 'resist').map(x => events(x, 'hurt')[0][2]), [0, 0, 0, 0]);
  const delta = single.map(x => events(x, 'hit')[0][0] - events(x, 'swing')[0][0]);
  assert.deepEqual(delta.sort(), [...Array(11).fill(0), 1, 1]);
  for (const x of rows) {
    if (x.initial) assert.equal(x.initial - x.final, events(x, 'hurt').reduce((s, e) => s + e[2], 0));
    if (x.pattern === 'hold' && x.hand === 'empty') assert.equal(events(x, 'swing').length, x.target === 'mine' ? 8 : 1);
  }
  for (const [ms, swings, hits, hurts] of [
    [80, [2, 3, 3, 3, 3, 4, 4, 4], [0, 0, 7, 8, 8, 8, 8, 8], [0, 0, 2, 2, 2, 2, 2, 2]],
    [180, [7, 7, 8, 8], [8, 8, 8, 8], [3, 3, 3, 3]],
    [320, [8, 8, 8, 8], [8, 8, 8, 8], [4, 4, 4, 4]]
  ]) {
    const tests = rows.filter(x => x.target === 'cow' && x.hand === 'blade' && x.pattern === 'p' + ms);
    for (const [event, expected] of Object.entries({ swing: swings, hit: hits, hurt: hurts })) {
      assert.deepEqual(tests.map(x => events(x, event).length).sort(), expected);
    }
  }
});

test('swing aim control distinguishes a calf from an adult at two pitches', () => {
  const rows = result('swing').filter(x => x.world === 3);
  for (const target of ['adult', 'calf']) for (const pitch of [16, 24]) {
    const subset = rows.filter(x => x.pitch === pitch && x.target === target);
    assert.equal(subset.length, 5);
    for (const x of subset) {
      assert.equal(x.baby, target === 'calf');
      assert.equal(x.height, x.baby ? 0.65 : 1.3);
      const contact = x.events.some(e => e[1] === 'hit' && e[3]);
      assert.equal(contact, !(x.baby && pitch === 16));
      assert.equal(x.aim.length, x.filters.attack.length + 1);
      assert.ok(x.aim.every(([, view, eye]) => view && eye === contact));
    }
  }
});

test('impact damage uses the projectile file format and can deliver a zero hurt event', t => {
  const root = scratch(t);
  generate(root);
  const bp = join(root, 'ricofmt', 'behavior_packs', 'ricofmt');
  assert.deepEqual(read(bp, 'manifest.json').header.min_engine_version, [1, 26, 70]);
  const rows = result('ricofmt');
  const filter = source => rows.filter(r => r.env === source).map(({ env, ...row }) => row);
  const local = filter('local');
  assert.equal(rows.length, 128);
  assert.deepEqual(filter('bds'), local);
  assert.equal(new Set(local.map(x => x.fmt + '-' + x.type)).size, 64);
  assert.equal(new Set(local.map(x => x.fmt)).size, 16);
  const inputs = { scalar: 6, pair: { min: 6, max: 6 }, range: { range_min: 6, range_max: 6 }, array: [6, 6] };
  for (const x of local) {
    const file = x.type + '_' + x.fmt.replaceAll('.', '_') + '.json';
    const def = read(bp, 'entities', file);
    assert.equal(def.format_version, x.fmt);
    const proj = def['minecraft:entity'].components['minecraft:projectile'];
    assert.deepEqual(proj.on_hit.impact_damage.damage, inputs[x.type]);
    const modern = ['1.26.50', '1.26.51', '1.26.60', '1.26.70'].includes(x.fmt);
    if (modern && x.type !== 'pair') {
      assert.equal(x.spawn, 'InvalidArgumentError');
      assert.equal(x.health, undefined);
      assert.equal(x.contacts, 0);
      assert.deepEqual(x.hurt, []);
      assert.equal(x.errors.length, x.type === 'range' ? 2 : 1);
      for (const error of x.errors) assert.match(error, x.type === 'range' ? /not present in the Schema/ : /expected an object/);
    } else {
      const zero = !modern && x.type === 'pair';
      assert.equal(x.spawn, true);
      assert.equal(x.errors, undefined);
      assert.equal(x.contacts, zero && ['1.26.30', '1.26.40', '1.26.41', '1.26.49'].includes(x.fmt) ? 3 : 1);
      assert.deepEqual(x.hurt, [zero ? 0 : 6]);
      assert.equal(x.health, zero ? 100 : 94);
    }
  }
  assert.equal(local.filter(x => x.health === 94).length, 40);
  assert.equal(local.filter(x => x.health === 100).length, 12);
});

test('ricochet example matches the kit and reflects its own shots on all six faces', t => {
  const root = scratch(t);
  generate(root);
  const bp = join(root, 'ricochet', 'behavior_packs', 'ricochet');
  const sample = readFileSync(new URL('../src/examples/Ricochet.mdx', import.meta.url), 'utf8').replaceAll('\r\n', '\n');
  const parts = sample.split('```');
  assert.deepEqual(JSON.parse(parts[1].slice(4)), read(bp, 'entities', 'dart.json'));
  assert.equal(parts[3].slice(3).trim(), readFileSync(join(bp, 'scripts', 'rebound.js'), 'utf8').replaceAll('\r\n', '\n').trim());
  const rows = result('ricochet');
  const group = env => new Map(rows.filter(x => x.env === env).map(({ env, ...x }) => [x.id, x]));
  const local = group('local'), bds = group('bds');
  assert.equal(rows.length, 95);
  assert.equal(local.size, 52);
  assert.equal(bds.size, 43);
  for (const [id, row] of bds) assert.deepEqual(row, local.get(id));
  const axes = { West: 0, East: 0, Up: 1, Down: 1, South: 2, North: 2 };
  const step = (v, face, gain) => v.map((p, i) => p * gain * (i === axes[face] ? -1 : 1));
  function near(v, expected) {
    assert.equal(v.length, expected.length);
    v.forEach((p, i) => assert.ok(Math.abs(p - expected[i]) < 0.00003));
  }
  const faces = new Set();
  for (let i = 1; i <= 6; i++) {
    const x = local.get('speed' + i), h = x.hits[0];
    faces.add(h.face);
    assert.equal(x.launched.length, 1);
    near([Math.hypot(...h.vector)], [1]);
    const expected = step(x.launched[0][2], h.face, 0.8);
    near(h.reuse[0], expected);
    near(x.path.find(s => s[0] === h.tick + 1).slice(5), expected);
  }
  assert.deepEqual(faces, new Set(Object.keys(axes)));
  for (let i = 1; i <= 3; i++) {
    const probe = local.get('probe' + i);
    assert.equal(probe.launched[0][4], i !== 1);
    assert.deepEqual(probe.hits.map(h => [h.tick, h.face]), Array.from({ length: 9 }, (_, j) => [5 + j, 'West']));
  }
  assert.equal(local.get('probe5').hits[0].valid, false);
  assert.equal(local.get('speed4').hits[0].faceLocation[1], 0);
  const hit = local.get('speed7').hits[0];
  assert.deepEqual(hit.velocity, [0.3, 0, 0.1125]);
  assert.deepEqual(hit.reuse[0], [-0.8, 0, 0.3]);
  assert.deepEqual(['probe8', 'probe9', 'speed9'].map(k => local.get(k).entity[0][0]), [8, 13, 9]);
  for (const k of ['speed7', 'speed8', 'speed9', 'speed10']) assert.equal(local.get(k).health, 97);
  assert.deepEqual(local.get('speed11').hits.map(h => [h.tick, h.face]), [[5, 'West'], [6, 'West']]);
  assert.equal(local.get('speed11').health, 100);
  assert.deepEqual(local.get('speed12').hits.map(h => h.tick), [3, 9, 16, 24]);
  for (let i = 1; i <= 7; i++) {
    const x = local.get('salvo' + i);
    assert.equal(x.hits.length, 4);
    assert.equal(x.after.length, 3);
    assert.equal(x.end, x.hits[3][0] + 1);
    let v = x.v;
    for (const [j, [tick, face, source]] of x.hits.entries()) {
      assert.equal(source, true);
      if (j === 3) break;
      v = step(v, face, 0.8);
      near(x.after[j], [tick + 1, ...v]);
    }
  }
  assert.deepEqual(local.get('salvo8').hits, []);
  assert.equal(local.get('salvo8').end, 100);
  assert.equal(local.get('salvoTarget').health, 97);
  const attribution = rows.filter(x => /^(owner|player)/.test(x.id));
  assert.equal(attribution.length, 24);
  const hits = attribution.filter(x => x.entity.length);
  assert.equal(hits.length, 21);
  assert.equal(hits.filter(x => x.damage[0][3]).length, 6);
  for (const x of hits) {
    assert.deepEqual(x.entity[0].slice(2, 4), [true, true]);
    assert.deepEqual(x.damage[0].slice(1), [3, 'projectile', x.kind === 'arrow', true, x.kind === 'arrow' ? x.shooter : 'aw:ric_' + x.kind]);
  }
  assert.deepEqual([local.get('demo1').hits[0].tick, local.get('demo1').damage[0][0]], [27, 44]);
});

test('score textures follow BP transitions, preserve identity edge cases and reject two client reads', t => {
  const root = scratch(t);
  generate(root);
  const bp = join(root, 'tintplain', 'behavior_packs', 'tint');
  const rp = join(root, 'tintplain', 'resource_packs', 'tint');
  assert.deepEqual(read(bp, 'manifest.json').modules.map(m => m.type), ['data']);
  const doc = readFileSync(new URL('../src/examples/ScoreTint.mdx', import.meta.url), 'utf8');
  const [fields, ac, rc] = doc.split('```').filter(x => x.startsWith('json')).map(s => JSON.parse(s.slice(s.indexOf('\n'))));
  const entity = read(bp, 'entities', 'player.json')['minecraft:entity'];
  for (const [section, group] of Object.entries(fields)) {
    for (const [key, value] of Object.entries(group)) assert.deepEqual(entity[section][key], value);
  }
  assert.deepEqual(read(bp, 'animation_controllers', 'tint.json'), ac);
  assert.deepEqual(read(rp, 'render_controllers', 'chest.json'), rc);
  const key = entity.description.animations.event;
  const states = ac.animation_controllers[key].states;
  for (let i = 0; i < 3; i++) {
    const state = states['c' + i];
    const event = state.on_entry[0].slice(3);
    assert.equal(entity.events[event].set_property['aw:event'], i);
    assert.deepEqual(state.transitions.map(s => Object.keys(s)[0]), Object.keys(states).filter(s => s !== 'c' + i));
  }
  const rows = result('tint'), sample = name => rows.filter(r => r.test === name);
  const frames = rows.filter(x => x.frame);
  assert.equal(frames.length, 33);
  assert.equal(frames.flatMap(x => x.colors).length, 105);
  for (const { frame } of frames) {
    const png = readFileSync(new URL('../trials/addon-runtime/results/' + frame, import.meta.url));
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [480, 259]);
  }
  const clamp = v => Math.min(2, Math.max(0, v));
  const plain = sample('plain');
  assert.equal(plain.length, 9);
  for (const x of plain) {
    assert.equal(x.checked, clamp(Number(x.step) || 0));
    assert.deepEqual(x.colors, [x.checked]);
  }
  const score = sample('score');
  assert.equal(score.length, 29);
  for (const x of score) {
    const n = x.score ?? 0;
    assert.equal(x.end[1], clamp(n));
    assert.equal(x.end[5], Math.fround(Math.max(n, 0)) % 3);
    if (x.step !== 'check') {
      assert.equal(x.end[0], clamp(n));
      assert.deepEqual(x.immediate, x.before);
    }
    if (x.frame) assert.deepEqual(x.colors.slice(0, 3), [x.end[0], x.end[1], Math.max(x.end[2], 0) % 3]);
  }
  assert.deepEqual(score.filter(x => x.step === 'unset').map(x => [x.identity, x.direct]), [[false, 'Error'], [true, null]]);
  assert.deepEqual(score.filter(x => x.step === 'check').map(x => x.colors), [[2, 1, 2, 0], [1, 1, 1, 0]]);
  assert.deepEqual([9, 10, 27, 28].map(n => [score[n - 1].end[3], score[n - 1].colors[3]]), [[0, 2], [0, 0], [0, 2], [0, 0]]);
  assert.equal(score[20].score % 3, 2);
  assert.equal(score[20].end[5], 1);
  const controls = sample('control');
  assert.equal(controls.length, 3);
  for (const x of controls) {
    assert.equal(x.error, 'InvalidArgumentError');
    assert.deepEqual(x.colors, [x.score, x.score, 0, 0]);
  }
  const messages = Object.keys(sample('errors')[0].messages).join('\n');
  for (const phrase of ['Failed to resolve query', 'only be used within behavior packs', 'property does not exist']) {
    assert.ok(messages.includes(phrase));
  }
});

test('same-tick score A to B to A can leave the wrong texture if writes compare against the current property', () => {
  const rows = result('tint').filter(r => r.test === 'burst');
  assert.equal(rows.length, 27);
  assert.equal(new Set(rows.map(x => [x.base, x.a, x.b].join())).size, 27);
  const delays = [];
  let stale = 0, next = 0;
  for (const { base, a, b, path, elapsed, score } of rows) {
    assert.equal(elapsed, 5);
    assert.equal(score, b);
    assert.deepEqual(path[0], [base, base, base, base]);
    assert.deepEqual(path[1], path[0]);
    const skip = a !== base && b === base;
    assert.deepEqual(path.at(-1), [skip ? a : b, b, b, b]);
    if (skip) stale++;
    assert.deepEqual(path[3].slice(2), [b, b]);
    assert.equal(path[2][2], path[2][3]);
    if (path[2][3] === b) next++;
    if (b !== base) delays.push(path.findIndex(r => r[1] === b) - 1);
  }
  assert.equal(stale, 6);
  assert.equal(next, 25);
  assert.deepEqual([delays.length, Math.min(...delays), Math.max(...delays)], [18, 1, 3]);
});

test('passenger yaw follows both actor and body with the passenger component on 1.26.70', t => {
  const root = scratch(t);
  generate(root);
  const entity = (kit, key) => read(root, kit, 'behavior_packs/rideyaw/entities', key + '.json');
  const locked = entity('rideyaw', 'locked');
  const example = readFileSync(new URL('../src/examples/RiderYaw.mdx', import.meta.url), 'utf8');
  assert.deepEqual(JSON.parse(example.split('```json')[1].split('```')[0]), locked);
  assert.deepEqual(locked['minecraft:entity'].components['minecraft:rotation_locked_to_vehicle'], {});
  const rows = result('rideyaw');
  const poses = rows.filter(r => r.both === 'pose');
  assert.equal(poses.length, 450);
  const look = { base: 137, east: 137, west: -125, wrap: 0, tilt: -80, zero: 0 };
  const heading = { base: 0, east: -90, west: 90, wrap: 170, tilt: 30, zero: 0 };
  const angle = (a, b) => Math.abs((a - b + 540) % 360 - 180);
  assert.equal(new Set(poses.map(r => [r.kind, r.i, r.step].join())).size, poses.length);
  for (const r of poses) {
    const def = entity('rideyaw', 'seat_' + r.i);
    const seat = def['minecraft:entity'].components['minecraft:rideable'].seats[0];
    assert.equal(def.format_version, '1.26.70');
    assert.equal(r.aboard, true);
    assert.deepEqual(r.delta, [0, 0.5, 0]);
    assert.equal(r.lock, seat.lock_rider_rotation ?? 181);
    assert.equal(r.turn, typeof seat.rotate_rider_by === 'number' ? seat.rotate_rider_by : 0);
    assert.deepEqual(r.cart, [0, heading[r.step]]);
    assert.equal(r.rider[1], r.kind === 'locked' ? heading[r.step] : look[r.step]);
    assert.ok(angle(r.rider[1], r.aim) < 0.01);
  }
  const sweep = rows.filter(r => r.both === 'sweep');
  assert.equal(sweep.length, 72);
  for (const [i, r] of sweep.entries()) {
    const yaw = (i * 35 + 175) % 360 - 180;
    assert.deepEqual([r.sweep, r.dt, r.i, r.same], [i, 1, i % 15, 15]);
    assert.deepEqual(r.before, [35, yaw]);
    assert.deepEqual(r.prev, [0, i ? sweep[i - 1].cart[1] : 0]);
    assert.deepEqual(r.cart, [25, yaw]);
    assert.deepEqual(r.rider, [0, yaw]);
  }
  const frames = rows.filter(r => r.frame);
  assert.equal(new Set(frames.map(r => r.frame)).size, 44);
  assert.equal(frames.flatMap(r => r.bearings).length, 654);
  for (const r of frames) {
    const png = readFileSync(new URL('../trials/addon-runtime/results/' + r.frame, import.meta.url));
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1220, 657]);
    assert.equal(r.bearings.length, r.frame.includes('-fmt-') ? 12 : 15);
  }
  for (const [kind, max] of Object.entries({ guest: 110.21, locked: 0.37, head: 110.21, visual: 59.38, match: 157.97 })) {
    const offsets = frames.filter(r => r.frame.startsWith('rideyaw-' + kind + '-'))
      .flatMap(r => r.bearings.map(pair => angle(...pair)));
    assert.equal(offsets.length, 90);
    assert.equal(+Math.max(...offsets).toFixed(2), max);
  }
});

test('seat settings, format boundary and the actual player input have distinct evidence', t => {
  const root = scratch(t);
  generate(root);
  const rows = result('rideyaw');
  const seats = rows.filter(r => r.both === 'seat');
  assert.equal(seats.filter(r => r.aboard).length, 204);
  assert.deepEqual(seats.filter(r => r.reason === 'seats: expected an array').map(r => r.i), [7, 8, 9]);
  for (const r of seats.filter(r => r.aboard)) {
    assert.equal(r.rider[1], r.kind.endsWith('fix') ? r.cart[1] : 137);
  }
  const cursor = rows.filter(r => r.local === 'cursor');
  const player = (via, i) => cursor.filter(r => r.via === via && r.i === i).map(r => r.rider[1]);
  assert.equal(cursor.length, 34 * 4);
  assert.ok(cursor.every(r => r.aboard));
  const free = [-0.0055, 83.1469, -83.1579, -83.1579];
  const fixed = [45, 45, 45, 135];
  const frame = (group, pose) => rows.find(r => r.frame === 'rideyaw-' + group + '-' + pose + '.png').bearings;
  for (const [i, v] of ['1.21.90', '1.26.59', '1.26.60', '1.26.69', '1.26.70'].entries()) {
    const entry = key => read(root, 'ridefmt/behavior_packs/rideyaw/entities', key + '.json');
    const edge = entry('edge_' + i);
    const single = entry('fmt_' + (5 + i));
    assert.equal(edge.format_version, v);
    assert.equal(single.format_version, v);
    const seat = single['minecraft:entity'].components['minecraft:rideable'].seats;
    assert.deepEqual([seat], edge['minecraft:entity'].components['minecraft:rideable'].seats);
    assert.deepEqual([seat.lock_rider_rotation, seat.rotate_rider_by], [0, 45]);
    assert.deepEqual(player('e', i), i < 2 ? fixed : free);
    assert.ok(Math.abs(frame('edge', 'base')[i][1] - (i < 2 ? 45 : 78)) < 1);
    assert.ok(Math.abs(frame('edgefix', 'base')[i][1] - (i < 2 ? 45 : 0)) < 1);
  }
  assert.deepEqual(player('o', 3), [45, 46, 44, 134]);
  assert.deepEqual(player('o', 4), [45, 75, 15, 105]);
  assert.deepEqual(player('o', 13), [0, 0, 0, 90]);
  assert.deepEqual(player('o', 2), fixed);
  assert.deepEqual(player('p', 2), free);
  assert.deepEqual(player('r', 2), free);
  const omitted = cursor.find(r => r.via === 'o' && r.i === 1);
  const explicit = cursor.find(r => r.via === 'o' && r.i === 11);
  assert.deepEqual([omitted.lock, omitted.rider[1], explicit.lock, explicit.rider[1]], [181, -0.0055, 181, 45]);
  const writes = rows.filter(r => r.local === 'write');
  assert.equal(writes.length, 60);
  assert.ok(writes.every(r => r.rider[1] === -0.0055));
  assert.ok(rows.filter(r => r.local === 'passive').every(r => r.rider[1] === 137));
  const names = rows.filter(r => r.both === 'name');
  assert.equal(names.length, 36);
  assert.equal(new Set(names.map(r => r.revision)).size, 12);
  for (const r of names) {
    const test = read(root, 'ridenames/behavior_packs/rideyaw/entities', r.group + '_' + r.i + '.json');
    assert.equal(test.format_version, r.revision);
    if (r.group === 'body_rotation_locked_to_vehicle') assert.match(r.reason, /not present in the Schema/);
    else assert.equal(r.rider[1], r.group === 'baseline' ? 137 : -90);
  }
});

test('legacy push booleans, direct contact and moving platforms are independent controls', t => {
  const root = scratch(t);
  generate(root);
  const rows = result('pushlab');
  const schema = rows.filter(r => r.run === 'schema');
  assert.equal(rows.length, 977);
  assert.equal(schema.length, 99);
  assert.equal(schema.filter(r => !r.spawned).length, 40);
  for (const r of rows) {
    const kit = ['force', 'range', 'schema'].includes(r.run) ? 'push' + r.run : 'pushlab';
    const file = read(root, kit, 'behavior_packs', kit, 'entities', 'case_' + r.i + '.json');
    assert.equal(file.format_version, r.v);
    const c = file['minecraft:entity'].components;
    const old = c['minecraft:pushable'];
    if (r.run === 'schema') {
      const fail = old !== undefined && r.v.startsWith('1.26.') && +r.v.split('.')[2] >= 10;
      assert.equal(r.spawned, !fail);
      if (fail) assert.equal(r.error, 'InvalidArgumentError');
      continue;
    }
    assert.deepEqual(r.ticks, [0, 1, 2, 3, 4, 6, 12]);
    assert.equal(r.path.length, r.ticks.length);
    assert.deepEqual(r.path[0].delta, [0, 0, 0]);
    const [x, y, z] = r.path.at(-1).delta;
    if (kit !== 'pushlab') continue;
    const block = old ? old.is_pushable_by_piston !== false : !!c['minecraft:pushable_by_block'];
    const entity = old ? old.is_pushable !== false : !!c['minecraft:pushable_by_entity'] && r.key !== 'ignore';
    const fall = c['minecraft:physics'].has_gravity;
    if (['head', 'stone', 'stand', 'slime', 'honey'].includes(r.test)) {
      assert.equal(r.line[1], 'piston_arm_collision');
    }
    if (r.test === 'water') assert.equal(r.line[2], 'water');
    if (r.test === 'stone') {
      assert.ok(x === 0.8 && z === 0 || z === 0.8 && x === 0);
      assert.equal(y, 0);
    } else if (r.test === 'slime' && block && fall) {
      assert.ok([7.4794, 7.6487].includes(x));
      assert.deepEqual([y, z], [-1, 0]);
    } else {
      const distance = {
        head: 0.8, impulse: 0.5503, water: 0.5792,
        stand: block ? (fall ? 1.8 : 1) : 0,
        slime: block ? 1 : 0, honey: block ? 0.5 : 0,
        overlap: entity ? (r.v === '1.26.70' ? 0.2842 : 0.3749) : 0
      };
      assert.deepEqual([x, y, z], [distance[r.test], r.test === 'stand' && block && fall ? -1 : 0, 0]);
    }
  }
  for (const run of ['local', 'BDS']) {
    const a = rows.filter(r => r.run === run);
    assert.equal(new Set(a.map(r => [r.test, r.reverse, r.i].join())).size, 272);
    assert.equal(a.filter(r => r.test === 'stone' && r.path.at(-1).delta[2] === 0.8).length, 4);
  }
});

test('the default push changes at format 1.26.40 and matches the strict overlap preset', t => {
  const root = scratch(t);
  generate(root);
  const example = readFileSync(new URL('../src/examples/PushLimits.mdx', import.meta.url), 'utf8');
  const key = 'minecraft:pushable_by_entity';
  const file = i => read(root, 'pushrange/behavior_packs/pushrange/entities', 'case_' + i + '.json');
  assert.deepEqual(JSON.parse(example.split('```json')[1].split('```')[0]), {
    [key]: file(7)['minecraft:entity'].components[key]
  });
  const rows = result('pushlab');
  const force = rows.filter(r => r.run === 'force');
  assert.equal(force.length, 136);
  assert.equal(new Set(force.map(r => r.v)).size, 15);
  for (const r of force) {
    const strict = r.v.startsWith('1.26.') && +r.v.split('.')[2] >= 40;
    if (r.test === 'overlap') assert.equal(r.path.at(-1).delta[0], strict ? 0.2842 : 0.3749);
    if (r.test === 'apart') assert.equal(r.path.at(-1).delta[0], strict ? 0 : 0.184);
  }
  const loose = [0.3749, 0.2656, 0.1756, 0.1758, 0.184, 0.0983, 0, 0, 0];
  const strict = [0.2842, 0.1703, 0, 0, 0, 0, 0, 0, 0];
  for (const reverse of [false, true]) for (let i = 0; i < 11; i++) {
    const a = rows.filter(r => r.run === 'range' && r.reverse === reverse && r.i === i);
    assert.deepEqual(a.map(r => r.test), [0.36, 0.599, 0.6, 0.601, 0.66, 0.799, 0.8, 0.801, 0.9]);
    const expected = [0, 2, 7].includes(i) ? loose : [1, 3, 6, 8].includes(i) ? strict : Array(9).fill(0);
    assert.deepEqual(a.map(r => r.path.at(-1).delta[0]), expected);
  }
});

test('city tiles cover inclusive targets once even when the edge rows are narrow', () => {
  const at = { x: -731, y: 80, z: -811 };
  for (const [x, z] of [[1, 1], [3, 5], [64, 65], [128, 64], [201, 301]]) {
    const city = { namespace: 'awcity', size: { x, y: 4, z } };
    for (let turn = 0; turn < 4; turn++) {
      const tiles = planCity(city, at, turn);
      assert.equal(tiles.length, Math.ceil(x / 64) * Math.ceil(z / 64));
      assert.equal(new Set(tiles.map(t => t.id)).size, tiles.length);
      const width = turn % 2 ? z : x;
      const height = turn % 2 ? x : z;
      const counts = new Uint8Array(width * height);
      for (const { from, to } of tiles) {
        assert.equal(from.y, at.y);
        assert.equal(to.y, at.y + 3);
        assert.ok(from.x >= at.x && to.x < at.x + width && from.z >= at.z && to.z < at.z + height);
        for (let i = from.x; i <= to.x; i++) for (let j = from.z; j <= to.z; j++) {
          counts[(j - at.z) * width + i - at.x]++;
        }
      }
      assert.ok(counts.every(n => n === 1));
    }
  }
  const size = { x: 65, y: 1, z: 1 };
  assert.throws(() => planCity({ namespace: 'a:b', size }, at), /namespace/);
  assert.throws(() => planCity({ namespace: 'city', size }, at, 4), /quarter/);
  assert.throws(() => planCity({ namespace: 'city', size: { ...size, z: 0 } }, at), /box/);
  assert.throws(() => planCity({ namespace: 'city', size }, { ...at, x: 0.5 }), /box/);
});

test('city capture limits, corner rotations and command failures agree across local and BDS', () => {
  const rows = result('city');
  const get = env => rows.filter(r => r.env === env && r.run === 'bounds').map(({ env, ...r }) => r);
  const local = get('local');
  assert.equal(local.length, 54);
  assert.deepEqual(local, get('bds'));
  assert.deepEqual(local[0].height, { min: -64, max: 320 });
  const attempts = local.filter(r => r.method);
  assert.equal(attempts.length, 48);
  for (const row of attempts) {
    const [x, y, z] = row.dims;
    const ok = x <= 64 && z <= 64 && y <= 384;
    assert.deepEqual(row.size, ok ? row.dims : undefined);
    if (row.method === 'command') assert.equal(row.count, Number(ok));
    else assert.equal(row.error, ok ? undefined : 'InvalidArgumentError');
  }
  assert.deepEqual(local.filter(r => r.rotation).map(r => r.offsets), [
    [[0, 0], [2, 0], [0, 4], [2, 4]], [[4, 0], [4, 2], [0, 0], [0, 2]],
    [[2, 4], [0, 4], [2, 0], [0, 0]], [[0, 2], [0, 0], [4, 2], [4, 0]]
  ]);
  assert.equal(local.at(-1).left, 0);
});

test('city pack round trips preserve every floor, marker, chest and void control', () => {
  const rows = result('city');
  const vec = p => [p.x, p.y, p.z];
  const city = { namespace: 'awcity', size: { x: 201, y: 4, z: 301 } };
  const files = rows.filter(r => r.run === 'compare');
  assert.equal(files.length, 20);
  assert.equal(files.reduce((sum, f) => sum + f.bytes, 0), 985435);
  for (const file of files) {
    assert.equal(file.format, 2);
    assert.equal(file.compression, 0);
    assert.match(file.sha256, /^[0-9a-f]{64}$/);
  }
  for (const env of ['local', 'bds']) {
    const get = run => rows.filter(r => r.env === env && r.run === run);
    for (const run of ['save', 'place']) {
      const save = run === 'save';
      const group = get(run);
      const done = group.at(-1);
      assert.equal(done.cityDone, run);
      assert.equal(done.world, save ? 20 : 0);
      assert.equal(done.pack, save ? 0 : 20);
      for (const turn of save ? [-1] : [0, 1, 2, 3]) {
        const entries = group.filter(r => r.turn === turn);
        const total = entries.pop();
        assert.deepEqual([total.count, total.total, total.bad, total.before, total.after], [20, 60501, 0, 0, 0]);
        assert.equal(entries.length, 20);
        const [x, y, z] = entries.reduce((min, r) => min.map((n, i) => Math.min(n, r.from[i])), [Infinity, Infinity, Infinity]);
        const rotation = save ? 0 : turn;
        const plan = planCity(city, { x, y, z }, rotation);
        for (const [i, r] of entries.entries()) {
          const t = plan[i];
          assert.equal(r.id, t.id);
          assert.deepEqual(r.from, vec(t.from));
          assert.deepEqual(r.to, vec(t.to));
          assert.deepEqual(r.floor, [t.size.x * t.size.z, 0]);
          assert.ok(r.chunks > 0 && r.chunks <= 25);
          assert.deepEqual(r.corners, [true, true, true, true]);
          assert.deepEqual(r.chest, [['north', 'east', 'south', 'west'][rotation], i + 1, t.id]);
          assert.deepEqual(r.controls, [save ? 'minecraft:structure_void' : 'minecraft:lapis_block', 'minecraft:air']);
          if (save) {
            assert.deepEqual(r.size, vec(t.size));
            assert.deepEqual(r.saved, [null, 'minecraft:air']);
            assert.deepEqual(files.find(f => f.file === t.id.split(':')[1] + '.mcstructure').size, r.size);
          }
        }
      }
    }
  }
  for (const run of ['sameTick', 'heartbeat']) {
    assert.equal(rows.filter(r => r.run === run && r.id).length, 6);
  }
  const stalled = rows.filter(r => r.run === 'heartbeat' && r.t >= 80);
  assert.equal(stalled.length, 11);
  assert.ok(stalled.every(r => r.active === 25 && r.total === 23360));
  assert.deepEqual(rows.filter(r => r.failure).map(r => r.failure), [
    'Error: Missing tile awcity:p3_4', 'Error: Wrong size awcity:p3_4'
  ]);
  assert.ok(!rows.some(r => ['missing', 'wrong'].includes(r.run) && r.id));
});

test('statepool ships its tested feature definition and sixteen independent rules', t => {
  const root = scratch(t);
  generate(root);
  const folder = join(root, 'statepool/behavior_packs/statepool');
  const example = readFileSync(new URL('../src/examples/StatePool.mdx', import.meta.url), 'utf8');
  const config = JSON.parse(readFileSync(join(folder, 'scripts/main.js'), 'utf8').match(/const cfg = (.*);/)[1]);
  assert.deepEqual(JSON.parse(example.slice(example.indexOf('{'), example.lastIndexOf('}') + 1)),
    read(folder, 'features/pool_equal.json'));
  assert.equal(config.ids.length, 16);
  const positions = new Set();
  for (const id of config.ids) {
    const fname = 'pool_' + id;
    const feature = read(folder, 'features', fname + '.json');
    assert.equal(feature.format_version, id === 'current' ? '1.26.70' : '1.21.40');
    const single = feature['minecraft:single_block_feature'];
    const rule = read(folder, 'feature_rules', fname + '_rule.json')['minecraft:feature_rules'];
    assert.equal(rule.description.places_feature, single.description.identifier);
    assert.equal(rule.description.identifier, 'aw:' + fname + '_rule');
    const { x, y, z } = rule.distribution;
    assert.ok(x >= 0 && x < 16 && z >= 0 && z < 16 && y === 286);
    positions.add([x, y, z].join());
    if (['fixed', 'plain'].includes(id)) continue;
    assert.deepEqual(single.places_block.map(r => r.block.states['aw:extra_count']), [0, 1, 2, 3]);
    if (id === 'equal') assert.ok(single.places_block.every(x => x.weight === 1));
    if (id === 'heavy') assert.deepEqual(single.places_block.map(x => x.weight), [1, 1, 1, 9]);
  }
  assert.equal(positions.size, 16);
});

test('statepool separates orientation from variant selection and preserves fractional failures', () => {
  const rows = result('statepool');
  const natural = env => rows.filter(r => r.method === 'natural' && r.env === env).map(({ env, ...r }) => r);
  assert.deepEqual(natural('local'), natural('bds'));
  const add = (a, b) => a + b;
  const zero = ['quarter', 'zero'];
  for (const env of ['local', 'bds']) {
    const records = rows.filter(r => r.env === env);
    assert.deepEqual(records.find(r => r.poolDone), { env, poolDone: true, after: 0 });
    for (const [method, runs, cells] of [['natural', 4, 64], ['forced', 8, 256]]) {
      const group = records.filter(r => r.method === method);
      assert.equal(group.length, runs * 16);
      assert.equal(new Set(group.map(r => r.id + ':' + r.run)).size, group.length);
      for (const r of group) {
        const success = zero.includes(r.id) ? 0 : cells;
        assert.equal(r.other, 0);
        assert.equal(r.air, cells - success);
        assert.equal(r.values.reduce(add), success);
        if (method === 'forced') assert.deepEqual([r.placed, r.errors], [success, 0]);
        const fixed = { plain: 0, fixed: 2, one: 3, half: 2 }[r.id];
        if (fixed !== undefined) assert.equal(r.values[fixed], cells);
        if (r.id === 'fraction') assert.equal(r.values[3], 0);
        if (r.id === 'reverse') assert.deepEqual(r.values.slice(2), [0, 0]);
        if (r.id === 'facing' || r.id === 'straight') {
          assert.deepEqual(r.faces.map(a => a.reduce(add)), r.values);
          if (r.id === 'straight') assert.deepEqual(r.faces.map(a => a[2]), r.values);
          else assert.ok([0, 1, 2, 3].every(i => r.faces.some(a => a[i] > 0)));
        }
      }
      const totals = id => [0, 1, 2, 3].map(i => group.filter(r => r.id === id).reduce((s, r) => s + r.values[i], 0));
      for (const id of ['equal', 'norot', 'current', 'heavy', 'scaled', 'double', 'facing', 'straight']) {
        assert.ok(totals(id).every(n => n > 0));
      }
      assert.ok(totals('heavy')[3] > runs * cells * 0.65);
      if (method === 'natural') {
        assert.deepEqual(totals('equal'), [60, 65, 65, 66]);
        assert.deepEqual(totals('heavy'), [19, 26, 24, 187]);
        assert.deepEqual(totals('scaled'), [45, 27, 60, 124]);
      }
    }
  }
  const images = rows.filter(r => r.method === 'screen');
  assert.equal(images.length, 8);
  for (const r of images) {
    const folder = r.file === 'statepool-weight.png' ? 'static/img/design/addon-runtime/' : 'trials/addon-runtime/results/';
    const file = readFileSync(new URL('../' + folder + r.file, import.meta.url));
    assert.deepEqual([file.readUInt32BE(16), file.readUInt32BE(20)], [864, 465]);
    assert.deepEqual(r.values, rows.find(x => x.method === 'forced' && x.env === r.env && x.run === r.run && x.id === r.id).values);
  }
});

test('surface outcrops install as data alone and the upper axis starts one block up', t => {
  const root = scratch(t);
  generate(root);
  const plain = join(root, 'rockplain/behavior_packs/rockplain');
  const manifest = read(plain, 'manifest.json');
  assert.deepEqual(manifest.modules.map(m => m.type), ['data']);
  assert.equal(manifest.dependencies, undefined);
  assert.deepEqual(read(root, 'rockplain/world_behavior_packs.json'), [
    { pack_id: manifest.header.uuid, version: manifest.header.version }
  ]);
  const files = outcropFiles();
  assert.equal(Object.keys(files).length, 6);
  assert.throws(() => outcropFiles('invalid'), /Unknown layout/);
  for (const [file, expected] of Object.entries(files)) {
    assert.deepEqual(read(plain, file), expected);
    assert.deepEqual(read(root, 'rockoffset/behavior_packs/rockoffset', file), expected);
  }
  const get = (mode, file, type) => read(root, mode, 'behavior_packs', mode, file)['minecraft:' + type];
  const rule = get('rockplain', 'feature_rules/outcrop_rule.json', 'feature_rules');
  assert.equal(rule.conditions.placement_pass, 'final_pass');
  assert.equal(rule.distribution.iterations, 256);
  assert.equal(rule.distribution.coordinate_eval_order, 'xzy');
  for (const axis of ['x', 'z']) {
    assert.deepEqual(rule.distribution[axis], { distribution: 'fixed_grid', extent: [0, 15] });
  }
  assert.equal(rule.distribution.y, 'q.heightmap(v.worldx, v.worldz)');
  const guard = get('rockplain', 'features/supported.json', 'aggregate_feature');
  assert.deepEqual(guard.features, ['aw:outcrop_stone', 'aw:upper']);
  assert.equal(guard.early_out, 'first_failure');
  assert.ok(get('rockplain', 'features/outcrop_stone.json', 'single_block_feature').may_attach_to.bottom.includes('minecraft:sand'));
  assert.equal(get('rockplain', 'features/cap.json', 'single_block_feature').may_attach_to, undefined);
  const axis = mode => get(mode, 'features/upper.json', 'scatter_feature').distribution.y;
  assert.deepEqual(axis('rockstack'), { distribution: 'fixed_grid', extent: [1, 2] });
  assert.deepEqual(axis('rockplain'), { distribution: 'fixed_grid', extent: [0, 2], grid_offset: 1 });
  const mdx = readFileSync(new URL('../src/examples/Outcrop.mdx', import.meta.url), 'utf8');
  const example = JSON.parse(mdx.split('title="BP/features/upper.json"')[1].split('`'.repeat(3))[0]);
  assert.deepEqual(example, files['features/upper.json']);
});

test('outcrop survey rejects incomplete runs and reproduces the fixed grid controls', () => {
  const rows = result('rockpatch');
  const runs = rows.filter(r => r.regions);
  assert.equal(runs.length, 19);
  const find = (mode, env = 'bds', seed = 122871) => runs.find(r => r.mode === mode && r.env === env && r.seed === seed);
  const data = run => rows.filter(r => r.run === (run.sameRows ?? [run.env, run.seed, run.mode].join('/')));
  for (const mode of outcropModes) {
    const b = find(mode), local = find(mode, 'local');
    assert.deepEqual(b.counts, local.counts);
    assert.deepEqual(data(b), data(local));
    assert.deepEqual(b.regions, local.regions);
  }
  for (const r of runs) {
    assert.equal(r.before, 0);
    assert.equal(r.after, 0);
    if (r.mode === 'rockgrid') {
      assert.deepEqual(r.uniformMasks, ['7', '3', '6', '3']);
      assert.equal(r.columns, 16384);
      continue;
    }
    const group = data(r);
    assert.equal(group.length, 256);
    group.forEach(({ i, dz }, n) => assert.equal(i * 64 + dz, n));
    if (r.mode === 'rockmap') continue;
    assert.equal(r.counts.reduce((a, b) => a + b), 16384);
    assert.equal(Object.values(r.support).reduce((a, b) => a + b, 0), 16384 - r.counts[0]);
    if (r.mode === 'rockbase') {
      assert.equal(r.counts[0], 16384);
      continue;
    }
    const h = group.map(row => row.height).join(''), m = group.map(row => row.moss).join('');
    assert.equal(h.length, 16384);
    assert.deepEqual([0, 1, 2, 3].map(n => h.split(n).length - 1), r.counts);
    assert.equal([...m].reduce((sum, c) => sum + Number(c), 0), r.moss);
    assert.equal(r.support['minecraft:water'] ?? 0, r.mode === 'rockraw' ? 236 : 0);
    assert.equal(r.support['minecraft:air'] ?? 0, 0);
  }
  const map = find('rockmap'), masks = data(map);
  assert.deepEqual(masks, data(find('rockmap', 'bds', -122871)));
  const log = [{ mode: map.mode, regions: map.regions, before: 0 },
    ...masks.map(({ i, dz, masks }) => ({ i, dz, masks })), ...map.extra, { rockDone: map.mode, after: 0 }];
  const text = () => log.map(r => 'prefix [rockpatch] ' + JSON.stringify(r)).join('\n');
  assert.deepEqual(readOutcrop(text(), 'bds', 122871)[0], map);
  log.pop();
  assert.throws(() => readOutcrop(text(), 'bds', 122871), /Incomplete/);
  let candidates = 0, differences = 0;
  for (const [n, { masks: [world, wrapped, shifted, full], dz }] of masks.entries()) {
    assert.equal(full, '1'.repeat(64));
    assert.equal(shifted.slice(0, 48), world.slice(16));
    assert.equal(wrapped.slice(0, 48), wrapped.slice(16));
    if (dz < 48) assert.equal(wrapped, masks[n + 16].masks[1]);
    candidates += world.replaceAll('0', '').length;
    differences += [...world.slice(16)].filter((c, i) => c !== world[i]).length;
  }
  assert.deepEqual([candidates, differences], [2422, 3166]);
  const baseY = seed => data(find('rockbase', 'bds', seed)).flatMap(r => r.y);
  const negative = baseY(-122871);
  assert.equal(baseY(122871).filter((v, i) => v !== negative[i]).length, 16112);
  assert.deepEqual(find('rockraw').counts, [14450, 1272, 504, 158]);
  assert.deepEqual(find('rockland').counts, [14934, 1450, 0, 0]);
  assert.deepEqual(find('rockstack').counts, [14934, 955, 495, 0]);
  assert.deepEqual(find('rockoffset').counts, [14934, 955, 360, 135]);
  assert.deepEqual(find('rockoffset', 'bds', -122871).counts, [15626, 513, 181, 64]);
  assert.deepEqual(data(find('rockoffset')), data(find('rocksteps')));
  const probes = rows.filter(r => r.method === 'testforblock');
  assert.equal(probes.length, 8);
  for (const probe of probes) {
    const placed = probe.mode === 'rockplain' ? 'cobblestone' : 'air';
    assert.deepEqual(probe.observed, probe.from === 62
      ? ['water', 'air', 'air', 'air'] : ['sand', placed, placed, placed, 'air']);
  }
});

test('stone supports distinguish legacy states, exclusions and the natural gravel exception', () => {
  const rows = result('rockbench');
  const direct = env => rows.filter(r => r.method === 'direct' && r.env === env).map(({ env, ...r }) => r);
  const bds = direct('bds');
  assert.equal(bds.length, 378);
  assert.deepEqual(bds, direct('local'));
  const rocks = ['stone', 'granite', 'andesite', 'diorite', 'polished_andesite', 'polished_diorite', 'polished_granite'];
  for (const r of bds) {
    const [, id, format] = r.id.split('_');
    assert.ok(['a', 'b'].includes(format));
    const accepted = {
      stone: rocks, empty: rocks, legacy: ['stone'], deny: ['stone'], diorite: ['diorite'], rock: ['cobblestone'],
      ground: [...rocks, 'grass_block', 'sand', 'gravel', 'deepslate', 'cobblestone', 'mossy_cobblestone']
    };
    assert.equal(r.seen, accepted[id].includes(r.floor) ? 16 : 0);
    assert.equal(r.placed, r.seen);
  }
  const generated = rows.filter(r => r.method === 'terrain');
  assert.equal(generated.length, 44);
  for (const format of ['1.21.40', '1.26.70']) {
    for (const filter of ['legacy', 'deny']) {
      const found = generated.filter(r => r.format === format && r.filter === filter && r.above === 'cobblestone');
      assert.deepEqual(found.map(r => r.support), ['stone', 'gravel']);
    }
  }
});

test('title coordinates match the shipped control, anchor directions, scaling and clear behavior', t => {
  const root = scratch(t);
  generate(root);
  const ui = (pack, file) => read(root, pack, 'resource_packs', pack, 'ui', file + '.json');
  for (const pack of ['pinlab', 'xyhud']) {
    assert.deepEqual(read(root, pack, 'world_behavior_packs.json'), []);
    const path = read(root, pack, 'resource_packs', pack, 'manifest.json');
    assert.deepEqual(path.modules.map(m => m.type), ['resources']);
    assert.deepEqual(read(root, pack, 'world_resource_packs.json'), [{ pack_id: path.header.uuid, version: path.header.version }]);
    assert.deepEqual(ui(pack, '_ui_defs').ui_defs, ['ui/aw_pin.json']);
  }
  const map = ui('xyhud', 'aw_pin').map;
  const sample = readFileSync(new URL('../src/examples/TitlePin.mdx', import.meta.url), 'utf8');
  assert.deepEqual(map.size, [128, 64]);
  assert.deepEqual(map.controls.at(-1).xy_mark_factory, JSON.parse(sample.split('```json')[1].split('```')[0]));
  assert.equal(xyTitle(-4.9, 99), 'XY:000056');
  assert.equal(xyTitle(222, -3), 'XY:120000');
  assert.equal(xyTitle(8.2, 4.5), 'XY:008005');
  for (const n of [NaN, undefined, Infinity, '3']) assert.throws(() => xyTitle(1, n), /finite/);
  const rows = result('pinlab');
  assert.equal(rows.length, 151);
  assert.equal(new Set(rows.map(r => r.png).filter(Boolean)).size, 10);
  const main = rows.filter(r => !r.phase);
  for (const [scale, profile] of [[0, 0], [-1, 0], [-2, 0], [0, 1]]) {
    const batch = main.filter(r => r.scale === scale && r.profile === profile);
    const board = batch.filter(r => r.pack === 'pinlab');
    const hud = batch.filter(r => r.pack === 'xyhud');
    assert.equal(board.length, 20);
    assert.equal(hud.length, 16);
    assert.equal(hud.filter(r => r.position.factory).length, 13);
    for (const [i, r] of board.entries()) {
      assert.equal(r.index, i);
      if (i === 16 || i >= 18) {
        assert.deepEqual(r.position, { live: i === 16 ? [16, 24] : [0, 0] });
        continue;
      }
      const x = i === 14 ? 0 : Number(r.command.slice(3, 6));
      const y = i === 14 ? 0 : Number(r.command.slice(6));
      assert.deepEqual(r.position, {
        live: [x, y], factory: [x, y], mirror: [56 - x, y], fixed: [16, 40],
        scalar: [0, 0], text: [0, 0], center: [28, 28], off: [0, 0]
      });
    }
    for (const [i, r] of hud.entries()) {
      assert.equal(r.index, i);
      if (r.command.startsWith('XY:')) assert.equal(r.command, xyTitle(...r.position.factory));
      else assert.deepEqual([r.tile, r.position], [{}, {}]);
    }
  }
  const extra = rows.filter(r => r.phase === 'lifetime');
  assert.deepEqual(extra.map(r => r.position.factory ?? null), [[120, 56], [120, 56], null, [27, 42], [27, 42], null, null]);
  assert.ok(extra[1].sinceCommandReturnMs >= 7500);
  for (const r of rows) {
    const scale = 4 + r.scale;
    assert.deepEqual(Object.keys(r.position), Object.keys(r.image));
    for (const [key, [x, y, w, h]] of Object.entries(r.image)) {
      const [left, top, width, height] = r.tile[key];
      const [dx, dy] = r.position[key];
      const rect = [(r.pack === 'xyhud' ? 128 : 64) * scale, 64 * scale, 8 * scale, 8 * scale, dx * scale, dy * scale];
      assert.ok([width, height, w, h, x - left, y - top].every((v, i) => Math.abs(v - rect[i]) <= 1));
    }
  }
});

test('parent opacity separates border color, child input and visibility on a small chest', t => {
  const root = scratch(t);
  generate(root);
  assert.deepEqual(read(root, 'alphatest', 'world_behavior_packs.json'), []);
  const screen = read(root, 'alphatest', 'resource_packs/alphatest/ui/chest_screen.json');
  const controls = screen.small_chest_panel.modifications[0].value[0].ap_board.controls;
  const get = key => controls.find(c => key in c)[key];
  const sample = readFileSync(new URL('../src/examples/ImageAlpha.mdx', import.meta.url), 'utf8');
  const example = JSON.parse(sample.split('```json')[1].split('```')[0]);
  const { bindings } = get('ap_outer_bound');
  assert.deepEqual(example.bindings, bindings);
  assert.equal(get('ap_outer_pass').propagate_alpha, true);
  assert.equal(get('ap_outer_zero').alpha, 0);
  assert.equal(get('ap_outer_zero').propagate_alpha, undefined);
  for (const [id, target] of [['visible', '#visible'], ['camel', '#propagateAlpha'], ['snake', '#propagate_alpha']]) {
    assert.equal(get('ap_outer_' + id).bindings[0].target_property_name, target);
  }
  const rows = result('alphatest');
  assert.equal(rows.length, 153);
  assert.equal(new Set(rows.map(r => r.png).filter(Boolean)).size, 10);
  const hits = new Map(), misses = [];
  const ids = ['base', 'zero', 'pass', 'visible', 'bound', 'sibling', 'camel', 'snake'];
  for (const scale of [0, -1, -2]) {
    for (let round = 0; round <= 6; round++) {
      const batch = rows.filter(r => r.scale === scale && r.round === round);
      assert.equal(batch.length, round === 0 ? 18 : round < 4 ? 7 : 4);
      assert.deepEqual(batch[0].checked, []);
      let master = false;
      for (const [i, row] of batch.entries()) {
        assert.equal(row.index, i);
        const key = row.click;
        if (key === 'master') master = !master;
        assert.equal(row.master, master);
        assert.deepEqual(row.keys, ids.filter(k => master || k !== 'visible'));
        assert.deepEqual(row.outer, ids.filter(k => master || !['visible', 'sibling'].includes(k)));
        for (const id of ids) {
          const border = id === 'base' || (master && ['visible', 'sibling', 'bound'].includes(id));
          const hidden = id === 'pass' || (id === 'visible' && !master) || (id === 'camel' && master);
          const on = row.checked.includes(id);
          assert.equal(row.colors[id], (border ? 'B' : '-') + (hidden ? '-' : on ? 'Y' : 'M') + (on ? 'Y' : '-'));
        }
        if (!i) continue;
        const prev = batch[i - 1];
        const changed = ids.filter(k => row.checked.includes(k) !== prev.checked.includes(k));
        if (key === 'master') {
          assert.deepEqual(changed, []);
          continue;
        }
        if (changed.length) assert.deepEqual(changed, [key]);
        const name = key + (master ? 'On' : '');
        const pair = hits.get(name) ?? [0, 0];
        hits.set(name, [pair[0] + changed.length, pair[1] + 1]);
        if (Boolean(changed.length) !== prev.keys.includes(key)) misses.push([scale, round, i, key]);
      }
      if (round === 0) {
        for (const n of [13, 14, 15]) assert.ok(batch[n].checked.includes('visible'));
      }
    }
  }
  assert.deepEqual(misses, [[-1, 0, 3, 'zero'], [-2, 0, 3, 'zero']]);
  assert.deepEqual(hits.get('pass').map((n, i) => n + hits.get('passOn')[i]), [24, 24]);
  assert.deepEqual(hits.get('visible'), [0, 24]);
  assert.deepEqual(hits.get('visibleOn'), [6, 6]);
  assert.deepEqual(hits.get('zero'), [31, 33]);
  for (const id of ['bound', 'sibling']) assert.deepEqual(hits.get(id), [9, 9]);
});

test('the small chest parallax grid centers its layers and handles clicks on the frame and tiles', t => {
  const root = scratch(t);
  generate(root);
  const dir = join(root, 'skystrip', 'resource_packs', 'skystrip');
  const pack = read(dir, 'manifest.json');
  assert.deepEqual(pack.modules.map(m => m.type), ['resources']);
  assert.deepEqual(pack.header.min_engine_version, [1, 26, 70]);
  assert.equal(pack.dependencies, undefined);
  const screen = read(dir, 'ui', 'chest_screen.json');
  const values = Object.assign({}, ...screen.small_chest_panel.modifications[0].value);
  const { pp_window: frame, pp_border: border, pp_shield: shield } = values;
  assert.equal(frame.clips_children, true);
  assert.deepEqual(frame.size, [112, 144]);
  assert.equal(border.layer, 2);
  assert.deepEqual(shield.offset, frame.offset);
  assert.deepEqual(shield.size, border.size);
  assert.equal(shield.type, 'input_panel');
  assert.equal(shield.focus_enabled, false);
  assert.deepEqual(shield.button_mappings, ['button.menu_select', 'button.menu_secondary_select'].map(id => ({
    from_button_id: id, to_button_id: id, mapping_type: 'pressed', consume_event: true
  })));
  const example = readFileSync(new URL('../src/examples/CursorDepth.mdx', import.meta.url), 'utf8');
  assert.deepEqual(JSON.parse(example.split('```json')[1].split('```')[0]), frame.controls[1]);
  for (const name of ['sky', 'far', 'near']) {
    const png = readFileSync(join(dir, 'textures', 'aw', 'valley_' + name + '.png'));
    assert.equal(png.toString('ascii', 1, 4), 'PNG');
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [144, 176]);
  }
  assert.equal(frame.controls.length, 64);
  const check = (view, x, y) => {
    assert.deepEqual(view.size, frame.size);
    assert.deepEqual(view.offset, [x * 16, y * 16]);
    for (const [i, [key, offset]] of [['sky', [0, 0]], ['far', [x, y]], ['near', [4 * x, 3 * y]]].entries()) {
      const child = view.controls[i]['pp_' + key];
      assert.equal(child.texture, 'textures/aw/valley_' + key);
      assert.deepEqual(child.size, [144, 176]);
      assert.equal(child.layer, i + 1);
      assert.deepEqual(child.offset, offset);
    }
  };
  check(frame.controls[0].pp_default, 0, 0);
  for (let r = 0; r < 9; r++) for (let c = 0; c < 7; c++) {
    const id = c + '_' + r;
    const tile = frame.controls[1 + r * 7 + c]['pp_key_' + id];
    assert.deepEqual(tile.size, [16, 16]);
    assert.deepEqual(tile.offset, [(c - 3) * 16, (r - 4) * 16]);
    assert.equal(tile.hover_control, 'pp_view_' + id);
    assert.equal(tile.pressed_control, tile.hover_control);
    assert.equal(tile.focus_enabled, false);
    assert.deepEqual(tile.button_mappings, shield.button_mappings);
    check(tile.controls[1][tile.hover_control], 3 - c, 4 - r);
  }
});

test('cursor samples retain the missed center, layer order, item controls and gamepad focus', () => {
  const rows = result('skystrip');
  const misses = [];
  const images = new Set();
  for (const row of rows) {
    if (row.png) {
      assert.equal(images.has(row.png), false);
      images.add(row.png);
      const rel = row.png === 'skystrip-lowpanel.png' ? 'static/img/design/addon-runtime/' : 'trials/addon-runtime/results/';
      const file = readFileSync(new URL('../' + rel + row.png, import.meta.url));
      assert.deepEqual([file.readUInt32BE(16), file.readUInt32BE(20)], [1024, 551]);
    }
    if (row.phase === 'check') continue;
    const [x, y] = row.window;
    if (row.follower) {
      assert.equal(row.follower[0] + 12, row.point[0]);
      assert.ok(Math.abs(row.follower[1] + 12 - row.point[1]) <= 2);
    }
    if (row.pack === 'skyprops') {
      for (const key of ['global', 'panel', 'mouse', 'cursor']) assert.deepEqual(row[key].slice(0, 2), [x, y]);
      assert.deepEqual(row.control.slice(0, 2), [x + 80, y + 48]);
      continue;
    }
    if (row.pack === 'skytrace') {
      assert.deepEqual(row.image, [1408, 433, 24, 24]);
      assert.deepEqual(row.copy, [1408, 577, 24, 24]);
    }
    const scale = 4 + row.scale;
    const [c, r] = row.cell ?? [3, 4];
    if (['center', 'repeat', 'sweep-click'].includes(row.phase) && row.index !== undefined) {
      const [col, line] = [row.index % 7, Math.floor(row.index / 7)];
      const target = [line % 2 ? 6 - col : col, line];
      assert.deepEqual(row.point, target.map((v, i) => row.window[i] + scale * (16 * v + 8)));
      if (String(row.cell) !== String(target)) misses.push([row.variant, row.scale, row.index, row.cell]);
    }
    if (['gamepad', 'exit'].includes(row.phase)) assert.equal(row.cell, null);
    for (const [key, dx, dy] of [['sky', 0, 0], ['far', 3 - c, 4 - r], ['near', 4 * (3 - c), 3 * (4 - r)]]) {
      assert.deepEqual(row[key].slice(0, 2), [x + scale * (dx - 16), y + scale * (dy - 16)]);
      assert.equal(row[key][2], scale * 144);
      assert.ok(Math.abs(row[key][3] - scale * 176) <= 2);
    }
  }
  assert.equal(images.size, 54);
  assert.deepEqual(misses, [['low', -2, 57, [0, 8]]]);
  for (const variant of ['low', 'guard', 'high']) for (const scale of [0, -1, -2]) {
    const trial = rows.filter(r => r.variant === variant && r.scale === scale);
    assert.equal(trial.filter(r => r.phase === 'center').length, 63);
    assert.equal(trial.filter(r => r.phase === 'edge').length, 34);
    if (variant === 'guard') assert.deepEqual(trial.find(r => r.phase === 'edge' && r.index === 81).cell, scale ? [3, 0] : [3, 1]);
  }
  assert.equal(rows.filter(r => r.phase === 'repeat').length, 126);
  const held = rows.filter(r => r.phase === 'items' && r.cell);
  assert.deepEqual(held.map(r => [r.variant, r.drawLayer, r.selected[4]]), [['high', 54, 43], ['low', 16, 43]]);
  const trials = rows.filter(r => r.phase === 'stack-click' && r.step === 'click' && r.variant === 'guard');
  assert.equal(trials.length, 8);
  assert.equal(trials.filter(r => !r.cell).length, 4);
  const clicks = rows.filter(r => r.phase === 'sweep-click' && r.index !== undefined);
  assert.equal(clicks.length, 126);
  for (let i = 0; i < 63; i++) assert.deepEqual(clicks.filter(r => r.index === i).map(r => r.action), ['left', 'right']);
  assert.deepEqual(rows.filter(r => r.phase === 'check').map(r => r.title), ['FLOOR_ITEM', 'APPLE_3', 'ALL_3_SAFE']);
  assert.equal(rows.filter(r => r.phase === 'gamepad' && r.variant === 'guard').length, 15);
});

test('gift inventories keep BP capacity separate from Classic and Pocket display limits', t => {
  const root = scratch(t);
  generate(root);
  const bp = (pack, ...parts) => read(root, pack, 'behavior_packs', 'present', ...parts);
  const rp = (pack, ...parts) => read(root, pack, 'resource_packs', 'present', ...parts);
  const screen = pack => rp(pack, 'ui', 'chest_screen.json');
  const example = readFileSync(new URL('../src/examples/PresentGrid.mdx', import.meta.url), 'utf8');
  assert.deepEqual(JSON.parse(example.split('```')[1].slice(4)), screen('giftfit'));
  for (const pack of ['giftbare', 'giftkit', 'giftdual']) {
    const manifest = bp(pack, 'manifest.json');
    const resources = rp(pack, 'manifest.json').header;
    assert.deepEqual(manifest.modules.map(m => m.type), ['data']);
    assert.deepEqual(manifest.dependencies, [{ uuid: resources.uuid, version: resources.version }]);
    for (const size of [1, 3, 27]) {
      const entity = bp(pack, 'entities', 'present_' + size + '.json')['minecraft:entity'];
      assert.equal(entity.components['minecraft:inventory'].inventory_size, size);
      assert.equal(Object.hasOwn(entity.components, 'minecraft:nameable'), pack !== 'giftbare');
    }
  }
  assert.deepEqual(screen('giftbare'), screen('giftkit'));
  const ui = screen('giftdual');
  assert.equal(ui.small_chest_screen.$gift_size, '$container_size');
  assert.equal(ui.small_chest_screen.$gift_title, '$container_title');
  const grid = ui.small_chest_grid;
  assert.equal(grid.$slots, 27);
  assert.equal(grid.maximum_grid_items, '$slots');
  assert.deepEqual(grid.variables.map(v => v.$cells), [[1, 1], [3, 1]]);
  const pocket = rp('giftdual', 'ui', 'pocket_containers.json').small_chest_panel;
  assert.deepEqual(pocket.variables.map(v => v.$container_size), [1, 3]);
  for (const [i, name] of ['Small Present', 'Big Present'].entries()) {
    const n = [1, 3][i];
    assert.equal(grid.variables[i].requires, "(($container_size = " + n + ") and ($gift_name = '" + name + "'))");
    assert.equal(pocket.variables[i].requires, "(($gift_size = " + n + ") and ($gift_title = '" + name + "'))");
  }
});

test('gift screens retain the hidden transfer, name controls and both profile round trips', () => {
  const rows = result('present');
  const by = Object.fromEntries(rows.map(r => [r.key, r]));
  assert.equal(Object.keys(by).length, 94);
  assert.equal(rows.flatMap(r => r.actions).length, 185);
  assert.equal(rows.flatMap(r => r.states).length, 108);
  assert.equal(rows.flatMap(r => r.requests ?? []).length, 41);
  const images = rows.flatMap(r => [r.checkPng, ...r.actions.map(a => a.png)]).filter(Boolean);
  assert.equal(images.length, 78);
  assert.equal(new Set(images).size, images.length);
  for (const png of images) {
    const folder = ['present-fit3.png', 'present-touch3.png'].includes(png) ?
      'static/img/design/addon-runtime/' : 'trials/addon-runtime/results/';
    const file = readFileSync(new URL('../' + folder + png, import.meta.url));
    assert.deepEqual([file.readUInt32BE(16), file.readUInt32BE(20)], [1024, 551]);
  }
  for (const row of rows) {
    assert.equal(row.screen, 'small_chest_screen');
    assert.ok(row.states.every(s => s.drops === 0));
    if (row.states.length) assert.equal(row.states.at(-1).event, 'read ' + row.key);
    if (row.profile === 'pocket') {
      if (row.key.startsWith('pocket')) assert.equal(row.slots, null);
      else assert.equal(row.inventoryShown, 36);
    }
  }
  for (const n of [1, 3, 5, 9, 10, 18, 22, 26, 27, 28, 54]) {
    const row = by['vars' + n];
    assert.equal(by['base' + n].slots.length, 27);
    assert.equal(row.content.size, n);
    assert.equal(row.slots.length, 27);
    assert.deepEqual(row.probes, ['size_' + n, 'rows_' + Math.ceil(n / 9)]);
  }
  assert.deepEqual([by.bare1.nameSelector, by.kit1.nameSelector], [false, true]);
  assert.deepEqual([by.alias27.slots.length, by.alias27.content.size], [1, 27]);
  assert.deepEqual(by.alias27.requests[0].to, [7, 1]);
  assert.deepEqual(by.aliasreopen.content.items[1], [1, 2]);
  assert.deepEqual(by.aliasreopen.states.at(-1).items[1], [1, 'diamond', 2]);
  assert.deepEqual(by.fit3.requests.map(r => r.to), [[7, 1], [29, 9]]);
  for (const key of ['matchwide', 'matchswap', 'matchsuffix', 'dualchest', 'touchchest',
    'touchsuffix', 'touchswap', 'prescan1', 'prescan3', 'prescan27']) assert.equal(by[key].slots.length, 27);
  for (const prefix of ['dual', 'dualmed', 'dualmin', 'touch', 'touchmed', 'touchmin']) {
    for (const n of [1, 3, 27]) {
      const row = by[prefix === 'dual' && n === 27 ? 'dualwide' : prefix + n];
      assert.equal(row.slots.length, n);
      assert.equal(row.content.size, n);
    }
  }
  const filled = [[0, 3], [1, 4], [2, 5]];
  assert.deepEqual(by.dual3reopen.content.items, filled);
  assert.deepEqual(by.touchback.content.items, [[0, 3], [2, 5]]);
  assert.deepEqual(by.touchfinal.content.items, filled);
});

test('folded chest keeps slot addressing on the container side of both layouts', t => {
  const root = scratch(t);
  generate(root);
  const ui = (id, file = 'chest_screen') =>
    read(root, 'gift' + id, 'resource_packs', 'present', 'ui', file + '.json');
  const classic = ui('store'), pocket = ui('store', 'pocket_containers');
  assert.deepEqual(classic, ui('both'));
  assert.deepEqual(pocket, ui('both', 'pocket_containers'));
  const changes = screen => screen.small_chest_panel_top_half.modifications[0];
  const sw = screen => changes(screen).value[0].fold_switch;
  assert.equal(changes(ui('fold')).operation, 'insert_back');
  assert.equal(changes(classic).operation, 'insert_front');
  assert.equal(sw(classic).toggle_default_state, false);
  assert.equal(sw(ui('expand')).toggle_default_state, true);
  const cell = 'fold_cell@chest.chest_grid_item';
  const code = readFileSync(new URL('../src/examples/FoldSlots.mdx', import.meta.url), 'utf8');
  assert.deepEqual(JSON.parse(code.split('```')[1].slice(4))[cell], classic[cell]);
  assert.deepEqual(pocket['fold_cell@common.pocket_ui_container_item'], classic[cell]);
  assert.deepEqual(ui('missing')[cell].bindings, classic[cell].bindings.slice(1));
  assert.equal(classic[cell].bindings[0].binding_collection_name, 'container_items');
  assert.equal(classic[cell].bindings[1].source_control_name, 'fold_switch');
  assert.equal(classic[cell].bindings[2].target_property_name, '#visible');
  assert.equal(classic.small_chest_grid.variables[0].requires,
    "(($container_size = 27) and ($fold_title = 'Store Room'))");
  assert.equal(pocket.inventory_grid.variables[0].requires,
    "($fold_active and ($pane_collection = 'container_items'))");
  const bp = join(root, 'giftstore', 'behavior_packs', 'present');
  const manifest = read(bp, 'manifest.json');
  assert.deepEqual(manifest.modules.map(m => m.type), ['data']);
  const actor = read(bp, 'entities', 'present_27.json')['minecraft:entity'];
  assert.equal(actor.description.identifier, 'aw:store_27');
  assert.equal(actor.components['minecraft:inventory'].inventory_size, 27);
  assert.ok(actor.components['minecraft:nameable']);
});

test('folded controls keep the last five original positions, reset on input changes and accept hidden quick moves', () => {
  const rows = result('folded'), actions = rows.flatMap(r => r.actions);
  const all = Array.from({ length: 27 }, (_, i) => i);
  const by = Object.fromEntries(rows.map(r => [r.key, r]));
  const lengths = key => by[key].actions.map(a => a.visible.length);
  assert.equal(Object.keys(by).length, 52);
  assert.equal(actions.length, 158);
  assert.equal(rows.flatMap(r => r.states).length, 59);
  assert.equal(rows.flatMap(r => r.requests ?? []).length, 13);
  const images = actions.map(a => a.png).filter(Boolean);
  assert.equal(images.length, 80);
  assert.equal(new Set(images).size, images.length);
  for (const png of images) {
    const folder = ['folded-bothclassic.png', 'folded-bothpocket.png'].includes(png) ?
      'static/img/design/addon-runtime/' : 'trials/addon-runtime/results/';
    const file = readFileSync(new URL('../' + folder + png, import.meta.url));
    assert.deepEqual([file.readUInt32BE(16), file.readUInt32BE(20)], [1024, 551]);
  }
  const key = row => [row.profile, ...row.gui, ...row.grid].join('/');
  const refs = new Map();
  for (const row of rows) {
    for (const a of row.actions) if (a.visible?.length === 27) refs.set(key(row), a.rects);
  }
  for (const row of rows) {
    if (row.profile === 'pocket') assert.equal(row.inventoryShown, 36);
    if (row.states.length) assert.equal(row.states.at(-1).event, 'read ' + row.key);
    assert.ok(row.states.every(s => s.drops === 0));
    if (!row.button) {
      assert.equal(row.stockSlots, 27);
      continue;
    }
    assert.equal(row.content.size, 27);
    for (const action of row.actions) {
      const visible = action.visible.length === 27 ? all : row.pack === 'giftmissing' ? [] : all.slice(22);
      assert.deepEqual(action.visible, visible);
      assert.deepEqual(action.rects, visible.map(i => refs.get(key(row))[i]));
    }
  }
  for (const id of ['bothclassic', 'bothpocket', 'storemedium', 'storecompact', 'storepmed', 'storepmin']) {
    assert.deepEqual(lengths(id), [5, 27, 5, 27]);
  }
  for (const id of ['storereopen', 'storepocketre', 'storemediumre', 'storecompactre', 'storepmedre', 'storepminre']) {
    assert.equal(lengths(id)[0], 5);
    assert.deepEqual(by[id].content.items, [[0, 3], [22, 2]]);
  }
  assert.deepEqual(lengths('missing'), [0, 27, 0, 27]);
  assert.deepEqual(lengths('expandagain'), [27, 5, 5, 27, 27]);
  assert.deepEqual(lengths('bothmix').slice(-3), [27, 27, 5]);
  assert.deepEqual(lengths('bothreverse'), [5, 27, 27, 5]);
  assert.deepEqual(by.foldreopen.requests.map(a => a.from), [[7, 22], [59, 0]]);
  assert.deepEqual(by.foldmove.requests.map(a => a.to), [[59, 0], [7, 22]]);
  assert.deepEqual(by.foldmoved.content.items[21], [22, 22]);
  assert.deepEqual(by.foldquick.requests.map(a => a.to), [[7, 0]]);
  assert.deepEqual(by.foldafter.content.items[0], [0, 2]);
  assert.deepEqual(by.foldafter.states.at(-1).items[0], [0, 'diamond', 2]);
  assert.deepEqual(by.bothcarry.requests.map(a => a.to), [[59, 0], [12, 0]]);
  assert.deepEqual(by.bothreturn.requests.map(a => a.to), [[59, 0], [7, 22]]);
  assert.deepEqual(by.bothback.content.items[22], [22, 23]);
});

test('door marker queries distinguish touching boxes from a unique anchor on both hosts', () => {
  const rows = result('framequery');
  assert.equal(rows.length, 187);
  let volumes = 0, blocks = 0;
  const point = ([x, y, z]) => ({ x, y, z });
  for (let i = 0; i < rows.length; i += 17) {
    const { base, type, span, actors, scenario, reverse } = rows[i];
    assert.deepEqual(span, [1, 2, 1]);
    const queries = rows.slice(i + 1, i + 17);
    assert.equal(new Set(queries.map(row => row.query)).size, 16);
    for (const row of queries) {
      assert.deepEqual(row.hosts, ['Windows', 'BDS']);
      assert.equal(row.scenario, scenario);
      assert.equal(row.reverse, reverse);
      const origin = row.offset ?? [0, Number(row.query.at(-1)), 0];
      const hits = actors.filter(([, , center, radius]) => center.every((v, axis) => {
        const s = origin[axis], min = v - radius[axis], max = v + radius[axis];
        if (!row.volume) return min < Math.floor(s) + 1 && max > Math.floor(s);
        const end = s + row.volume[axis];
        return min <= Math.max(s, end) + 1 && max >= Math.min(s, end);
      }));
      if (row.volume) volumes += actors.length;
      else blocks += actors.length;
      assert.deepEqual(hits.map(a => a[0]).sort(), row.hits);
    }
    const dimension = {
      getEntitiesAtBlockLocation({ x, y, z }) {
        assert.deepEqual([x, z], [base[0], base[2]]);
        const names = queries.find(q => q.query === 'block' + (y - base[1])).hits;
        return [{ id: 'other', typeId: 'other', location: point(base) },
          ...actors.filter(([id]) => names.includes(id)).map(([id, p]) =>
            ({ id, typeId: type, location: point(p.map((v, j) => base[j] + v)) }))];
      }
    };
    for (const part of [0, 1]) {
      const at = point([base[0] + 0.5, base[1] + part, base[2] + 0.5]);
      const picked = findDoorMarker(dimension, at, part, type)?.id ?? null;
      assert.equal(picked, queries.find(q => q.query === 'block' + part).unique);
      assert.equal(picked, ['door', 'wide'].includes(scenario) ? 'front' : null);
      assert.equal(findDoorMarker(dimension, at, 2, type), undefined);
    }
  }
  assert.deepEqual([volumes, blocks], [1644, 548]);
});

test('thinfoot distinguishes support from center and remembers each cell only until exit', () => {
  const a = result('thinfoot'), phases = a.filter(x => x.summary);
  assert.equal(phases.length, 16);
  for (const { phase, summary } of phases) {
    const part = a.filter(x => x.phase === phase);
    for (const k of ['entered', 'center']) {
      assert.equal(part.flatMap(x => x[k] ?? []).length, summary[k]);
    }
    for (const k of ['on', 'off', 'fall']) assert.equal(part.filter(x => x.event === k).length, summary[k]);
    if (phase.startsWith('drop')) {
      const h = Number(phase.slice(4)), hit = part.find(x => x.center?.length);
      assert.ok(Math.abs(hit.point[1] - 63 - h / 16) < 0.00001);
      assert.equal(summary.entered, Number(h > 0.25));
      assert.equal(summary.on, Number(h > 3.2));
      assert.equal(summary.fall, summary.on);
      assert.equal(summary.center, 1);
      assert.deepEqual(hit.thick, h > 3.2 ? hit.all : ['smooth_stone']);
    }
  }
  for (const [phase, expected] of Object.entries({
    walk: [3, 8, 11], return: [3, 8, 11], edge: [0, 2, 1], jump: [0, 3, 3], flat: [0, 0, 3]
  })) {
    const { on, entered, center } = phases.find(x => x.phase === phase).summary;
    assert.deepEqual([on, entered, center], expected);
  }
  const dimension = { id: 'overworld', getBlock: ({ x, y, z }) => ({ x, y, z, dimension }) };
  const p = { dimension, location: { x: -0.25, y: 63, z: 0 }, isOnGround: true,
    getAllBlocksStandingOn({ ignoreThinBlocks }) {
      assert.equal(ignoreThinBlocks, false);
      return [-1, 0].map(x => ({ x, y: 63, z: 0, dimension }));
    } };
  const probe = keys => newSteps(p, keys, () => true, () => true);
  const first = probe(new Set());
  assert.deepEqual([...first.keys], ['overworld/-1/63/0', 'overworld/0/63/0']);
  assert.equal(first.entered.length, 2);
  assert.equal(probe(first.keys).entered.length, 0);
  p.isOnGround = false;
  const air = probe(first.keys);
  assert.equal(air.keys.size, 0);
  p.isOnGround = true;
  assert.equal(probe(air.keys).entered.length, 2);
  dimension.id = 'nether';
  assert.equal(probe(first.keys).entered.length, 2);
});

test('rolecmd keeps only the selected job and never removes unrelated tags or clears on add failure', () => {
  const tags = new Set(['job.guard', 'job.ranger', 'job.keep', 'test.left']);
  const p = { isValid: true, hasTag: t => tags.has(t), removeTag: t => tags.delete(t),
    addTag: t => !tags.has(t) && !!tags.add(t) };
  assert.equal(setRole(p, 'druid'), false);
  assert.equal(setRole({ ...p, addTag: () => false }, 'mage'), false);
  assert.equal(setRole({ ...p, isValid: false }, 'mage'), false);
  assert.equal(tags.size, 4);
  for (const role of [...roles, 'guard']) {
    assert.equal(setRole(p, role), true);
    assert.deepEqual(tags, new Set(['job.keep', 'test.left', 'job.' + role]));
  }
  const rows = result('rolecmd');
  const cases = (host, key) => rows.filter(r => r.host === host && r.case === key);
  const pair = key => cases('BDS', key);
  const after = key => pair(key).find(x => x.after).after;
  assert.deepEqual(after('filter'), after('repeat'));
  assert.equal(pair('both').find(x => x.command).count, 1);
  assert.equal(pair('both').filter(x => x.ok).length, 2);
  assert.deepEqual(pair('missing')[0].targets, []);
  for (const key of ['missing', 'badRole', 'badAction', 'badTarget', 'wrongSelf', 'playerBadRole', 'wrongCase']) {
    assert.deepEqual(after(key), after('as'));
    assert.equal(pair(key).some(x => x.event === 'applied'), false);
  }
  assert.equal(cases('BDS-precheck', 'badAction').filter(x => x.ok).length, 2);
  assert.deepEqual(cases('Windows', 'actionTyped').find(x => x.event).action, 'swap');
  assert.equal(cases('Windows', 'upperTyped').find(x => x.event).role, 'MAGE');
  assert.deepEqual(cases('Windows', 'end')[0].check, ['job.keep', 'job.mage', 'test.local']);
});

test('allyhit keeps self and environmental damage outside the team rule and measures separate side effects', () => {
  const player = (id, tag) => ({ typeId: 'minecraft:player', id, hasTag: t => t === tag });
  const victim = player('v', 'team.red'), other = player('a', 'team.red');
  const check = (damagingEntity, cause = 'entityAttack') => friendlyHit(victim, { cause, damagingEntity });
  assert.ok(check(other) && check(other, 'projectile'));
  assert.ok(!check(victim) && !check(player('a', 'team.blue')) && !check(player('a')));
  assert.ok(!check(undefined, 'fall') && !check(other, 'fire') && !check({ ...other, typeId: 'minecraft:cow' }));
  const rows = result('allyhit');
  const server = run => rows.filter(x => x.host === 'BDS' && x.run === run);
  const common = run => server(run).filter(x => x.trial && x.trial !== 'survive' && !x.trial.startsWith('bow'))
    .map(({ run: ignored, ...rest }) => rest);
  assert.equal(common(2).length, 121);
  assert.deepEqual(common(1), common(2));
  for (const run of [1, 2]) {
    const trial = key => server(run).filter(x => x.trial === key);
    const end = key => trial(key).find(r => r.step === 'end');
    for (const key of ['ally', 'armorAlly', 'bowAlly', 'lethalAlly']) {
      const sample = trial(key);
      assert.equal(sample[0].hp, end(key).hp);
      assert.deepEqual(sample[0].at, end(key).at);
      assert.equal(end(key).weapon, 1);
      assert.ok(sample.some(x => x.friendly && x.cancel));
      assert.equal(sample.some(x => x.event === 'after'), false);
    }
    assert.equal(end('armorAlly').armor, 0);
    assert.equal(end('armorZero').armor, 1);
    assert.equal(end('armorZero').hp, 20);
    assert.equal(trial('armorZero').find(x => x.event === 'after').amount, 0);
    assert.ok(end('armorZero').at[2] > 4);
    assert.equal(trial('lethalAlly').find(x => x.event === 'before').health, -4);
    for (const key of ['cancelThenLive', 'zeroThenLive', 'liveTwice']) {
      assert.equal(trial(key).filter(x => x.event === 'before').length, key === 'liveTwice' ? 1 : 2);
      assert.equal(end(key).hp, 16);
    }
  }
  assert.equal(server(2).find(x => x.trial === 'survive' && x.event === 'before').health, 3);
  const normal = rows.filter(r => r.host === 'Windows' && [4, 5, 6].includes(r.run) && r.step === 'now');
  assert.deepEqual(normal.map(x => [x.request, x.hp]), [[true, 16], [true, 20], [true, 20]]);
});

test('weave merges matching player baselines and rejects collisions or incompatible definitions', () => {
  for (const build of [serverPlayer, clientPlayer]) {
    const base = build([]), left = build(['wing']), right = build(['crown']);
    assert.equal(JSON.stringify(mergePlayer(base, left, right)), JSON.stringify(build(['wing', 'crown'])));
    assert.deepEqual(mergePlayer(base, left, left), left);
    assert.deepEqual(base, build([]));
    assert.throws(() => mergePlayer(base, left, { ...right, format_version: '1.0.0' }), /format_version/);
  }
  const player = serverPlayer([]), a = serverPlayer(['wing']), b = serverPlayer(['wing']);
  b['minecraft:entity'].description.properties['aw:wing'].default = false;
  assert.throws(() => mergePlayer(player, a, b), /properties\/aw:wing/);
  assert.throws(() => mergePlayer(player, a, clientPlayer([])), /minecraft:player/);
  const right = clientPlayer(['wing']);
  right['minecraft:client_entity'].description.scripts.animate.at(-1).aw_wing = '0';
  assert.throws(() => mergePlayer(clientPlayer([]), clientPlayer(['wing']), right), /animate\/aw_wing/);
  assert.throws(() => parsePlayer('{"a":0,"\\u0061":1}'), /duplicate key/);
  assert.throws(() => parsePlayer('{"a":1e309}'), /number/);
  assert.deepEqual(parsePlayer('\uFEFF{"a":[{"a":1},{"a":2}]}'), { a: [{ a: 1 }, { a: 2 }] });
  const rows = result('weave').filter(x => x.png);
  assert.equal(rows.length, 9);
  const at = file => rows.find(r => r.png === 'weave-' + file + '.png');
  assert.deepEqual(at('ab').after, [true, null]);
  assert.deepEqual(at('ba').after, [null, true]);
  assert.deepEqual(at('alt').after, at('ab').after);
  for (const k of ['client', 'reverse', 'both']) assert.deepEqual(at(k).after, [true, true]);
  assert.deepEqual(at('client').visible, at('wing').visible);
  assert.deepEqual(at('reverse').visible, at('crown').visible);
  assert.deepEqual(at('none').visible, []);
  assert.deepEqual(at('both').visible, [...at('wing').visible, ...at('crown').visible]);
});

test('boxstore keeps the measured stacks after a clean restart and distinguishes a second copy from a new stack', () => {
  for (const host of ['windows', 'bds']) {
    const rows = result('boxstore').filter(r => r.host === host);
    const find = (session, step) => rows.filter(r => r.session === session && r.step === step);
    const initial = rows.find(r => r.direct);
    assert.equal(initial.direct[0], 'TypeError');
    assert.equal(initial.stored, 'unchanged');
    const raw = rows.filter(r => r.source !== undefined);
    assert.deepEqual(raw.map(r => r.encoded), ['{}', '{}', '{}', '{}']);
    const orig = raw.map(r => r.item);
    assert.deepEqual(rows.filter(r => r.clone !== undefined).map(r => r.item), orig);
    assert.equal(orig[0].damage, 137);
    assert.equal(orig[0].serial, 'pick-17');
    assert.deepEqual(orig[1].book[3], ['page one', null]);
    assert.equal(orig[1].book[4][1].rawtext[1].text, '17');
    assert.deepEqual(orig[2].bag, [[0, 'minecraft:amethyst_shard', 13, null]]);
    assert.deepEqual(orig[3].bag, [[0, 'minecraft:emerald', 17, 'Hidden'], [26, 'minecraft:stick', 5, null]]);
    assert.equal(rows.find(r => r.saved).sourceAfter, 'minecraft:air');
    assert.deepEqual(rows.find(r => r.phase === 'run').present, [true, true]);
    assert.deepEqual(rows.find(r => r.phase === 'read').present, [false, true]);
    assert.equal(find(2, 'ram')[0].found, false);
    for (const [session, step] of [[1, 'ram'], [1, 'disk'], [2, 'disk'], [2, 'again']]) {
      assert.deepEqual(find(session, step).map(r => r.item), orig);
      assert.deepEqual(find(session, step + 'Box')[0].contents, orig[3].bag);
    }
    const brief = find(2, 'brief').map(r => r.item);
    assert.equal(brief[0].damage, 0);
    assert.deepEqual(brief[1].book, [true, '', '', [], []]);
    assert.deepEqual(brief[2].bag, []);
    assert.deepEqual(find(2, 'briefBox')[0].contents, []);
    const db = rows.find(r => r.db).db;
    assert.equal(db.ram, null);
    assert.equal(db.disk[1]['pick-17'], 1);
    assert.equal(db.disk[1].Hidden, 1);
  }
});

function memoryOwner(data = new Map()) {
  return {
    getDynamicProperty: key => data.get(key),
    setDynamicProperty: (key, value) => value === undefined ? data.delete(key) : data.set(key, value)
  };
}

test('journals splits on UTF-8 boundaries, validates its limits and rejects non-JSON data before overwriting', () => {
  const sample = '한글🌋abc⛏️"\n'.repeat(3);
  for (const budget of [4, 5, 7, 13, 32767]) {
    const { parts, bytes } = partition(sample, budget);
    assert.equal(parts.join(''), sample);
    assert.equal(bytes, Buffer.byteLength(sample));
    for (const page of parts) {
      assert.ok(Buffer.byteLength(page) <= budget);
      assert.equal(Buffer.from(page).toString(), page);
    }
  }
  assert.throws(() => partition('x', 32768), /page bytes/);
  assert.throws(() => partition('🌋'.repeat(33), 4), /page count/);
  assert.throws(() => partition('\udc00'), /surrogate/);
  const data = new Map(), db = snapshots(memoryOwner(data), 'test', 32);
  assert.equal(db.read().status, 'new');
  for (const value of [undefined, Infinity, NaN, () => 0, new Set(), 1n]) {
    assert.throws(() => [...db.write(new Map([['k', value]]))], /JSON data/);
  }
  assert.throws(() => [...db.write(new Map([[1, 'numeric']]))], /string keys/);
  assert.equal(data.size, 0);
});

test('journals exposes only complete snapshots at every yield including reuse and cleanup', () => {
  const data = new Map(), db = snapshots(memoryOwner(data), 'test', 32);
  const maps = ['a'.repeat(211), '🌋'.repeat(40), 'z'].map(v => new Map([['__proto__', v]]));
  for (let i = 0; i < maps.length; i++) {
    const job = db.write(maps[i]);
    for (const step of job) {
      assert.ok(['invalidate', 'part', 'remove'].includes(step));
      assert.throws(() => db.write(maps[i]).next(), /busy/);
      const afterStop = snapshots(memoryOwner(new Map(data)), 'test', 32).read();
      assert.deepEqual(afterStop.map, maps[i - 1]);
    }
    const current = db.read();
    assert.deepEqual(current.map, maps[i]);
    assert.equal(current.generation, i + 1);
  }
  assert.equal([...data.keys()].filter(k => k.startsWith('test:a:')).length, 2);
  const header = JSON.parse(data.get('test:a:head'));
  header[1] += 1;
  data.set('test:a:head', JSON.stringify(header));
  assert.deepEqual(db.read().map, maps[1]);
  assert.deepEqual(db.read().issues, [['a', 'checksum']]);
  data.delete('test:b:0');
  assert.equal(db.read().status, 'damaged');
  const before = new Map(data);
  assert.throws(() => [...db.write(maps[0])], /no valid/);
  assert.deepEqual(data, before);
});

test('journals compares measured sizes and checks controlled damage across two clean restarts', () => {
  const byHost = host => result('journals').filter(r => r.host === host).map(({ host: _, ...r }) => r);
  const rows = byHost('windows');
  assert.deepEqual(rows, byHost('bds'));
  assert.deepEqual(rows.filter(r => r.done).map(r => r.mode), ['run', 'read', 'verify']);
  const total = label => rows.find(r => r.label === label).bytes;
  assert.deepEqual(['blank', 'emoji', 'flag', 'numeric', 'vector', 'deleted', 'korean', 'reset'].map(total),
    [5, 12, 5, 12, 16, 0, 15, 0]);
  const accounts = new Map();
  for (let i = 0; i < 2000; i++) accounts.set('u' + i, { xp: i * 10, label: '광부⛏️', team: i % 5 });
  const separate = [...accounts].reduce((n, [k, v]) => n + Buffer.byteLength(k + JSON.stringify(v)) + 2, 0);
  assert.equal(total('separate'), separate);
  const data = new Map(), db = snapshots(memoryOwner(data), 'awjournal_big');
  assert.equal([...db.write(accounts)].filter(s => s === 'part').length, 5);
  assert.equal(data.size, 6);
  assert.equal(total('packed'), [...data].reduce((n, [k, v]) => n + Buffer.byteLength(k + v) + 2, 0));
  assert.equal(total('packed') - total('separate'), 8143);
  const opened = rows.filter(r => r.phase === 'reopen');
  assert.deepEqual(opened.map(r => [r.name, r.generation, r.issues[0]?.[1]]), [
    ['big', 1, 'orphan'], ['ok', 2, undefined], ['missing', 1, 'missing'],
    ['same', 1, 'checksum'], ['meta', 1, 'header'], ['both', undefined, 'missing']
  ]);
  assert.ok(rows.find(r => r.refused));
  const last = rows.find(r => r.phase === 'final');
  assert.deepEqual([last.pages, last.bytes, last.records, last.extra, last.removed, last.exact], [8, 177711, 2000, true, true, true]);
});

test('nozzle resolves event targets and checks direct, manual, instant and velocity controls', () => {
  const defs = nozzleEffects();
  for (const { particle_effect: fx } of Object.values(defs)) {
    const effect = fx.events?.send.particle_effect;
    if (effect) assert.equal(defs[effect.effect.slice(3)].particle_effect.description.identifier, effect.effect);
  }
  const rows = result('nozzle');
  const picture = key => rows.find(r => r.png === 'nozzle-' + key + '.png');
  const column = (points, first, step, n) => Array.from({ length: n }, (_, i) =>
    points.filter(([x]) => Math.abs(x - (first + step * i)) < step / 2).length);
  for (const key of ['grid', 'command']) {
    const r = picture(key);
    assert.equal(r.white, 10);
    assert.deepEqual(column(r.aquaXY, 183, 183.4, 5), [1, 0, 0, 1, 1]);
    assert.deepEqual(column(r.goldXY, 183, 183.4, 5), [3, 3, 3, 0, 0]);
  }
  assert.equal(picture('five').gold, 40);
  const limited = picture('limit');
  assert.deepEqual(column(limited.aquaXY, 220, 220, 4), [1, 2, 4, 5]);
  assert.ok(limited.aquaXY.every(([, y]) => y < 296));
  assert.equal(picture('shared').aquaXY.filter(([, y]) => y < 296).length, 4);
  assert.equal(picture('shared').aquaXY.filter(([, y]) => y > 296).length, 5);
  const get = (frame, x) => picture(frame).aquaXY.filter(p => Math.abs(p[0] - x) < 100).sort((a, b) => a[1] - b[1]);
  for (const [x, axis, expected] of [[220, 1, [0, 0]], [440, 1, [84, 169]], [660, 1, [0, 84]], [880, 0, [42, 42]]]) {
    const before = get('early', x), after = get('late', x);
    for (const i of [0, 1]) assert.ok(Math.abs(before[i][axis] - after[i][axis] - expected[i]) < 2);
  }
  for (const cap of [999, 1000, 1001, 1500, 1999, 2000, 2001, 2400]) {
    const c = defs['noz_many_' + cap].particle_effect.components;
    assert.equal(c['minecraft:emitter_rate_manual'].max_particles, cap);
    assert.equal(picture(cap).aqua, Math.min(cap, 2000));
    assert.equal(picture(cap).gold, 0);
  }
  assert.ok(picture('active').gold > 0 && picture('active').aqua > 1000);
  assert.equal(picture('retest').aqua, 2000);
  assert.equal(picture('end').aqua + picture('end').gold, 0);
});

test('vapour separates required fields, particle life, emission windows and the two process counters', () => {
  const fx = trailEffects(), invalid = trailEffects(true), rows = result('vapour');
  assert.ok(!fx.vapour_omitted_mark);
  assert.deepEqual(invalid.vapour_omitted_mark.particle_effect.components['minecraft:emitter_rate_manual'], {});
  assert.match(rows.find(r => r.diagnostic).diagnostic, /max_particles.*required field does not exist/);
  const child = k => fx['vapour_' + k + '_mark'].particle_effect.components;
  for (const mode of ['single', 'long']) {
    assert.equal(child(mode)['minecraft:emitter_rate_manual'].max_particles, 8);
    assert.equal(child(mode)['minecraft:particle_lifetime_expression'].max_lifetime, 1.25);
    assert.equal(child(mode)['minecraft:emitter_lifetime_once'].active_time, mode === 'single' ? 0.25 : 70);
  }
  const shot = label => rows.find(r => r.png === 'vapour-' + label + '.png');
  assert.deepEqual(['finite', 'omitted', 'early', 'gap', 'short', 'long'].map(k => shot(k).aqua), [24, 0, 8, 0, 0, 16]);
  const runs = rows.filter(r => r.samples);
  const forward = ['control', 'finite', 'loop', 'steady', 'direct'];
  const pair = [...forward, ...forward.toReversed()];
  assert.deepEqual(runs.map(r => r.mode), [...pair, ...pair]);
  assert.deepEqual(runs.filter(r => r.measured).map(r => r.mode), pair);
  const stops = rows.filter(r => r.duration === 1200 && r.done);
  assert.equal(stops.length, runs.length);
  for (const [i, r] of runs.entries()) {
    assert.equal(stops[i].mode, r.mode);
    assert.equal(stops[i].ticks, 1200);
    assert.equal(stops[i].removed, 8);
    assert.equal(stops[i].remaining, 0);
    assert.equal(r.samples.length, r.measured ? 121 : 119);
    assert.equal(r.images.length, r.measured ? 0 : 4);
    assert.equal(r.measured, ['v4', 'v5'].includes(r.round));
    const recomputed = summarizeTrail(r.samples);
    for (const [field, values] of Object.entries(recomputed)) assert.deepEqual(r[field], values);
  }
  assert.throws(() => summarizeTrail([]), /Missing samples/);
  assert.throws(() => summarizeTrail([[1, 2, 3, 4], [1, 2, 3, 4]]), /Invalid/);
});

test('relaydot separates capture, live evaluation and missing actors', async () => {
  const { relayEffects, relayEntities } = await import('../trials/addon-runtime/relay-effects.mjs');
  const { bp, rp } = relayEntities();
  assert.equal(bp['marker.json']['minecraft:entity'].description.properties['aw:power'].client_sync, true);
  const anim = rp['animations/relay.animation.json'].animations['animation.aw.relay'];
  assert.equal(anim.loop, false);
  assert.equal(Object.values(anim.particle_effects).length, 7);
  const rows = result('relaydot');
  for (const variant of ['relaydot', 'relayguard']) {
    const guarded = variant === 'relayguard';
    const effects = relayEffects(guarded);
    assert.equal(Object.keys(effects).length, 8);
    for (const [k, v] of Object.entries(effects)) {
      assert.equal(JSON.stringify(v).includes('q.is_alive'), guarded && ['relay_live', 'relay_init', 'relay_update'].includes(k));
      assert.equal(v.particle_effect.components['minecraft:emitter_rate_instant'].num_particles, 1);
    }
    const run = rows.filter(r => r.variant === variant);
    assert.deepEqual(run.map(r => r.mode), ['start', 'swap', 'restore', 'clear']);
    assert.deepEqual(run.map(r => r.count), [2, 2, 2, 0]);
    assert.deepEqual(run.slice(0, 3).map(r => r.props), [[0, 1], [1, 0], [0, 1]]);
    assert.deepEqual(run.map(r => r.sliderDx.map(Math.sign)), [[-1, 1], [1, -1], [-1, 1], [0, 0]]);
    for (const [i, r] of run.entries()) {
      const live = ['GC', 'CG', 'GC', guarded ? 'PP' : 'GG'][i];
      assert.deepEqual(r.pairs, ['PP', 'PP', 'GC', live, guarded ? 'PP' : 'GG', live, 'CC', 'GC']);
    }
    const d = rows.find(r => r.diagnostics === variant);
    assert.equal(d.beforeClear, guarded ? 0 : 2);
    assert.equal(d.afterClear, d.live + d.update);
    assert.equal(d.afterClear > 0, !guarded);
    assert.equal(d.other, 0);
  }
});

test('arcgate separates projection, emission requests and moving marks', async () => {
  const { gateEffects } = await import('../trials/addon-runtime/gate-effects.mjs');
  const all = gateEffects(true), rows = result('arcgate');
  const shape = name => all['gate_' + name].particle_effect.components['minecraft:emitter_shape_point'];
  assert.deepEqual(shape('flat').offset.slice(0, 2), shape('deep').offset.slice(0, 2));
  assert.equal(shape('flat').offset[2], 0);
  assert.equal(Object.keys(gateEffects()).length, 14);
  assert.equal(Object.keys(all).length, 18);
  function count(name) {
    const obj = all[name].particle_effect;
    const n = obj.components['minecraft:emitter_rate_instant'].num_particles;
    return (obj.events?.open.sequence ?? []).reduce((r, k) => {
      const [c, m] = count(k.particle_effect.effect.slice(3));
      return [r[0] + c, r[1] + m];
    }, [1, n]);
  }
  assert.deepEqual(count('gate_compact'), [5, 169]);
  assert.deepEqual(count('gate_ornament'), [9, 974]);
  assert.deepEqual(count('gate_halo'), [1, 144]);
  const sample = png => rows.find(r => r.png === 'arcgate-' + png + '.png');
  for (const [k, regions] of [['flat', 4], ['deep', 8], ['halo', 144]]) {
    for (const view of ['front', 'side']) {
      const r = sample(k + '-' + view);
      assert.equal(r.aqua, sample('js-' + k + view).aqua);
      assert.equal(r.aqua, k === 'halo' && view === 'side' ? 90 : regions);
    }
  }
  assert.ok(sample('flat-side').aquaXY.every(([x]) => x === 550));
  const deep = sample('deep-side').aquaXY;
  assert.equal(deep.filter(([x]) => x < 500).length, 4);
  assert.equal(deep.filter(([x]) => x > 600).length, 4);
  for (const t of [1, 3, 5, 7]) {
    const [a, b] = ['motion', 'local'].map(m => sample(m + '-' + t));
    assert.ok([a, b].every(v => v.comparable && v.gold === 1 && Math.abs(v.ms[0] - t * 1000) < 80));
    assert.ok(Math.hypot(a.goldXY[0][0] - b.goldXY[0][0], a.goldXY[0][1] - b.goldXY[0][1]) < 2);
    assert.equal(sample('js-motion' + t).comparable, false);
  }
});

test('ochre replays each grid, separates the registry and checks saved chunks', async () => {
  const { decodeMeadow, compareMeadow } = await import('../trials/addon-runtime/biome-grid.mjs');
  const { ochreFiles, ochreVariants } = await import('../trials/addon-runtime/ochre-files.mjs');
  const rows = result('ochre');
  for (const [name, part] of [['MeadowFiles', 'bp'], ['MeadowClient', 'rp']]) {
    const text = readFileSync(new URL('../src/examples/' + name + '.mdx', import.meta.url), 'utf8');
    const example = JSON.parse(text.trim().split(/\r?\n/).slice(1, -1).join('\n'));
    assert.deepEqual(example, ochreFiles('ochre')[part]);
  }
  const survey = name => rows.filter(r => r.survey === name);
  const check = name => {
    const run = rows.find(r => r.run === name || r.saved === name);
    const raw = survey(name);
    assert.equal(raw.length, 36);
    assert.equal(raw[0].before, 0);
    assert.equal(raw.at(-1).after, 0);
    assert.equal(raw.at(-1).done, true);
    assert.equal(raw[0].custom, raw[0].listed ? 'aw:ochre_meadow' : null);
    if (run.run) assert.equal(run.listed, raw[0].listed);
    const count = compareMeadow(survey('BDS-ochrebase'), raw);
    for (const k in count) assert.equal(count[k], run[k]);
    assert.equal(count.plains, 464);
    assert.equal(count.unchangedOther, 48);
    return decodeMeadow(raw);
  };
  for (const tag of ochreVariants) assert.deepEqual(check('Windows-' + tag), check('BDS-' + tag));
  const base = check('BDS-ochrebase'), full = check('Windows-ochre');
  for (const [k, other] of [['ochrebp', full], ['ochreold', full], ['ochrereg', base], ['ochreres', base], ['ochreearly', base]]) {
    assert.deepEqual(check('Windows-' + k), other);
  }
  assert.equal(ochreFiles('ochrebp').rp, undefined);
  assert.equal(ochreFiles('ochreres').bp, undefined);
  assert.equal(ochreFiles('ochrereg').bp['minecraft:biome'].components['minecraft:replace_biomes'], undefined);
  assert.equal(rows.find(r => r.run === 'Windows-ochrereg').listed, true);
  assert.equal(rows.find(r => r.run === 'BDS-ochrehalf').converted, 245);
  assert.equal(rows.find(r => r.run === 'BDS-ochre').converted, 462);
  assert.equal(rows.find(r => r.run === 'Windows-ochre').orange, 399);
  for (const key of ['-748,56', '-748,60']) {
    assert.equal(base.get(key).high, 'minecraft:plains');
    assert.equal(full.get(key).high, 'minecraft:river');
    assert.equal(check('Windows-ochrehalf').get(key).high, 'aw:ochre_meadow');
    assert.equal(full.get(key).top, base.get(key).top);
  }
  for (const r of rows.filter(r => r.saved)) {
    const grid = check(r.saved);
    if (r.saved.endsWith('-marked')) for (const [key, cell] of grid) {
      assert.deepEqual(cell, (+key.split(',')[1] < 0 ? base : full).get(key));
    }
  }
  const marks = rows.filter(r => r.marks);
  assert.equal(marks.length, 4);
  for (const { records } of marks) {
    assert.equal(records.at(-1).emerald, 16);
    assert.equal(new Set(records.slice(0, -1).filter(r => r.type === 'minecraft:emerald_block')
      .map(r => [Math.floor(r.x / 16), Math.floor(r.z / 16)].join(','))).size, 16);
  }
  const rgb = key => rows.find(r => r.sky === key + '-sky.png').rgbMedian;
  assert.deepEqual(rgb('ochrebase'), rgb('ochrebp'));
  assert.notDeepEqual(rgb('ochre'), rgb('ochrebp'));
  assert.deepEqual(rows.find(r => r.command)?.feedback, ['aw:ochre_meadow', '-384', '63', '-384', '45']);
  const sample = survey('BDS-ochre');
  assert.throws(() => decodeMeadow(sample.slice(2)), /Incomplete/);
  assert.throws(() => decodeMeadow([...sample, sample[1]]));
});

test('glance keeps the body running and makes only the head clip finite', () => {
  const { rp } = owlFiles('glancecycle');
  const clips = rp['animations/owl.animation.json'].animations;
  const graph = rp['animation_controllers/owl.controller.json'].animation_controllers;
  const angular = clips['animation.aw.once'];
  assert.equal(clips['animation.aw.idle'].loop, true);
  assert.deepEqual(Object.keys(angular.bones), ['head']);
  assert.equal(angular.loop, false);
  assert.equal(angular.animation_length, 1.4);
  const client = (data, name) => data['entity/' + name + '.entity.json']['minecraft:client_entity'].description;
  for (const mode of ['sampled', 'looped', 'state']) {
    const { scripts, animations } = client(rp, mode);
    assert.deepEqual(scripts.animate, ['idle', 'cycle']);
    assert.equal(scripts.initialize[0], 'v.pause = ' + (mode === 'looped' ? '1.4' : 'math.random(0.6, 3.2)') + ';');
    assert.equal(animations.glance, 'animation.aw.once');
    const { idle, turn } = graph[animations.cycle].states;
    assert.deepEqual(idle.on_entry, mode === 'state' ? scripts.initialize : undefined);
    assert.deepEqual(idle.transitions, [{ turn: 'q.state_time >= v.pause' }]);
    assert.deepEqual(turn, { animations: ['glance'], transitions: [{ idle: 'q.all_animations_finished' }] });
  }
  const raw = owlFiles('glance').rp, clean = owlFiles('glanceclean').rp;
  assert.equal(client(raw, 'state').scripts.initialize, undefined);
  client(raw, 'state').scripts.initialize = ['v.pause = math.random(0.6, 3.2);'];
  assert.deepEqual(raw, clean);
  const fixed = owlFiles('glancefixed').rp['animations/owl.animation.json'].animations;
  assert.deepEqual(['sampled', 'looped', 'once'].map(k => fixed['animation.aw.' + k].loop_delay), [undefined, 1.4, 0.45]);
  const counter = owlFiles('glancemeter').rp['animations/owl.animation.json'].animations;
  for (const key of ['sampled', 'looped', 'once']) {
    const clip = counter['animation.aw.' + key];
    assert.match(clip.loop_delay, /v\.calls = v\.calls \+ 1/);
    assert.deepEqual(clip.timeline, { '0.25': ['v.hits = v.hits + 1;'] });
  }
});

test('glance reproduces beak groups, chest ranges and simultaneous counter readings', () => {
  const rows = result('glance');
  const keys = rows.filter(x => x.series);
  assert.deepEqual(keys.map(x => x.series), [...'abcdefg']);
  assert.deepEqual(keys.filter(x => x.excluded).map(x => x.series), ['c']);
  for (const item of keys) {
    const { frames } = rows.find(r => r.data === item.series);
    assert.equal(frames.length, item.total);
    assert.equal(frames.at(-1)[1], item.end);
    const stats = [0, 1, 2].map(i => headTurns(frames, i));
    assert.equal(stats[0].maxGap, item.maxGap);
    assert.equal(stats[0].maxRequest, item.maxRequest);
    assert.equal(stats[0].count, item.usable);
    assert.deepEqual(stats.map(s => s.samples), item.turned);
    assert.deepEqual(stats.map(s => s.onset.length), item.groups);
    assert.deepEqual(stats.map(s => s.missing), [0, 0, 0]);
    assert.deepEqual(stats.map(s => [s.activeY, s.neutralY]), item.chest);
    assert.deepEqual(stats.map(s => s.intervals.length ? [Math.min(...s.intervals), Math.max(...s.intervals)] : []), item.ranges);
  }
  assert.deepEqual(keys[3].turned, [108, 1, 3]);
  for (const n of [0, 1, 4]) {
    assert.deepEqual(keys[n].groups.slice(0, 2), [0, 0]);
    assert.ok(keys[n].groups[2] > 5);
  }
  for (const n of [5, 6]) {
    assert.ok(keys[n].groups.every(k => k >= 6));
    assert.ok(keys[n].chest.flat().every(([a, b]) => b - a >= 9));
  }
  for (const run of ['A', 'B']) {
    const panels = rows.filter(r => r.run === run && r.display);
    assert.equal(panels.length, 8);
    for (const { values } of panels.slice(1)) {
      assert.deepEqual(values.slice(0, 2).map(a => a[3]), [0, 45]);
      assert.ok(values[2][3] >= 60 && values[2][3] <= 320);
      assert.ok(values.every(a => a[0] > a[1]));
    }
  }
  assert.deepEqual(rows.find(r => r.display === 'glance-owb32').values,
    [[1693, 21, 19, 0], [61, 2, 76, 45], [18, 1, 13, 85]]);
});

test('clockface samples actor time and synced steps on the same frame across six entries', () => {
  const { bp, rp } = clockFiles();
  const props = bp['board.json']['minecraft:entity'].description.properties;
  assert.equal(props['aw:value'].client_sync, true);
  assert.equal(props['aw:latch'].client_sync, true);
  const lines = rp['entity/board.entity.json']['minecraft:client_entity'].description.scripts.pre_animation;
  assert.equal(lines.filter(s => s.includes('v.sample ?')).length, 4);
  assert.match(lines.at(-1), /v\.saved = q\.property/);
  const rows = result('clockface');
  const records = rows.filter(r => r.id);
  const by = id => records.find(r => r.id === 'clock' + id);
  assert.equal(records.length, 34);
  assert.deepEqual(records.filter(r => !r.event).map(r => r.id), ['clockb0', 'clockc0', 'clockc4back', 'clocke0', 'clockf0']);
  const offsets = new Map();
  for (const r of records) {
    const [a, b] = r.values;
    assert.deepEqual([a[1], b[1]], r.age);
    for (const [stamp, , day, tick] of [a, b]) assert.deepEqual([stamp, day, tick], [r.stamp, r.day, r.synced]);
    if (!r.event) continue;
    const { send, settled, latch, values } = r.event;
    assert.equal(send.tick % 100000, r.synced);
    assert.equal(send.tick - r.stamp, r.diff);
    assert.equal((r.day - send.day - 6000 + 24000) % 24000, r.dayDelta);
    assert.ok(r.dayDelta === 0 || r.id === 'clocka5' && r.dayDelta === 1);
    assert.equal(settled.tick - send.tick, 4);
    assert.deepEqual(values.map(a => a.slice(1)), [[latch, r.synced], [latch, r.synced]]);
    const session = r.id[5];
    if (!offsets.has(session)) offsets.set(session, new Set());
    offsets.get(session).add(r.diff);
  }
  assert.deepEqual(Array.from(offsets, ([k, v]) => [k, ...v]), [
    ['a', 26933], ['b', 28424], ['c', 30039], ['d', 30375], ['e', 32008], ['f', 32904, 32905]
  ]);
  assert.deepEqual(['d5', 'e0', 'e1'].map(id => [by(id).stamp, by(id).synced]), [[1220, 31595], [27, 31595], [193, 32201]]);
  assert.deepEqual(['c3', 'c4back'].map(id => [by(id).stamp, by(id).age[0]]), [[904, 899], [1217, 1]]);
});

test('clockface dial hand angles distinguish the stepped and interpolated trial', () => {
  const { bp, rp } = dialFiles();
  const props = bp['dials.json']['minecraft:entity'].description.properties;
  assert.deepEqual(props['aw:step'].range, [0, 59]);
  assert.ok(Object.values(props).every(v => v.client_sync));
  const model = rp['animations/dials.animation.json'].animations['animation.aw.dials'];
  assert.equal(model.bones.hand1.rotation[2], '6 * v.cyan');
  const expr = rp['entity/dials.entity.json']['minecraft:client_entity'].description.scripts.pre_animation;
  assert.ok(expr.some(s => s.includes('math.min(1, v.fraction + q.delta_time)')));
  const rows = result('clockface');
  for (const { actions } of rows.filter(r => r.setup === 'twodials')) {
    for (const { tick, phase, mode, settled } of actions) {
      assert.equal(phase, Math.floor(tick / 20) % 60);
      if (mode === 'hold') assert.deepEqual(settled[0].slice(0, 2), [phase, true]);
      if (mode === 'stop') assert.deepEqual(settled, []);
    }
  }
  const saved = rows.filter(r => r.series);
  assert.deepEqual(saved.map(r => r.series), ['stb', 'smb', 'wrb', 'stl', 'sml']);
  for (const { series, orange, cyan } of saved) {
    const sample = rows.filter(r => r.sample?.startsWith('dial' + series));
    assert.deepEqual(dialSeries(sample, 0), orange);
    assert.deepEqual(dialSeries(sample, 1), cyan);
    if (series.startsWith('st')) {
      assert.ok(cyan.maxDistanceFromMark < 0.6);
      assert.ok(cyan.stationary >= 10);
    } else assert.ok(cyan.min > 0 && cyan.max < 9);
  }
  const pair = s => rows.find(r => r.png === 'dial' + s + '.png').dials;
  assert.deepEqual(['bd3', 'be0'].map(s => pair(s).map(d => d[0])), [[48, 58], [1, 58]]);
  assert.deepEqual(['wrb007', 'wrb008'].map(s => pair(s)[1]), [[59, 359.39], [0, 1.15]]);
});

test('picktwo sends the chosen slot once and handles back, cancel and busy separately', async () => {
  const pick = selection => ({ canceled: false, selection });
  const cancel = cancelationReason => ({ canceled: true, cancelationReason });
  const busy = cancel('UserBusy');
  async function attempt(responses, delay = 1, retries = 3, leaveAt = -1) {
    const calls = [], waits = [];
    const result = await confirmPick({ delay, retries, valid: () => calls.length !== leaveAt,
      pause: async ticks => { waits.push(ticks); },
      show: async (...args) => { calls.push(args); assert.ok(responses.length); return responses.shift(); }
    });
    return { calls, waits, result };
  }
  for (const n of [0, 1, 10]) for (const option of [10, 12, 14, 16]) {
    const r = await attempt([pick(option), pick(11)], n);
    assert.deepEqual(r.calls, [['choose', null, 0], ['verify', option, 0]]);
    assert.deepEqual(r.result, { outcome: 'confirmed', picked: option });
    assert.deepEqual(r.waits, n ? [n] : []);
  }
  const back = await attempt([pick(14), pick(15), pick(10), pick(11)]);
  assert.deepEqual(back.calls[2], ['choose', null, 0]);
  assert.equal(back.result.picked, 10);
  assert.equal((await attempt([pick(16), pick(49)])).result.outcome, 'filler');
  assert.equal((await attempt([pick(49)])).result.outcome, 'exit');
  assert.equal((await attempt([pick(12), cancel('UserClosed')])).result.outcome, 'UserClosed');
  assert.equal((await attempt([pick(12)], 0, 3, 1)).result.outcome, 'left');
  const retry = await attempt([pick(12), busy, busy, pick(11)]);
  assert.deepEqual(retry.waits, [1, 5, 5]);
  assert.deepEqual(retry.calls[3], ['verify', 12, 2]);
  const bounded = await attempt(Array(4).fill(busy));
  assert.deepEqual(bounded.waits, [5, 5, 5]);
  assert.equal(bounded.result.outcome, 'UserBusy');
  await assert.rejects(() => attempt([], 9), /policy/);
});

test('picktwo accounts for both module pairs, visible grids and bounded busy requests in game', () => {
  assert.equal(chestRevision, '115d95c8239a0ee2f578a9a7710699a8f6627f26');
  const rows = result('picktwo'), info = rows.filter(r => !r.run);
  assert.deepEqual(info.map(r => r.errors), [4896, 4896, 7272, 7272, 2448, 7272, 0, 0, 0]);
  for (const meta of info) {
    const all = rows.filter(r => r.run && r.variant === meta.variant);
    const standard = all.filter(r => !r.probe);
    assert.equal(standard.length, meta.standardPairs);
    assert.equal(all.flatMap(r => r.events).length, meta.script);
    assert.equal(meta.errors, meta.parse);
    assert.deepEqual(standard.map(r => r.between), meta.ui === '1.3.0' ? [0, 2, 11, 2] :
      meta.variant === 'pickquote' ? [0, 10] : [0, 1, 10, 1]);
    for (const row of standard) {
      const [first, choice, next, answer, final] = row.events;
      assert.equal(first.page, 'choose');
      assert.equal(choice.selection, { 0: 10, 1: 12, 10: 14, safe: 16 }[row.mode]);
      assert.equal(next.picked, choice.selection);
      assert.equal(next.tick - choice.tick, row.between);
      if (meta.variant !== 'picktwo' || row.run !== 1) assert.equal(row.choose.slots, 54);
      assert.equal(row.verify.state, 'form');
      assert.equal(row.verify.slots, meta.enable27 ? 27 : 0);
      assert.deepEqual(row.verify.panels, meta.enable27 ? [[27, false, false], [54, true, true]] : [[54, true, true]]);
      assert.equal(answer.reason, meta.enable27 ? null : 'UserClosed');
      assert.equal(answer.selection, meta.enable27 ? 11 : null);
      assert.equal(final.outcome, meta.enable27 ? 'confirmed' : 'UserClosed');
      if (meta.enable27) assert.equal(final.picked, choice.selection);
    }
  }
  const probe = id => rows.find(r => r.variant === 'pickdemo' && r.run === id).events;
  assert.deepEqual(probe(5).filter(r => r.step === 'answer').map(x => x.selection), [10, 15, 16, 11]);
  assert.equal(probe(5).at(-1).picked, 16);
  assert.deepEqual([6, 7, 8, 9, 10, 11, 12].map(id => probe(id).at(-1).outcome),
    ['locked', 'exit', 'filler', 'UserClosed', 'UserClosed', 'UserBusy', 'exit']);
  for (const id of [11, 12]) {
    const log = probe(id);
    assert.equal(log.filter(r => r.reason === 'UserBusy').length, id === 11 ? 4 : 1);
    for (const [n, e] of log.entries()) if (e.step === 'show' && e.index) {
      assert.equal(log[n - 1].reason, 'UserBusy');
      assert.equal(e.tick - log[n - 1].tick, 5);
    }
  }
  assert.equal(probe(15).at(-1).outcome, 'confirmed');
  assert.equal(probe(15).at(-1).picked, 14);
});
