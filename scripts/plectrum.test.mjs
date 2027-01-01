import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';
import { unzipSync } from 'fflate';
import { build, packs } from '../trials/addon-runtime/plectrum.mjs';

const read = path => readFileSync(new URL('../' + path, import.meta.url));
const source = path => read(path).toString().replaceAll('\r', '').trimEnd();
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const run = JSON.parse(read('trials/addon-runtime/results/plectrum.json'));
const log = run.contentLog.map(row => JSON.parse(row.split('AW-PLECTRUM ')[1]));
const find = tag => run.observations.find(x => x.tag === tag);
const incoming = (tag, type) => find(tag).packets.filter(p => p[2] === 'in' && p[3] === type).map(p => p[4]);
const sounds = tag => incoming(tag, 'PlaySound');
const peak = tag => find(tag).meter.max;
const reference = { name: 'note.pling', volume: 0.25, pitch: 1.3, loops: 0 };
const demo = source('trials/addon-runtime/plectrum-main.js');
const cue = source('trials/addon-runtime/plectrum.js');

test('The downloadable BP is the guarded pack, with no probe, RP, inventory edits or experiments', () => {
  const root = mkdtempSync(join(tmpdir(), 'plectrum-'));
  try {
    const out = join(root, 'out');
    build(out);
    assert.throws(() => build(out), { code: 'EEXIST' });
    const files = unzipSync(readFileSync(join(out, 'Plectrum.mcpack')));
    assert.deepEqual(Object.keys(files).sort(), Object.keys(run.released).sort());
    for (const [key, bytes] of Object.entries(files)) {
      assert.deepEqual(Buffer.from(bytes), readFileSync(join(out, 'chord', 'behavior_packs', 'chord', key)));
      assert.equal(sha(key.endsWith('.js') ? Buffer.from(bytes).toString().replaceAll('\r', '') : bytes), run.released[key]);
    }
    const base = JSON.parse(Buffer.from(files['manifest.json']));
    assert.deepEqual(base.dependencies, [{ module_name: '@minecraft/server', version: '2.12.0' }]);
    assert.notEqual(JSON.parse(packs('pluck')['manifest.json']).header.uuid, base.header.uuid);
    assert.deepEqual(packs('pluck')['scripts/plectrum.js'], packs('chord')['scripts/plectrum.js']);
    assert.doesNotMatch(demo + cue, /runCommand|Inventory|setItem|scriptEvent|console\.|setActionBar/);
    assert.equal(run.discovered.filter(s => s.includes(base.header.uuid)).length, 2);
    assert.deepEqual(incoming('demo-fresh', 'ResourcePackStack'), [{ experiments: [] }]);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('The one-file article matches the shipped code and gates each player independently', () => {
  const inline = source('src/examples/Plectrum.mdx').split('\n').slice(1, -1).join('\n');
  const expected = demo.replace("import { playMaceCue } from './plectrum.js';",
    '\n' + cue.slice(cue.indexOf('function playMaceCue')));
  assert.equal(inline, expected);
  const events = {};
  const afterEvents = Object.fromEntries(
    ['playerSpawn', 'playerLeave', 'playerHotbarSelectedSlotChange'].map(name => [
      name, { subscribe(fn) { events[name] = fn; } },
    ]));
  runInNewContext(inline.split('\n').slice(1).join('\n'), { world: { afterEvents } });
  const calls = [];
  const make = id => ({ id, playSound(name, { volume, pitch }) { calls.push([id, name, volume, pitch]); } });
  const a = make('a'), b = make('b');
  const select = (player, itemStack) => events.playerHotbarSelectedSlotChange({ player, itemStack });
  const mace = { typeId: 'minecraft:mace' };
  select(a, mace);
  events.playerSpawn({ player: a });
  select(b, mace);
  select(a, undefined);
  select(a, { typeId: 'minecraft:stick' });
  assert.deepEqual(calls, []);
  select(a, mace);
  events.playerSpawn({ player: b });
  events.playerLeave({ playerId: 'a' });
  select(a, mace);
  select(b, mace);
  assert.deepEqual(calls, [['a', 'note.pling', 0.25, 1.3], ['b', 'note.pling', 0.25, 1.3]]);
});

test('An occupied selected slot can change without a selection callback', () => {
  const contents = log.filter(row => row.kind === 'contents' && row.tick < 30517);
  assert.deepEqual(contents.map(x => [x.slot, x.after, x.changes]), [
    [0, 'minecraft:mace', 0], [0, null, 0], [1, 'minecraft:mace', 0],
    [2, 'minecraft:mace', 0], [3, 'minecraft:stick', 0],
  ]);
  for (const tag of ['fill', 'vacate']) {
    assert.deepEqual(incoming(tag, 'PlayerHotBar'), [{ slot: 0, select: false }]);
    assert.equal(sounds(tag).length, 0);
    assert.equal(peak(tag), 0);
  }
  const slots = find('fourth').inventory.at(-1)[1];
  assert.notEqual(slots[1][0], slots[2][0]);
  assert.equal(slots[1][1], slots[2][1]);
});

test('Selection, reselection, wheel and a burst agree with the event and packet traces', () => {
  const slots = log.filter(row => row.kind === 'slot' && row.tick < 31900);
  assert.deepEqual(slots.map(row => row.next), [1, 2, 3, 1, 0, 1, 0, 1, 2, 1, 0, 2]);
  assert.ok(slots.every(row => row.item === row.held && row.next === row.selected));
  assert.equal(slots.at(-1).cues, 8);
  for (const tag of ['first', 'another', 'from-stick', 'wheel-in', 'to-first',
    'demo-first', 'demo-another', 'demo-wheel', 'demo-back']) {
    assert.deepEqual(sounds(tag), [reference]);
    assert.equal(peak(tag), peak('ref1'));
  }
  for (const tag of ['repeat', 'same-after', 'stick', 'empty', 'wheel-out',
    'demo-repeat', 'demo-stick', 'demo-empty', 'demo-out']) {
    assert.deepEqual(sounds(tag), []);
    assert.equal(peak(tag), 0);
  }
  assert.equal(incoming('repeat', 'MobEquipment').length, 0);
  assert.deepEqual(incoming('burst', 'MobEquipment').map(x => x.slot), [1, 2, 1, 0, 2]);
  assert.deepEqual(sounds('burst'), Array(4).fill(reference));
  assert.ok(peak('burst') > 0);
});

test('An instance and a packet can coexist with a zero output peak', () => {
  const controls = log.filter(x => x.kind === 'control');
  assert.ok(controls.every(c => c.received.recipient && c.received.sound === c.name));
  assert.deepEqual(controls.map(c => c.message), ['reference', 'reference', 'muted', 'missing']);
  assert.deepEqual(sounds('ref1'), [reference]);
  assert.ok(peak('ref1') > 0);
  assert.deepEqual(sounds('muted'), [{ ...reference, volume: 0 }]);
  assert.deepEqual(sounds('missing'), [{ ...reference, name: 'aw.plectrum.absent' }]);
  for (const tag of ['muted', 'missing', 'read']) assert.equal(peak(tag), 0);
  assert.ok(find('reference').meter.exclude);
});

test('A saved third slot can trigger a pre-spawn cue, which the entry guard suppresses', () => {
  const spawns = log.filter(x => x.kind === 'spawn');
  assert.deepEqual(spawns.map(x => [x.selected, x.held, x.cues]),
    [[0, null, 0], [2, 'minecraft:mace', 1], [2, 'minecraft:mace', 1], [0, 'minecraft:mace', 0]]);
  for (const row of spawns.slice(1, 3)) {
    const prev = log.filter(x => x.kind === 'slot' && x.tick < row.tick).at(-1);
    assert.equal(prev.old, 0);
    assert.equal(prev.next, 2);
    assert.ok(row.tick - prev.tick <= 8);
  }
  for (const tag of ['return-third', 'again-third', 'demo-return']) {
    assert.deepEqual(incoming(tag, 'PlayerHotBar'), [{ slot: 2, select: true }]);
    assert.equal(sounds(tag).length, tag === 'demo-return' ? 0 : 1);
  }
  assert.equal(sounds('return-first').length, 0);
  assert.equal(peak('return-first'), peak('again-third'));
  for (const tag of ['clean-lab', 'clean-pack']) assert.ok(find(tag).inventory.at(-1)[1].every(x => !x[2]));
});

test('The measurement windows and packet numbers are bounded and the original JPEGs match', () => {
  assert.equal(new Set(run.observations.map(x => x.tag)).size, 41);
  assert.equal(Object.keys(run.photos).length, 30);
  for (const { tag, packets, range, meter, photo, events } of run.observations) {
    assert.ok(packets.every(p => p[0] >= range[0] && p[0] <= range[1]));
    if (meter) {
      assert.ok(meter.sparse.every(([i, v]) => i >= 0 && i < meter.bins && (v === null || v > 0 && v <= 1)));
      assert.equal(meter.max, Math.max(0, ...meter.sparse.map(x => x[1])));
      if (!meter.exclude) assert.ok(events.every(([, start, end]) => start >= 0 && end >= start && end < 20 * meter.bins));
    }
    if (photo) assert.equal(sha(read('static/img/design/addon-runtime/plectrum-' + tag + '.jpg')), run.photos[photo]);
  }
});
