import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { runInNewContext } from 'node:vm';
import { unzipSync } from 'fflate';
import { build, hud } from '../trials/addon-runtime/night-ferry.mjs';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8').replaceAll('\r\n', '\n');
const script = read('trials/addon-runtime/night-ferry.js');
const result = JSON.parse(read('trials/addon-runtime/results/night-ferry.json'));
const { initial, blank, reset } = result;
const at = (rows, detail) => rows.find(r => r.detail === detail);
const picks = (rows, phase) => rows.filter(r => r.phase === phase);
const normal = '11111111111';
const prior = '01101011111';

test('Ferry ships only the paired packs, without the permission override commands', t => {
  const temp = mkdtempSync(join(tmpdir(), 'night-ferry-'));
  t.after(() => rmSync(temp, { recursive: true, force: true }));
  const dir = join(temp, 'output');
  build(dir);
  assert.throws(() => build(dir), { code: 'EEXIST' });
  const archive = unzipSync(readFileSync(join(dir, 'NightFerry.mcaddon')));
  const contents = key => Buffer.from(archive[key]).toString();
  assert.equal(contents('FerryBP/scripts/night-ferry.js'), script);
  assert.doesNotMatch(contents('FerryBP/scripts/main.js') + script, /aw:deck|normal|AW-FERRY/);
  for (const [key, ids] of Object.entries(result.active)) {
    const bp = join(dir, key, 'behavior_packs', key);
    const rp = join(dir, key, 'resource_packs', key);
    const [behavior, resource] = [bp, rp].map(p => JSON.parse(readFileSync(join(p, 'manifest.json'))));
    assert.deepEqual([behavior.header.uuid, resource.header.uuid], ids);
    assert.deepEqual(behavior.dependencies, [
      { module_name: '@minecraft/server', version: result.server },
      { module_name: '@minecraft/server-ui', version: result.serverUi },
      { uuid: resource.header.uuid, version: resource.header.version },
    ]);
    for (const [file, bytes] of Object.entries(archive)) {
      if (key === 'decklab' && (file.endsWith('manifest.json') || file.endsWith('main.js'))) continue;
      const [folder, ...parts] = file.split('/');
      assert.deepEqual(readFileSync(join(folder === 'FerryBP' ? bp : rp, ...parts)), Buffer.from(bytes));
    }
  }
  const shared = read('src/examples/FerryPermissions.mdx').split('export const marker')[1].split('\n```')[0];
  assert.equal(shared, script.split('export const marker')[1].split('/** @param {Trace}')[0].trimEnd());
});

test('Arrival, wait and departure run on the HUD before the 80-tick form', () => {
  const { arrive, moored, sail } = hud()['ui/night_ferry.json'];
  assert.deepEqual([arrive.next, moored.next, sail.destroy_at_end],
    ['@night_ferry.moored', '@night_ferry.sail', 'hud_title_text']);
  assert.deepEqual([arrive.from, arrive.to, sail.to], [[155, 0], [0, 0], [-155, 0]]);
  assert.deepEqual(result.images.filter(x => x.run === 'blank' && x.cabin).map(x => x.cabin),
    [[655, 447, 1128, 256], [396, 447, 1128, 256]]);
  for (const { img } of result.images) {
    const data = readFileSync(new URL('../static/img/design/addon-runtime/night-ferry-' + img + '.jpg', import.meta.url));
    assert.equal(data.readUInt16BE(0), 0xffd8);
    assert.equal(data.readUInt16BE(data.length - 2), 0xffd9);
  }
  for (const rows of [initial, blank, reset]) {
    for (const choice of picks(rows, 'choice')) {
      const start = rows.findLast(r => r.phase === 'locked' && r.tick < choice.tick);
      const short = rows.find(r => r.detail === 'short' && r.tick === start.tick);
      assert.equal(choice.tick - start.tick, short ? 15 : 80);
    }
  }
});

