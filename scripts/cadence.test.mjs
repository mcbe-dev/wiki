import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { runInNewContext } from 'node:vm';
import { unzipSync } from 'fflate';
import { files, generate } from '../trials/addon-runtime/cadence.mjs';

const root = new URL('../', import.meta.url);
const read = name => readFileSync(new URL(name, root), 'utf8').replaceAll('\r', '');
const trial = 'trials/addon-runtime/';
const data = JSON.parse(read(trial + 'results/cadence.json'));
const gallery = new URL('static/img/design/addon-runtime/cadence/', root);
const rp = 'resource_packs/probe/', bp = 'behavior_packs/probe/';

test('the standalone Cadence archive has just its own actors, art and script', () => {
  const dir = mkdtempSync(join(tmpdir(), 'cadence-'));
  try {
    const path = join(dir, 'Cadence.mcaddon');
    generate(path, true);
    assert.throws(() => generate(path, true), { code: 'EEXIST' });
    const outer = unzipSync(readFileSync(path));
    const value = (pack, key) => JSON.parse(Buffer.from(pack[key]).toString());
    const b = unzipSync(outer['Cadence-BP.mcpack']), r = unzipSync(outer['Cadence-RP.mcpack']);
    const manifest = value(b, 'manifest.json');
    assert.equal(manifest.dependencies[0].uuid, value(r, 'manifest.json').header.uuid);
    assert.deepEqual(manifest.dependencies[1], { module_name: '@minecraft/server', version: '2.12.0' });
    assert.equal(manifest.modules[1].entry, 'scripts/cadence.js');
    assert.equal(Buffer.from(b[manifest.modules[1].entry]).toString().replaceAll('\r', ''), read(trial + 'cadence.js'));
    assert.ok(![...Object.keys(b), ...Object.keys(r)].some(k => /lab|shutter|mcfunction/.test(k)));
    for (const k of Object.keys(b).filter(k => k.startsWith('entities/'))) {
      const id = value(b, k)['minecraft:entity'].description.identifier;
      assert.ok(id.startsWith('aw:cadence_'));
      const visual = value(r, k.replace('entities/', 'entity/').replace('.json', '.entity.json'));
      assert.equal(visual['minecraft:client_entity'].description.identifier, id);
    }
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('both localized pages link the original PNG captures and share one example', () => {
  const images = readdirSync(gallery);
  assert.ok(images.length >= 2);
  for (const prefix of ['docs/', 'i18n/en/docusaurus-plugin-content-docs/current/']) {
    const text = read(prefix + 'scripting/events.mdx');
    assert.ok(text.includes('<Cadence />'));
    for (const file of images) {
      assert.ok(text.includes('/img/design/addon-runtime/cadence/' + file), file);
      const bytes = readFileSync(new URL(file, gallery));
      assert.equal(bytes.readUInt32BE(16), 1120);
      assert.equal(bytes.toString('ascii', 1, 4), 'PNG');
    }
  }
});

function unpack(rows) {
  const groups = {};
  for (const [, type, id, field, value] of rows) {
    if (type === 'begin') groups[id] = { name: field, lines: [], events: [] };
    if (type === 'frame') {
      const g = groups[id];
      for (const [index, parts] of value.entries()) {
        const [key, ref, kind] = parts;
        const line = { key, ref, kind, tick: field, index, frame: value, parts };
        g.lines.push(line);
        if (key === 'event') {
          assert.equal(ref, g.events.length + 1);
          g.events.push(line);
        }
      }
    }
    if (type === 'done') {
      assert.equal(groups[id].events.length, value);
      assert.equal(groups[id].name, field);
      groups[id].done = true;
    }
  }
  return Object.values(groups);
}
const all = [...unpack(data.primary), ...unpack(data.relay)];
const kinds = {
  lever: ['beforeUse', 'leverAction', 'afterUse'],
  break: ['beforeBreak', 'afterBreak'],
  place: ['afterPlace'],
  throw: ['beforeItem', 'ball', 'afterItem', 'wall'],
  tap: ['tap']
};
const tasks = ['cause', 'beforeHurt', 'echo', 'spawn', 'trigger', 'afterHurt', 'health'];
const automatic = ['interval', 'run', 'timer', 'instant'];
const get = (g, key) => g.lines.filter(l => l.key === key);

test('two independent worlds report complete groups, including repeated canceled input', () => {
  for (const [tag, rows] of Object.entries({ primary: data.primary, relay: data.relay })) {
    const names = [...Object.keys(kinds), 'cancel', ...automatic];
    if (tag === 'relay') names.push('relay');
    assert.deepEqual(unpack(rows).map(g => g.name).sort(), names.sort());
    assert.equal(rows.some(r => ['failed', 'guard'].includes(r[1])), false);
  }
  for (const g of all) {
    assert.ok(g.done);
    if (g.name === 'cancel') {
      assert.equal(g.events.filter(e => e.parts[4]).length, 8);
      assert.ok(g.events.every(e => e.kind === 'beforeUse' && e.parts[5] === true));
      assert.equal(get(g, 'deliver').length, 0);
      continue;
    }
    const desired = g.name === 'relay' ? [...kinds.lever, ...tasks] : kinds[g.name] ?? tasks;
    assert.deepEqual([...new Set(g.events.map(e => e.kind))].sort(), [...desired].sort());
    for (const kind of desired) assert.equal(g.events.filter(e => e.kind === kind).length, 8, g.name + ' ' + kind);
  }
});

test('pre-existing callbacks bracket real inputs differently from newly scheduled ones', () => {
  for (const g of all) for (const e of g.events) {
    const early = ['beforeUse', 'beforeBreak', 'beforeItem'].includes(e.kind);
    for (const key of ['A', 'B', 'C', 'loop']) {
      const positions = g.lines.filter(l => l.tick === e.tick && l.key === key);
      assert.equal(positions.length, 1);
      const later = early || (key === 'loop' && ['run', 'timer', 'interval'].includes(g.name)
        && ['cause', 'beforeHurt'].includes(e.kind));
      assert.equal(positions[0].index > e.index, later, g.name + ' ' + key + ' ' + e.kind);
    }
    const delay = Number(['cause', 'beforeHurt'].includes(e.kind));
    const expected = { promise: 0, run: delay, t0: 0, t1: 1, t2: 2, i0: 0, i1: 1,
      nested: delay + 1, inner0: delay, inner1: delay + 1 };
    for (const [key, delta] of Object.entries(expected)) {
      const hits = get(g, key).filter(l => l.ref === e.ref);
      assert.equal(hits.length, 1);
      assert.equal(hits[0].tick - e.tick, delta, g.name + ' ' + key + ' ' + e.kind);
      if (!delta) assert.ok(hits[0].index > e.index);
    }
  }
});

test('beforeHurt runs inside the pulse, while echo and after notifications follow return', () => {
  for (const g of all.filter(g => automatic.includes(g.name) || g.name === 'relay')) {
    assert.equal(get(g, 'returned').length, 8);
    for (const r of get(g, 'returned')) {
      const entries = g.events.filter(e => e.tick === r.tick && tasks.includes(e.kind));
      assert.deepEqual(entries.map(e => e.kind), tasks);
      assert.deepEqual(entries.map(e => e.parts[3]), [0, 1, 0, 0, 0, 0, 0]);
      assert.ok(entries[1].index < r.index && r.index < entries[2].index);
      assert.equal(entries[0].parts[4], r.ref);
      assert.equal(entries[2].parts[4], r.ref);
      assert.deepEqual(entries.at(-1).parts.slice(4), [40, 39]);
    }
  }
});

test('lever action starts three interval series and a second wave in the same tick', () => {
  const g = all.find(g => g.name === 'relay');
  assert.equal(get(g, 'series').length, 72);
  for (const [i, e] of g.events.filter(e => e.kind === 'leverAction').entries()) {
    assert.deepEqual(g.events.filter(l => l.tick === e.tick).map(l => l.kind), [...kinds.lever, ...tasks]);
    const run = get(g, 'run').find(l => l.ref === e.ref);
    assert.ok(run.index < g.events.find(l => l.tick === e.tick && l.kind === 'cause').index);
    for (const [delay, expected] of [[0, [0, 1, 2]], [1, [1, 2, 3]], [2, [2, 4, 6]]]) {
      const series = get(g, 'series').filter(l => l.ref === delay && l.kind === i);
      assert.deepEqual(series.map(l => l.parts[3]), [1, 2, 3]);
      assert.deepEqual(series.map(l => l.tick - e.tick), expected);
    }
  }
});

test('two signals yield a single later delivery and reentry waits for a later tick', () => {
  for (const g of all.filter(g => ['lever', 'relay'].includes(g.name))) {
    const rows = get(g, 'deliver');
    const lever = rows.filter(l => l.ref === 'lever');
    assert.equal(rows.length, 9);
    assert.equal(lever.length, 8);
    for (const row of rows) assert.equal(row.tick - row.parts[3], 1);
    assert.equal(rows[1].ref, 'follow');
    assert.equal(rows[1].tick - rows[0].tick, 1);
    for (const row of lever) {
      assert.equal(row.kind, 2);
      assert.deepEqual(g.events.filter(e => e.tick === row.parts[3]).map(e => e.kind).slice(0, 3), kinds.lever);
    }
  }
});

test('shared queue handles late drains, multiple keys, same-tick callbacks and reentry', () => {
  const src = read(trial + 'cadence-queue.js');
  assert.ok(read('src/examples/Cadence.mdx').includes(src.trim()));
  const create = runInNewContext(src.replace('export ', '') + '\nnextTickBatch');
  const pending = new Map(), results = [];
  let token = 0;
  const mock = {
    currentTick: 11,
    runInterval(f, n) { assert.equal(n, 1); pending.set(token, f); return token++; },
    clearRun(key) { assert.equal(pending.delete(key), true); }
  };
  const drain = tick => { mock.currentTick = tick; for (const f of [...pending.values()]) f(); };
  const enqueue = create(mock, (...values) => {
    results.push(values);
    if (values[1] === 'b') enqueue('key', 'reenter');
  });
  enqueue('key', 'a');
  drain(11);
  enqueue('key', 'b');
  enqueue('other', 'c');
  assert.equal(pending.size, 1);
  assert.equal(results.length, 0);
  mock.currentTick = 12;
  enqueue('key', 'd');
  drain(16);
  drain(16);
  assert.deepEqual(results, [['key', 'b', 2, 11], ['other', 'c', 1, 11], ['key', 'd', 1, 12]]);
  drain(17);
  assert.deepEqual(results.at(-1), ['key', 'reenter', 1, 16]);
  assert.equal(pending.size, 0);
  enqueue('key', 'final');
  drain(18);
  assert.deepEqual(results.at(-1), ['key', 'final', 1, 17]);
  assert.equal(pending.size, 0);
});

test('the shipped lever demo uses the measured queue and only player-local feedback', () => {
  const demo = files(true), lab = files();
  assert.deepEqual(demo[bp + 'scripts/cadence-queue.js'], lab[bp + 'scripts/cadence-queue.js']);
  assert.ok(!Object.keys(demo).some(key => key.startsWith(bp + 'entities/')));
  assert.doesNotMatch(read(trial + 'cadence.js'), /runCommand|setType|applyDamage|spawnEntity|setPermutation/);
  for (const state of ['on', 'off']) {
    const data = JSON.parse(demo[rp + 'particles/cadence_' + state + '.particle.json']);
    assert.equal(data.particle_effect.description.identifier, 'aw:cadence_' + state);
    const texture = data.particle_effect.description.basic_render_parameters.texture;
    assert.ok(demo[rp + texture + '.png']);
  }
});

test('demo activation expires, clear suppresses pending work and players remain separate', () => {
  const event = () => ({ subscribe(f) { this.fire = f; } });
  const system = {
    currentTick: 10,
    afterEvents: { scriptEventReceive: event() },
    runInterval(f) { this.timer = f; return 7; },
    clearRun(id) { assert.equal(id, 7); this.timer = undefined; },
    runTimeout(f, n) { assert.equal(n, 1200); this.expire = f; }
  };
  const block = { typeId: 'minecraft:lever', location: { x: 1, y: 2, z: 3 },
    dimension: { id: 'overworld' }, permutation: { getState: () => false } };
  const after = { playerInteractWithBlock: event(), leverAction: event() };
  class Player {
    constructor(id) {
      this.id = id;
      this.isValid = true;
      this.dimension = { id: 'overworld', getBlock: () => block };
      this.messages = [];
      this.particles = [];
      this.onScreenDisplay = { setActionBar: m => this.messages.push(m) };
    }
    spawnParticle(id) { this.particles.push(id); }
  }
  const src = read(trial + 'cadence-queue.js').replace('export ', '') +
    read(trial + 'cadence.js').replace(/^import .*$/gm, '');
  runInNewContext(src, { system, Player, world: { afterEvents: after } });
  const a = new Player('a'), b = new Player('b');
  const send = (sourceEntity, message) => system.afterEvents.scriptEventReceive.fire({
    sourceEntity, message, id: 'aw:cadence'
  });
  const toggle = player => {
    after.leverAction.fire({ player, block });
    after.playerInteractWithBlock.fire({ player, block });
  };
  toggle(a);
  assert.equal(system.timer, undefined);
  send(a, 'start');
  const old = system.expire;
  send(a, 'start');
  const expire = system.expire;
  old();
  send(b, 'start');
  toggle(a);
  toggle(b);
  send(b, 'clear');
  system.currentTick++;
  system.timer();
  assert.equal(b.particles.length, 0);
  assert.equal(a.particles.length, 24);
  assert.ok(a.particles.every(id => id === 'aw:cadence_off'));
  assert.ok(a.messages.at(-1).includes('2 signals'));
  assert.equal(system.timer, undefined);
  expire();
  toggle(a);
  assert.equal(system.timer, undefined);
  send(b, 'start');
  toggle(b);
  b.dimension.getBlock = () => { throw Error('unloaded'); };
  system.currentTick++;
  system.timer();
  assert.equal(b.particles.length, 0);
  assert.equal(system.timer, undefined);
});
