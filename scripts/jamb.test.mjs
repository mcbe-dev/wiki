import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { unzipSync } from 'fflate';
import { jambFiles, writeJamb } from '../trials/addon-runtime/jamb.mjs';

const root = new URL('../', import.meta.url);
const bytes = (name) => readFileSync(new URL(name, root));
const trial = 'trials/addon-runtime/';
const raw = JSON.parse(bytes(trial + 'results/jamb.json'));
const { doorPair } = await import(
  'data:text/javascript;base64,' + bytes(trial + 'jamb-pair.js').toString('base64')
);
const events = (arr, op) => arr.filter((row) => row.op === op);
const placed = (r) => r.mode.endsWith('_door');
const modes = ['lab', 'bench', 'writes', 'axes', 'power', 'demo'];
const pack = 'behavior_packs/jamb/';
const stem = (n) => n.slice(0, -4);

test('Jamb builds a single opt-in BP with the measured reader and no fixture commands', (t) => {
  const demo = jambFiles();
  for (const m of modes) {
    const files = jambFiles(m);
    assert.equal(files.size, ['power', 'axes'].includes(m) ? 6 : 5);
    assert.equal(files.get('world_resource_packs.json').toString().trim(), '[]');
    const manifest = JSON.parse(files.get(pack + 'manifest.json'));
    assert.deepEqual(manifest.header.min_engine_version, [1, 26, 70]);
    assert.deepEqual(manifest.dependencies, [
      { module_name: '@minecraft/server', version: '2.12.0' },
    ]);
    assert.equal(
      JSON.parse(files.get('world_behavior_packs.json'))[0].pack_id,
      manifest.header.uuid,
    );
    assert.deepEqual(
      files.get(pack + 'scripts/jamb-pair.js'),
      demo.get(pack + 'scripts/jamb-pair.js'),
    );
    if (['power', 'axes'].includes(m))
      assert.deepEqual(
        files.get(pack + 'scripts/jamb-bench.js'),
        jambFiles('bench').get(pack + 'scripts/main.js'),
      );
  }
  assert.throws(() => jambFiles('other'));
  const folder = mkdtempSync(join(tmpdir(), 'jamb-'));
  t.after(() => rmSync(folder, { recursive: true, force: true }));
  const out = join(folder, 'door.mcpack');
  assert.throws(() => writeJamb(out, 'lab'));
  writeJamb(out);
  assert.throws(() => writeJamb(out), { code: 'EEXIST' });
  const archive = unzipSync(readFileSync(out));
  assert.deepEqual(Object.keys(archive).sort(), [
    'manifest.json',
    'scripts/jamb-pair.js',
    'scripts/main.js',
  ]);
  for (const [k, b] of Object.entries(archive))
    assert.deepEqual(Buffer.from(b), demo.get(pack + k));
  const main = Buffer.from(archive['scripts/main.js']).toString();
  assert.doesNotMatch(main, /setPermutation|setType|teleport|runCommand|setItem|console\.warn/);
  assert.match(main, /getBlockFromViewDirection/);
});

test('The helper keeps unknown distinct from closed and rejects mismatched halves', () => {
  const make = (top, open, id = 'minecraft:wooden_door') => ({
    isValid: true,
    typeId: id,
    location: { x: 0, y: -60 + Number(top), z: 0 },
    permutation: { getState: (k) => ({ upper_block_bit: top, open_bit: open })[k] },
  });
  const lo = make(false, true),
    hi = make(true, false);
  lo.above = () => hi;
  hi.below = () => lo;
  assert.deepEqual(doorPair(hi), {
    open: true,
    above: false,
    top: true,
    match: false,
    base: lo.location,
    type: lo.typeId,
  });
  assert.equal(doorPair(lo).top, false);
  for (const invalid of [
    undefined,
    { isValid: false },
    make(false, false, 'minecraft:trapdoor'),
    make(false, true, 'minecraft:fence_gate'),
    make(false, true, 'example:glass_door'),
  ])
    assert.equal(doorPair(invalid), undefined);
  for (const bad of [
    undefined,
    make(false, true),
    make(true, true, 'minecraft:iron_door'),
    make(true, undefined),
    { isValid: false },
  ]) {
    lo.above = () => bad;
    assert.equal(doorPair(lo), undefined);
  }
  lo.above = () => {
    throw Object.assign(Error('chunk'), { name: 'LocationInUnloadedChunkError' });
  };
  assert.equal(doorPair(lo), undefined);
  lo.above = () => {
    throw Error('other');
  };
  assert.throws(() => doorPair(lo), /other/);
});