test('Prior flags survive dismissing the form and UserBusy in the same session', () => {
  for (const rows of [initial, blank, reset]) {
    assert.equal(at(rows, 'prior').bits, prior);
    assert.equal(at(rows, 'UserClosed').bits, prior);
    assert.equal(at(rows, 'UserClosed').mask, null);
    assert.deepEqual(at(rows, 'left-prior-pre').xyz, at(rows, 'left-prior-post').xyz);
    assert.deepEqual(at(rows, 'fwd-prior-pre').angles, at(rows, 'fwd-prior-post').angles);
    assert.ok(at(rows, 'fwd-prior-post').xyz[2] > at(rows, 'fwd-prior-pre').xyz[2]);
    assert.ok(picks(rows, 'duplicate').length >= 1);
    assert.equal(picks(rows, 'cleanup-error').length, 0);
    assert.ok(picks(rows, 'end').every(r => r.mask === null));
  }
  assert.equal(at(reset, 'UserBusy').bits, prior);
  for (const rows of [initial, reset]) {
    for (const [label, flags] of [['group', '11111110111'], ['lateral', '11111111011']]) {
      const before = at(rows, label + '-pre'), after = at(rows, label + '-post');
      assert.equal(after.bits, flags);
      assert.deepEqual(after.xyz, before.xyz);
      assert.notDeepEqual(after.angles, before.angles);
    }
  }
});

test('Jump input survives a denied Jump permission, without the vertical displacement', () => {
  for (const rows of [blank, reset]) {
    assert.ok(at(rows, 'free-jump-mid').xyz[1] > -60);
    assert.ok(at(rows, 'after-jump-mid').xyz[1] > -60);
    const first = at(rows, 'held-jump-pre'), last = at(rows, 'held-jump-post');
    const events = picks(rows, 'input').filter(r => r.tick >= first.tick && r.tick <= last.tick);
    assert.deepEqual(events.map(r => r.detail), ['Jump-Pressed', 'Jump-Released']);
    assert.ok([first, ...events, at(rows, 'held-jump-mid'), last].every(r => r.xyz[1] === -60 && r.mask === 63));
  }
  assert.deepEqual(at(initial, 'free-post').xyz, [-0.578, -60, 3.07]);
  assert.deepEqual(at(initial, 'released-post').xyz, at(initial, 'free-post').xyz);
  assert.deepEqual(at(initial, 'locked-post').xyz, at(initial, 'locked-pre').xyz);
  assert.deepEqual(at(initial, 'locked-post').angles, [0, 0]);
  assert.deepEqual(at(reset, 'free-post').xyz, at(reset, 'free-pre').xyz);
  assert.deepEqual(at(reset, 'free-repeat-post').xyz, [-0.578, -60, 3.071]);
  assert.deepEqual(at(reset, 'held-repeat-post').xyz, [0.5, -60, 0.5]);
  assert.deepEqual(at(reset, 'released-repeat-post').xyz, at(reset, 'free-repeat-post').xyz);
});

test('Rejoin clears the saved mask after permissions were already enabled. Late replies do nothing', () => {
  for (const rows of [initial, blank, reset]) {
    const stale = picks(rows, 'before-spawn').find(r => r.mask === 22);
    assert.equal(stale.bits, normal);
    const restored = picks(rows, 'recovered').find(r => r.tick === stale.tick);
    assert.deepEqual([restored.bits, restored.mask], [normal, null]);
    assert.equal(at(rows, 'timeout').tick - at(rows, 'short').tick, 120);
    assert.equal(at(rows, 'timeout').bits, normal);
    const late = picks(rows, 'late')[0];
    assert.ok(late.tick > at(rows, 'timeout').tick);
    assert.equal(rows.filter(r => r.phase === 'end' && r.tick === late.tick).length, 0);
  }
  assert.equal(at(initial, 'choice-returned').mask, null);
});

