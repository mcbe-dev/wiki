import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { unzipSync } from 'fflate';
import { fuseFiles, writeFuse } from '../trials/addon-runtime/fuse.mjs';
const read = (f) => readFileSync(new URL('../' + f, import.meta.url));
const raw = JSON.parse(read('trials/addon-runtime/results/fuse.json'));
const bp = 'behavior_packs/fuse/',
  rp = 'resource_packs/fuse/';
function batch(rows, mode, index = 0) {
  const a = rows.filter((r) => r.op === 'fire' && r.mode === mode)[index];
  const start = rows.indexOf(a);
  assert.ok(start >= 0);
  const end = rows.findIndex((r, i) => i > start && ['clear', 'fire', 'boot'].includes(r.op));
  const data = rows.slice(start, end < 0 ? undefined : end);
  const row = (dt, kind = 'bare') =>
    data.find((r) => r.op === 'sample' && r.dt === dt).states.find((s) => s[0] === kind);
  const gone = (kind) => data.find((r) => r.op === 'gone' && r.k === kind)?.t - a.t;
  return { row, gone, data, start: a.t };
}
test('Fuse pilot and lab differ only in the clock, demo only supplies the guided entity', () => {
  const pilot = fuseFiles('pilot'),
    lab = fuseFiles('lab'),
    demo = fuseFiles();
  assert.equal(pilot.size, lab.size);
  assert.equal([...lab.keys()].filter((k) => k.startsWith(bp + 'entities/')).length, 8);
  for (const [k, b] of lab) {
    if (k === bp + 'scripts/travel.js')
      assert.equal(
        b.toString().replaceAll('system.currentTick', 'world.getAbsoluteTime()'),
        pilot.get(k).toString(),
      );
    else assert.deepEqual(b, pilot.get(k));
  }
  assert.deepEqual(
    [...demo.keys()].filter((k) => k.startsWith(bp + 'entities/')),
    [bp + 'entities/guided.json'],
  );
  const guided = JSON.parse(demo.get(bp + 'entities/guided.json'))['minecraft:entity'];
  assert.deepEqual(guided.components['minecraft:transient'], {});
  assert.deepEqual(guided.components['minecraft:timer'].time, { min: 6, max: 6 });
  assert.deepEqual(guided.components['minecraft:projectile'].on_hit, { remove_on_hit: {} });
  assert.ok(
    !demo
      .get(bp + 'scripts/main.js')
      .toString()
      .includes('getEntities('),
  );
  const manifest = JSON.parse(demo.get(bp + 'manifest.json'));
  assert.equal(manifest.dependencies[0].version, '2.12.0');
  assert.equal(manifest.dependencies[1].uuid, JSON.parse(demo.get(rp + 'manifest.json')).header.uuid);
  const dir = mkdtempSync(join(tmpdir(), 'comet-'));
  try {
    const path = join(dir, 'demo.mcaddon');
    assert.throws(() => writeFuse(path, 'lab'));
    assert.throws(() => writeFuse(path, 'pilot'));
    writeFuse(path);
    assert.throws(() => writeFuse(path));
    const contents = unzipSync(readFileSync(path));
    assert.equal(Object.keys(contents).length, demo.size - 2);
    for (const [key, bytes] of demo)
      if (key.includes('/'))
        assert.deepEqual(Buffer.from(contents[key.replace(bp, 'FuseBP/').replace(rp, 'FuseRP/')]), bytes);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
test('Fuse shared decision covers the distance boundary, tick limit, rollback and dimension changes', async () => {
  const source = read('trials/addon-runtime/fuse-core.js')
    .toString()
    .split('export function track')[0]
    .split('export function decision')[1];
  const fn = 'export function decision' + source;
  assert.equal(
    read('src/examples/Fuse.mdx')
      .toString()
      .split(/\x60{3}(?:js)?/)[1]
      .replace(/\s/g, ''),
    fn.replace(/\s/g, ''),
  );
  const { decision } = await import('data:text/javascript;base64,' + Buffer.from(fn).toString('base64'));
  const c = { x: 3, y: -55, z: 7, dimension: 'overworld', life: 80, range: 24, start: 40 };
  assert.equal(decision(c, 'overworld', { ...c, y: -31.001 }, 119), undefined);
  assert.equal(decision(c, 'overworld', { ...c, y: -31 }, 119), 'range');
  assert.equal(decision(c, 'overworld', { ...c, z: -17 }, 41), 'range');
  assert.equal(decision(c, 'overworld', c, 120), 'time');
  assert.equal(decision(c, 'overworld', c, 39), 'time');
  assert.equal(decision(c, 'the_end', c, 40), 'dimension');
});
test('Fuse false chunk probes occur in both rising and stalled records', () => {
  for (const rows of [raw.pilot, raw.lab, raw.selectors]) {
    assert.ok(!rows.some((r) => r.op === 'error'));
    const sky = batch(rows, 'sky'),
      lane = batch(rows, 'lane');
    for (const k of ['bare', 'short', 'keep']) {
      assert.equal(sky.row(125, k)[4][0][1], 319);
      assert.equal(sky.row(125, k)[4][2], true);
      for (const [t, y] of [
        [128, 328],
        [400, 1144],
      ]) {
        const s = sky.row(t, k);
        assert.deepEqual(s.slice(1, 4), [true, true, true]);
        assert.equal(s[4][2], false);
        assert.equal(s[4][0][1], y);
      }
    }
    for (const k of ['bare', 'short', 'keep', 'clock', 'both'])
      for (const t of [50, 80, 400]) {
        const s = lane.row(t, k);
        assert.deepEqual(s.slice(1, 4), [true, true, true]);
        assert.deepEqual([s[4][0][2], s[4][1][2], s[4][2]], [80.5, 1.5, false]);
      }
    for (const k of ['guard', 'guided']) {
      assert.equal(sky.gone(k), 8);
      assert.equal(lane.gone(k), 16);
    }
  }
  const lane = batch(raw.lab, 'lane'),
    manual = lane.data.filter((x) => x.key === 'manual');
  assert.deepEqual(
    manual.map((q) => [q.t - lane.start, q.states[0][4][0][2]]),
    [
      [1017, 80.5],
      [1143, 160],
    ],
  );
  for (const k of ['clock', 'both']) assert.equal(lane.gone(k), 1049);
  assert.deepEqual(
    batch(raw.selectors, 'sky')
      .data.filter((x) => x.op === 'show')
      .map((q) => q.list[0][1][0][1]),
    [511, 1267],
  );
});
test('Fuse elapsed ticks expire while away and with daylight disabled', () => {
  const frozen = batch(raw.pilot, 'low');
  assert.equal(frozen.gone('guard'), 481);
  assert.equal(frozen.gone('guided'), 121);
  assert.ok(frozen.data.filter((q) => q.op === 'sample').every((q) => q.at === 30000));
  for (const [rows, n] of [
    [raw.pilot, 1],
    [raw.lab, 0],
  ]) {
    const low = batch(rows, 'low', n),
      away = batch(rows, 'away');
    for (const k of ['guard', 'guided']) {
      assert.equal(low.gone(k), 80);
      assert.equal(away.gone(k), 80);
      assert.equal(away.row(79, k)[4][2], false);
      assert.equal(away.row(80, k)[1], false);
    }
    for (const k of ['clock', 'both']) {
      assert.equal(low.gone(k), 61);
      assert.equal(away.gone(k), 242);
    }
    assert.equal(away.data.find((x) => x.op === 'home').dt, 240);
    assert.equal(away.data.find((x) => x.op === 'far').dt, 12);
  }
});
test('Fuse rejoin recovers three controls and applies the registered rule only to the tagged guard', () => {
  const hold = batch(raw.lab, 'hold');
  assert.deepEqual(
    hold.data
      .filter((r) => r.op === 'sample')
      .at(-1)
      .states.filter((r) => r[1])
      .map((s) => s[0]),
    ['bare', 'short', 'classic', 'keep', 'guard', 'guided'],
  );
  const rejoin = raw.lab.slice(raw.lab.findLastIndex((r) => r.op === 'boot'));
  for (const rows of [raw.pilotReopened, rejoin]) {
    const items = rows.filter((r) => r.op === 'loaded');
    assert.deepEqual(items.map((r) => r.k).sort(), ['bare', 'classic', 'guard', 'keep']);
    for (const r of items) assert.equal(r.read[3], 'hold/' + r.k);
  }
  const policy = rejoin.find((x) => x.op === 'policy');
  assert.deepEqual([policy.why, policy.source, policy.age], ['time', 'reload', 102]);
  assert.deepEqual(
    rejoin.find((x) => x.op === 'show').list.map((x) => x[0]),
    ['bare', 'classic', 'keep'],
  );
  assert.deepEqual(
    raw.pilotReopened.find((x) => x.op === 'show').list.map((x) => x[0]),
    ['bare', 'classic', 'guard', 'keep'],
  );
  for (const group of ['demo', 'selectors', 'lab', 'pilotReopened']) {
    for (const key of Object.keys(raw.screens[group])) {
      const b = read(raw.screens.path + key + '.png');
      assert.equal(b.readUInt32BE(0), 0x89504e47);
      assert.equal(b.toString('ascii', b.length - 8, b.length - 4), 'IEND');
    }
  }
});