test('All six logs are complete, with 18 original screenshots and no fixture errors', () => {
  let count = 0;
  for (const key of ['first', 'second', 'bench', 'writes', 'axes', 'supply']) {
    const a = raw[key];
    assert.equal(a[0].op, 'boot');
    assert.equal(a.at(-1).op, 'done');
    assert.equal(events(a, 'error').length, 0);
    for (let i = 1; i < a.length; i++) assert.ok(a[i].t >= a[i - 1].t);
    count += a.length;
  }
  assert.equal(count, 1780);
  const path = 'static/img/design/addon-runtime/jamb/';
  assert.equal(Object.keys(raw.images).length, 18);
  assert.deepEqual(
    readdirSync(new URL(path, root)).map(stem).sort(),
    Object.keys(raw.images).sort(),
  );
  for (const [name, signature] of Object.entries(raw.images)) {
    const file = bytes(path + name + '.png');
    assert.deepEqual(
      [
        file.readUInt32BE(16),
        file.readUInt32BE(20),
        createHash('sha256').update(file).digest('hex'),
      ],
      signature,
    );
  }
});

test('Upper and lower contacts report pre-use and post-use state, with an iron door exception', () => {
  const first = events(raw.first, 'placed').map((x) => x.mode);
  assert.deepEqual(
    events(raw.second, 'placed').map((x) => x.mode),
    [...first].reverse(),
  );
  assert.equal(first.length, 10);
  assert.equal(first.filter((x) => x.endsWith('_door')).length, 8);
  let n = 0;
  for (const [batch, a] of [raw.first, raw.second].entries()) {
    assert.equal(events(a, 'placed').length, 10);
    assert.equal(events(a, 'before').length, 27);
    assert.equal(events(a, 'after').length, 26);
    const pressing = events(a, 'before').filter((r) => r.y !== -61 && placed(r));
    assert.equal(pressing.length, 15);
    for (const id of first.filter((x) => x.endsWith('_door'))) {
      const pair = pressing.filter((x) => x.mode === id),
        iron = id === 'iron_door';
      assert.deepEqual(
        pair.map((x) => x.y),
        (batch ? [-60, -59] : [-59, -60]).slice(0, iron ? 1 : 2),
      );
      for (const [i, row] of pair.entries()) {
        const after = events(a, 'after').find((x) => x.k === row.k);
        const later = events(a, 'later').find((x) => x.k === row.k);
        assert.equal(later.t - row.t, 2);
        assert.deepEqual(row.pair, [!!i, !!i, row.y === -59, true, -60]);
        if (iron) assert.equal(after, undefined);
        else {
          assert.equal(after.t, row.t);
          assert.deepEqual(after.pair, [!i, !i, row.y === -59, true, -60]);
        }
        assert.deepEqual(later.S, (after ?? row).S);
      }
    }
    for (const row of events(a, 'pair')) {
      if (!placed(row)) {
        assert.equal(row.lo, null);
        assert.equal(row.hi, null);
        continue;
      }
      const [lower, upper] = row.S,
        open = lower[1].open_bit;
      assert.equal(lower[0], row.mode);
      assert.equal(upper[0], row.mode);
      assert.equal(upper[1].open_bit, open);
      assert.deepEqual(row.lo, [open, open, false, true, -60]);
      assert.deepEqual(row.hi, [open, open, true, true, -60]);
      n++;
    }
    for (const [why, value] of Object.entries({ on1: false, on6: true, off1: true, off6: false })) {
      const rows = events(a, 'pair').filter((x) => x.why === why);
      assert.equal(rows.length, 8);
      assert.ok(rows.every((r) => r.lo[0] === value));
    }
    const gate = events(a, 'ray')
      .filter((x) => x.mode === 'fence_gate' && x.i === 0)
      .at(-1);
    assert.deepEqual(gate.ray, ['-------', '-------', 'DDDDDDD', '---D---']);
  }
  assert.equal(n, 114);
});