test('The six field updates match both starter captures and the normal title follows a reset', () => {
  const { blankStarter, resetStarter, blankLab, resetTitles } = result.packets;
  const masks = result.controls.slice(0, 6).map((_, i) => 1 << [1, 9, 10, 11, 12, 6][i]);
  let bits = 0;
  const locks = [...masks, ...masks].map(m => (bits ^= m));
  assert.deepEqual(blankStarter, Array(3).fill(locks).flat());
  assert.deepEqual(resetStarter, Array(4).fill(locks).flat());
  assert.deepEqual(blankLab.slice(14, 21), [2114, 2626, 3650, 7746, 7234, 6210, 2114]);
  for (const i of resetTitles.keys()) {
    if (resetTitles[i][2] !== 0) continue;
    if (resetTitles[i][3] === 1) {
      assert.deepEqual(resetTitles.slice(i, i + 6).map(r => r[0]), [5, 3, 2, 1, 4, 2]);
      assert.equal(resetTitles[i + 5][1], 'Welcome back');
    }
  }
});

function simulate() {
  const signals = {};
  const on = key => ({ subscribe(fn) { signals[key] = fn; } });
  const timers = new Map(), players = [], records = [], pending = [];
  class ActionFormData {
    title() { return this; }
    body() { return this; }
    button() { return this; }
    show() { return new Promise(resolve => pending.push(resolve)); }
  }
  let serial = 0;
  const api = {
    Input: Object.fromEntries(result.controls.map(k => [k, k])),
    InputButton: { Sneak: 'Sneak' }, ButtonState: { Pressed: 'Pressed' }, ActionFormData,
    world: {
      getAllPlayers: () => players,
      afterEvents: { playerButtonInput: on('input'), playerSpawn: on('spawn'), playerLeave: on('leave') },
    },
    system: {
      afterEvents: { scriptEventReceive: on('event') },
      clearRun: n => timers.delete(n),
      runTimeout(fn, delay) { timers.set(++serial, { fn, delay }); return serial; },
      runInterval(fn) { signals.retry = fn; },
    },
  };
  const install = runInNewContext(script.replace(/^import .*$/gm, '').replace(/^export /gm, '') + '\ninstall', api);
  const { open, cancel } = install((_p, phase, reason) => records.push([phase, reason]));
  function add(id, off = []) {
    const flags = new Set(off);
    const p = {
      id, flags, isValid: true, marker: undefined,
      getDynamicProperty() { return this.marker; },
      setDynamicProperty(_, value) { this.marker = value; },
      inputPermissions: {
        isPermissionCategoryEnabled: k => !flags.has(k),
        setPermissionCategory(k, value) { if (value) flags.delete(k); else flags.add(k); },
      },
      runCommand: v => assert.equal(v, 'title @s reset'),
      onScreenDisplay: { setTitle() {}, setActionBar() {} },
    };
    players.push(p);
    return p;
  }
  return { open, cancel, add, signals, records, pending, fire: ms => [...timers.values()].find(t => t.delay === ms).fn() };
}

test('Mocked delayed response cannot finish another visit, even for the same ID', async () => {
  const sim = simulate();
  const a = sim.add('a', ['Camera', 'MoveLeft', 'Jump']), b = sim.add('b');
  sim.open(a);
  sim.open(a);
  sim.fire(80);
  sim.fire(1200);
  assert.equal(a.marker, undefined);
  sim.open(a);
  sim.open(b);
  sim.pending.shift()({ selection: 1 });
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(sim.records.at(-1), ['late', undefined]);
  assert.equal(a.marker, 22);
  assert.equal(b.marker, 63);
  sim.cancel(a);
  assert.deepEqual([...a.flags], ['Camera', 'MoveLeft', 'Jump']);
  assert.equal(b.flags.size, 6);
  sim.signals.leave({ playerId: 'b' });
  assert.equal(b.marker, 63);
  sim.signals.spawn({ player: b });
  assert.equal(b.flags.size, 0);
  assert.equal(b.marker, undefined);
});

test('Mocked restoration failure leaves the marker for a retry', () => {
  const sim = simulate(), p = sim.add('p', ['Movement']);
  sim.open(p);
  const setter = p.inputPermissions.setPermissionCategory;
  p.inputPermissions.setPermissionCategory = () => { throw Error('temporary'); };
  sim.cancel(p);
  assert.equal(p.marker, 63);
  p.inputPermissions.setPermissionCategory = setter;
  sim.signals.retry();
  assert.equal(p.marker, undefined);
  assert.deepEqual([...p.flags], ['Movement']);
});
