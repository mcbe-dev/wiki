import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { runInNewContext } from 'node:vm';
import { unzipSync } from 'fflate';
import { files, generate } from '../trials/addon-runtime/fortitude.mjs';

const root = new URL('../', import.meta.url);
const read = name => readFileSync(new URL(name, root), 'utf8').replaceAll('\r', '');
const trial = 'trials/addon-runtime/';
const data = JSON.parse(read(trial + 'results/fortitude.json'));
const gallery = new URL('static/img/design/addon-runtime/fortitude/', root);
const rp = 'resource_packs/probe/', bp = 'behavior_packs/probe/';

test('the standalone Fortitude archive has just its own actors, art and script', () => {
  const dir = mkdtempSync(join(tmpdir(), 'fortitude-'));
  try {
    const path = join(dir, 'Fortitude.mcaddon');
    generate(path, true);
    assert.throws(() => generate(path, true), { code: 'EEXIST' });
    const outer = unzipSync(readFileSync(path));
    const value = (pack, key) => JSON.parse(Buffer.from(pack[key]).toString());
    const b = unzipSync(outer['Fortitude-BP.mcpack']), r = unzipSync(outer['Fortitude-RP.mcpack']);
    const manifest = value(b, 'manifest.json');
    assert.equal(manifest.dependencies[0].uuid, value(r, 'manifest.json').header.uuid);
    assert.deepEqual(manifest.dependencies[1], { module_name: '@minecraft/server', version: '2.12.0' });
    assert.equal(manifest.modules[1].entry, 'scripts/fortitude.js');
    assert.equal(Buffer.from(b[manifest.modules[1].entry]).toString().replaceAll('\r', ''), read(trial + 'fortitude.js'));
    assert.ok(![...Object.keys(b), ...Object.keys(r)].some(k => /lab|shutter|mcfunction/.test(k)));
    assert.equal(Buffer.from(b['scripts/fortitude-hit.js']).toString().replaceAll('\r', ''), read(trial + 'fortitude-hit.js'));
    assert.equal(Object.keys(b).filter(k => k.startsWith('entities/')).length, 2);
    assert.doesNotMatch(read(trial + 'fortitude.js'), /runCommand|applyDamage|teleport|gameRules/);
    for (const k of Object.keys(b).filter(k => k.startsWith('entities/'))) {
      const id = value(b, k)['minecraft:entity'].description.identifier;
      assert.ok(['aw:fortitude_target', 'aw:fortitude_cut'].includes(id));
      const entity = value(b, k)['minecraft:entity'];
      const components = entity.components;
      assert.deepEqual(components['minecraft:timer'].time, { min: 60, max: 60 });
      assert.ok(components['minecraft:transient']);
      assert.ok(entity.component_groups['aw:remove']['minecraft:instant_despawn']);
      assert.equal(components['minecraft:damage_sensor']?.triggers[0].damage_modifier,
        id === 'aw:fortitude_cut' ? -3 : undefined);
      const visual = value(r, k.replace('entities/', 'entity/').replace('.json', '.entity.json'));
      assert.equal(visual['minecraft:client_entity'].description.identifier, id);
    }
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('lab reserves four actors and keeps the measurement code out of the demo', () => {
  const entries = files(), objects = Object.entries(entries)
    .filter(([k]) => k.startsWith(bp + 'entities/')).map(([, b]) => JSON.parse(b)['minecraft:entity']);
  assert.equal(objects.length, 4);
  const sensors = Object.fromEntries(objects.map(o =>
    [o.description.identifier, o.components['minecraft:damage_sensor']?.triggers[0]]));
  assert.equal(sensors['aw:fortitude_half'].damage_multiplier, 0.5);
  assert.equal(sensors['aw:fortitude_cut'].damage_modifier, -3);
  assert.equal(sensors['aw:fortitude_immune'].deals_damage, 'no');
  assert.equal(sensors['aw:fortitude_target'], undefined);
  assert.equal(JSON.parse(entries[bp + 'manifest.json']).modules[1].entry, 'scripts/fortitude-lab.js');
  assert.equal(entries[bp + 'scripts/fortitude.js'], undefined);
});

test('the sampler rejects bystanders, filters other actors and always detaches', () => {
  const listeners = new Set();
  const signal = { subscribe: fn => listeners.add(fn), unsubscribe: fn => listeners.delete(fn) };
  const sample = runInNewContext(read(trial + 'fortitude-hit.js')
    .replace(/^import .*$/m, '').replace('export function', 'function') + '\nsampleHit',
    { world: { beforeEvents: { entityHurt: signal } } });
  const health = { currentValue: 8, effectiveMax: 20 };
  let calls = 0, fail = false, damage = 5, repetitions = 1, restore = true, canceled = false;
  const dummy = {
    id: 'practice', typeId: 'aw:fortitude_target', isValid: true, getComponent: () => health,
    applyDamage(input, options) {
      calls++;
      assert.equal(listeners.size, 1);
      assert.equal(input, 10);
      assert.equal(options.cause, 'none');
      if (fail) throw Error('fixture');
      for (const fn of listeners) {
        const other = { hurtEntity: { id: 'different' }, damage: 3, cancel: false };
        fn(other);
        assert.equal(other.cancel, false);
        for (let i = 0; i < repetitions; i++) {
          const event = { hurtEntity: this, damage, cancel: canceled };
          fn(event);
          assert.equal(event.cancel, true);
        }
      }
      if (!restore) health.currentValue = 7;
      return true;
    }
  };
  for (const t of [undefined, { ...dummy, isValid: false }, { ...dummy, typeId: 'minecraft:player' },
    { ...dummy, typeId: 'minecraft:cow' }]) assert.equal(sample(t, 10, 'none'), undefined);
  for (const n of [0, -1, NaN, Infinity]) assert.equal(sample(dummy, n, 'none'), undefined);
  assert.equal(calls, 0);
  const run = () => {
    const result = sample(dummy, 10, 'none');
    assert.equal(listeners.size, 0);
    return result;
  };
  assert.equal(run().estimate, 16);
  canceled = true;
  assert.equal(run().estimate, null);
  canceled = false;
  repetitions = 0;
  assert.equal(run().estimate, null);
  repetitions = 2;
  assert.equal(run().estimate, null);
  repetitions = 1;
  damage = 0;
  assert.equal(run().estimate, null);
  damage = 5;
  restore = false;
  assert.equal(run().estimate, null);
  fail = true;
  assert.throws(run, /fixture/);
  assert.equal(listeners.size, 0);
});

const observations = data.primary.filter(r => r[1] === 'row')
  .map(([, , group, id, kind, cause, initial, hits, events, end]) => ({
    group, id, kind, cause, initial, hits, events, end,
    before: events.filter(e => e[1] === 'before'),
    after: events.filter(e => e[1] === 'after'),
    died: events.some(e => e[1] === 'die')
  }));
const group = n => observations.filter(r => r.group === n);
const row = (n, kind, input) => group(n).find(r => r.kind === kind && r.hits[0][1] === input);
const near = (a, b) => assert.ok(Number.isFinite(a) && Math.abs(a - b) < 0.00001, a + ' vs ' + b);

test('the final world completed every group, with matching controls and no lost rows', () => {
  const started = data.primary.filter(r => r[1] === 'begin').map(r => r.slice(2));
  assert.deepEqual(started, data.primary.filter(r => r[1] === 'done').map(r => r.slice(2)));
  assert.ok(!data.primary.some(r => ['failed', 'padding'].includes(r[1])));
  assert.deepEqual(started.map(s => s[2]), [4, 72, 72, 24, 12, 24, 24, 24, 80, 216, 18]);
  for (const [n, , count] of started) assert.equal(group(n).length, count);
  assert.equal(observations.length, 570);
  assert.equal(new Set(observations.map(r => r.id)).size, observations.length);
  for (const { kind, initial, before, after, hits, end, died } of observations) {
    assert.equal(initial[0], kind === 'low' ? 8 : 20);
    assert.equal(initial[1], 20);
    assert.equal(initial[2], null);
    assert.equal(initial[3], kind === 'fifth' ? 4 : ['resist', 'both', 'armorres'].includes(kind) ? 1 : null);
    assert.equal(initial[4], ['absorb', 'both'].includes(kind) ? 0 : null);
    assert.ok(before.every(e => e[2]));
    assert.ok(after.every(e => !e[2]));
    assert.equal(died, hits.at(-1)[4][0] === 0);
    if (end === null) assert.ok(died);
    else assert.equal(end[0], hits.at(-1)[4][0]);
    assert.equal(hits[0][0], 0);
  }
  const gear = data.primary.filter(r => r[1] === 'gear');
  assert.deepEqual(gear.map(r => r[2]), ['iron', 'diamond', 'armorres']);
  assert.deepEqual(gear.map(r => r[3].length), [1, 4, 1]);
  for (const [, , kind, checks] of gear) {
    for (const [item, slot, count] of checks) {
      assert.ok(item.startsWith(kind === 'diamond' ? 'minecraft:diamond_' : 'minecraft:iron_'));
      assert.ok(slot.startsWith('slot.armor.'));
      assert.equal(count, 1);
    }
  }
});

test('each canceled sample restores the current HP, including negative provisional readings', () => {
  for (const r of group(2)) {
    const [offset, input, sample, result] = r.hits[0];
    assert.equal(offset, 0);
    assert.ok(sample);
    assert.deepEqual(r.end, r.initial);
    assert.equal(result.start, r.initial[0]);
    assert.equal(result.end, result.start);
    assert.equal(result.max, 20);
    assert.equal(result.priorCancel, r.kind === 'immune' ? null : false);
    assert.equal(result.applied, r.kind !== 'immune');
    assert.equal(r.events.length, r.kind === 'immune' ? 0 : 1);
    assert.equal(result.damage, r.before[0]?.[3] ?? null);
    if (result.damage > 0) near(result.estimate, result.start * input / result.damage);
    else assert.equal(result.estimate, null);
  }
  assert.equal(row(2, 'low', 10).before[0][4], -2);
  assert.equal(row(2, 'low', 10).hits[0][3].estimate, 8);
  assert.equal(row(2, 'cut', 3).hits[0][3].damage, 0);
  assert.equal(row(2, 'cut', 4).hits[0][3].estimate, 80);
  assert.equal(row(2, 'diamond', 20).hits[0][3].estimate, 50);
  assert.equal(row(2, 'immune', 10).hits[0][3].damage, null);
  assert.equal(row(2, 'fifth', 10).hits[0][3].damage, 0);
});

test('three fresh pairs per profile separate integer death edges from a ratio and repeated hits', () => {
  // Last live input, first lethal input, estimate from a canceled 10, actual hit count at 10 ticks.
  const samples = {
    bare: [19, 20, 20, 2], low: [7, 8, 8, 1], iron: [21, 22, 20 / 0.952, 3],
    diamond: [35, 36, 200 / 3, 7], resist: [33, 34, 200 / 6, 4], absorb: [23, 24, 20, 3],
    both: [39, 40, 200 / 6, 4], cut: [22, 23, 200 / 7, 3], half: [39, 40, 40, 4],
    armorres: [35, 36, 200 / 5.712, 4]
  };
  for (const [kind, [live, down, estimated, count]] of Object.entries(samples)) {
    const edge = group(3).filter(r => r.kind === kind);
    assert.deepEqual(edge.map(r => r.hits[0][1]), [live, down, live, down, live, down]);
    for (const r of edge) {
      assert.equal(r.hits.length, 1);
      assert.equal(r.hits[0][2], false);
      assert.equal(r.died, r.hits[0][1] === down);
    }
    near(row(2, kind, 10).hits[0][3].estimate, estimated);
    const repeated = row(5, kind, 10);
    assert.ok(repeated.died);
    assert.equal(repeated.hits.length, count);
    assert.deepEqual(repeated.hits.map(h => h[0]), Array.from({ length: count }, (_, i) => i * 10));
    assert.ok(repeated.hits.every(h => h[1] === 10 && h[2] === false));
  }
  for (const kind of ['immune', 'fifth']) {
    const trials = group(3).filter(r => r.kind === kind);
    assert.deepEqual(trials.map(r => r.hits[0][1]), [40, 256, 40, 256, 40, 256]);
    assert.ok(trials.every(r => !r.died && r.end[0] === 20));
    assert.equal(row(5, kind, 10).hits.length, 8);
    assert.ok(!row(5, kind, 10).died);
  }
  const absorb = row(5, 'absorb', 10);
  assert.deepEqual(absorb.hits.map(h => h[4][0]), [14, 4, 0]);
  assert.deepEqual(absorb.before[0].slice(3, 5), [10, 10]);
  assert.deepEqual(absorb.after[0].slice(3, 5), [10, 14]);
});

test('a canceled sample and a fresh control agree on the next actual hit in these trials', () => {
  for (const n of [4, 6, 7, 8]) for (const r of group(n).filter(r => r.hits.length === 2)) {
    const control = row(n === 6 ? 4 : n, r.kind, 10);
    assert.equal(control.hits.length, 1);
    assert.equal(r.hits[0][2], true);
    assert.equal(r.hits[1][0], n === 6 ? 0 : 1);
    assert.equal(r.cause, control.cause);
    assert.equal(r.died, control.died);
    assert.deepEqual(r.hits[0][4], control.initial);
    assert.deepEqual(r.hits[1].slice(1), control.hits[0].slice(1));
    assert.deepEqual(r.after.map(e => e.slice(1)), control.after.map(e => e.slice(1)));
  }
  for (const n of [4, 7]) {
    near(row(n, 'iron', 10).before[0][3], 9.52);
    near(row(n, 'diamond', 10).before[0][3], 3);
  }
  for (const kind of ['iron', 'diamond']) near(row(8, kind, 10).before[0][3], 10);
});

test('the prior subscriber can rewrite or pre-cancel the same event', () => {
  const [written, sampled, stopped, skipped] = group(1);
  assert.equal(written.after[0][3], 2);
  assert.equal(written.end[0], 18);
  assert.equal(sampled.hits[0][3].damage, 2);
  assert.equal(sampled.hits[0][3].estimate, 100);
  assert.equal(stopped.end[0], 20);
  assert.deepEqual(skipped.events[1].slice(3), ['cancel', 10, 10, true, 10, false]);
  assert.equal(skipped.hits[0][3].damage, 10);
  assert.equal(skipped.hits[0][3].priorCancel, true);
  assert.equal(skipped.hits[0][3].estimate, null);
  for (const r of [sampled, stopped, skipped]) {
    assert.equal(r.after.length, 0);
    assert.equal(r.end[0], 20);
  }
});

test('same target after a 5 point hit distinguishes the excess and full-damage windows', () => {
  const timing = group(9);
  const gaps = [...new Set(timing.map(r => r.hits[1][0]))];
  assert.deepEqual(gaps, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 19, 20, 21]);
  for (const r of timing) {
    const [gap, n, canceled, result] = r.hits[1];
    const excess = gap < 10 ? Math.max(0, n - 5) : n;
    assert.deepEqual(r.before.map(e => e[3]), excess ? [5, excess] : [5]);
    assert.equal(r.end[0], canceled ? 15 : 15 - excess);
    if (canceled) {
      assert.ok(result.applied);
      assert.equal(result.damage, excess || null);
      assert.equal(result.estimate, excess ? (gap < 10 ? 40 : 15) : null);
    } else assert.equal(result, true);
  }
});

test('pilot and final worlds agree across the two full damage sweeps', () => {
  const sweep = (records, groups) => records.filter(r => r[1] === 'row' && groups.includes(r[2]))
    .map(r => r.slice(4));
  const final = sweep(data.primary, [10, 11]);
  assert.equal(final.length, 234);
  assert.equal(final.filter(r => ['diamond', 'iron', 'armorres'].includes(r[0])).length, 72);
  assert.deepEqual(final, sweep(data.pilotA3, [6, 7]));
  const boards = records => records.filter(r => r[1] === 'board').map(r => r[2]);
  assert.deepEqual(boards(data.primary), boards(data.pilotB1));
  for (const board of boards(data.primary)) {
    assert.equal(board.length, 3);
    for (const [kind, guess, live, down] of board) {
      near(guess, row(2, kind, 10).hits[0][3].estimate);
      assert.equal(row(3, kind, live).died, false);
      assert.equal(row(3, kind, down).died, true);
    }
  }
});

test('the five original frames include live demo runs at both inputs', () => {
  const shots = readdirSync(gallery).sort();
  assert.deepEqual(shots, ['armor.png', 'boundary.png', 'demo.png', 'effects.png', 'low.png']);
  for (const file of shots) {
    const bytes = readFileSync(new URL(file, gallery));
    assert.equal(bytes.readUInt32BE(16), 1120);
    assert.equal(bytes.toString('ascii', 1, 4), 'PNG');
  }
});