test('At 25 offsets, rays match lower direction and upper hinge on both heights', () => {
  const all = 'D'.repeat(25),
    near = 'D'.repeat(6) + '-'.repeat(19),
    far = [...near].reverse().join('');
  const map = {
    east: [
      [all, far],
      [near, all],
      [far, all],
    ],
    west: [
      [all, near],
      [far, all],
      [near, all],
    ],
    north: [
      [far, all],
      [all, far],
      [all, near],
    ],
    south: [
      [near, all],
      [all, near],
      [all, far],
    ],
  };
  function expected(dir, hinge, open) {
    const [z, x] = map[dir][open ? 1 + Number(hinge) : 0];
    return [z, x, z, x];
  }
  assert.deepEqual(raw.bench[1].offsets, raw.axes[1].offsets);
  const offsets = raw.bench[1].offsets;
  assert.deepEqual(
    [offsets[5], offsets[6], offsets[18], offsets[19]],
    [0.1825, 0.1826, 0.8174, 0.8175],
  );
  const refs = events(raw.bench, 'probe').filter((x) => x.pass === 1 || x.pass === 2);
  assert.equal(refs.length, 64);
  for (const pass of [1, 2])
    for (const dt of [0, 6]) {
      assert.equal(
        new Set(refs.filter((x) => x.pass === pass && x.dt === dt).map((x) => x.name)).size,
        16,
      );
    }
  for (const r of refs) {
    const [dir, h, o] = r.name.split('-'),
      line = expected(dir, h === '1', o === '1');
    assert.deepEqual(r.ray, [line, line]);
  }
  const conditions = events(raw.axes, 'axes'),
    readings = events(raw.axes, 'probe').filter((r) => r.name === 'read');
  assert.equal(conditions.length, 256);
  assert.equal(readings.length, 256);
  assert.equal(new Set(conditions.map((x) => JSON.stringify(x.wanted))).size, 128);
  assert.deepEqual(
    conditions.slice(0, 128).map((x) => x.wanted),
    conditions
      .slice(128)
      .reverse()
      .map((x) => x.wanted),
  );
  const counts = [0, 0, 0, 0];
  for (const [i, { S, ray, t }] of readings.entries()) {
    const row = conditions[i];
    assert.equal(t - row.t, 3);
    assert.deepEqual([S[0][4], S[1][4], S[0][3], S[1][3], S[0][2]], row.wanted);
    assert.equal(S[0][2], S[1][2]);
    assert.deepEqual(ray[0], ray[1]);
    for (const d of [0, 1])
      for (const h of [0, 1]) {
        const want = expected(S[d][4], S[h][3], S[0][2]);
        if (want.every((s, j) => s === ray[0][j])) counts[2 * d + h]++;
      }
  }
  assert.deepEqual(counts, [192, 256, 64, 64]);
});

test('Open propagates only from below. Hinge and direction edits stay local', () => {
  const trials = events(raw.writes, 'start'),
    changes = events(raw.writes, 'change');
  assert.equal(new Set(trials.map((t) => t.mode)).size, 8);
  assert.equal(trials.length, 16);
  assert.equal(changes.length, 192);
  for (const t of trials) {
    const set = changes.filter((c) => c.pass === t.pass);
    assert.equal(new Set(set.map((c) => [c.i, c.key, c.wanted].join('/'))).size, 12);
    const power = events(raw.writes, 'power').filter((c) => c.pass === t.pass);
    assert.equal(power.length, 16);
    assert.equal(power[7].S[0][1], t.s === 'run');
  }
  for (const x of changes) {
    const k = ['', 'open_bit', 'door_hinge_bit', 'minecraft:cardinal_direction'].indexOf(x.key);
    assert.ok(k > 0);
    assert.equal(x.dt, 6);
    assert.equal(x.candidate[k], x.wanted);
    const row = structuredClone(x.initial);
    assert.notEqual(row[x.i][k], x.wanted);
    if (k !== 1) row[x.i][k] = x.wanted;
    else if (x.i === 0) row[0][1] = row[1][1] = x.wanted;
    assert.deepEqual(x.immediate, row);
    assert.deepEqual(x.after, row);
  }
  for (const [name, value] of Object.entries({
    lower: true,
    upper: false,
    lower_off: false,
    upper_off: true,
  })) {
    const probes = events(raw.bench, 'probe').filter((x) => x.name === name);
    assert.deepEqual(
      probes.map((p) => p.dt),
      [0, 1, 2, 6, 20, 60],
    );
    for (const p of probes)
      for (const i of [0, 1]) {
        assert.equal(p.S[i][2], value);
        assert.equal(p.ray[i][0][12], value ? '-' : 'D');
      }
  }
});

test('A same-tick close is distinct from an already closed door and a delayed source', () => {
  const items = events(raw.supply, 'supply');
  assert.equal(items.length, 40);
  for (const stage of ['normal', 'reverse']) {
    const group = items.filter((r) => r.stage === stage);
    assert.equal(new Set(group.map((r) => [r.wasOpen, r.delay].join(':'))).size, 18);
  }
  let missed = 0;
  for (const r of items) {
    assert.deepEqual(r.initial, [r.wasOpen, r.wasOpen]);
    assert.equal(r.delay, r.actual);
    assert.deepEqual(r.closed, [false, false]);
    assert.deepEqual(r.before, r.closed);
    assert.equal(r.series.at(-1)[0], r.stage === 'long' ? 120 : 24);
    for (const [, lo, hi, block] of r.series) {
      assert.equal(block, 'redstone_block');
      assert.equal(lo, hi);
    }
    const late = r.wasOpen && r.delay === 0;
    if (late) {
      missed++;
      assert.ok(r.series.every((v) => !v[1]));
    } else assert.ok([2, 3].includes(r.series.find((v) => v[1])?.[0]));
    assert.deepEqual(r.held, [!late, !late]);
    assert.deepEqual(r.off.at(-1), [10, false, false]);
  }
  assert.equal(missed, 3);
});
