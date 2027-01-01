import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { unzipSync } from 'fflate';
import { caddyFiles, writeCaddy } from '../trials/addon-runtime/caddy.mjs';

const data = JSON.parse(
  readFileSync(new URL('../trials/addon-runtime/results/caddy.json', import.meta.url), 'utf8'),
);
const entity = (files, k) =>
  JSON.parse(files.get('behavior_packs/caddy/entities/' + k + '.json'))['minecraft:entity'];
const flags = (i) => [
  i.private ?? false,
  i.restrict_to_owner ?? false,
  i.can_be_siphoned_from ?? false,
];
const shared = [
  'original',
  'private',
  'absent',
  'plain',
  'owner',
  'both',
  'inventory',
  'minecart',
  'chested',
  'offer',
  'tame',
  'lock',
];
const open = ['original', 'absent', 'plain', 'inventory', 'minecart', 'chested', 'tame'];
const lab = caddyFiles('lab');
const token = ['emerald', 3, 1];
const held = [[1, ...token]],
  stored = [[13, ...token]];
test('Caddy reads back the three BP flags, container type and 27 slots in both orders', () => {
  for (const p of ['a', 'b']) {
    const rows = data[p].filter((r) => r.op === 'spawn');
    assert.deepEqual(
      rows.map((r) => r.kind),
      p === 'a' ? shared : ['signal', ...shared.slice().reverse()],
    );
    for (const r of rows) {
      const i = entity(lab, r.kind).components['minecraft:inventory'];
      assert.equal(r.slots, 27);
      assert.equal(i.inventory_size, r.slots);
      assert.equal(i.container_type, r.type);
      assert.deepEqual(flags(i), [r.hidden, r.owner, r.hopper]);
      assert.equal(r.tamed, ['tame', 'lock'].includes(r.kind) ? false : null);
    }
    assert.equal(data[p].at(-1).op, 'stop');
    assert.deepEqual(data[p].at(-1).bag, []);
  }
});
test('Caddy pairs use and open independently from stack requests, including an unused opening', () => {
  const legs = [
    [28, 1, 59, 0],
    [59, 0, 7, 13],
    [7, 13, 59, 0],
    [59, 0, 28, 1],
  ];
  for (const [p, rounds, windows] of [
    ['a', 8, 16],
    ['b', 8, 17],
    ['e', 2, 4],
    ['f', 2, 4],
  ]) {
    const use = data[p + 'Use'],
      opened = data[p + 'Open'],
      requests = data[p + 'Request'],
      answers = data[p + 'Response'];
    assert.equal(opened.length, windows);
    assert.equal(requests.length, rounds * 4);
    assert.equal(answers.length, requests.length);
    for (const [i, [n, id, ...action]] of requests.entries()) {
      const [ack, rid, status] = answers[i];
      assert.ok(ack > n);
      assert.equal(id, rid);
      assert.equal(status, 0);
      assert.deepEqual(action, [3, ...legs[i % 4]]);
    }
    const log = data[p]?.filter((r) => r.op === 'before');
    if (log) assert.equal(use.length, log.length);
    else
      assert.deepEqual(
        use.map((x) => x[2]),
        [0, 2, 2, 2, 2],
      );
    for (const [i, [n, action, slot]] of use.entries()) {
      assert.equal(action, 0);
      const before = log?.[i],
        next = use[i + 1]?.[0] ?? Infinity;
      const found = opened.filter(([m]) => n < m && m < next);
      const moved = requests.filter(([m]) => n < m && m < next);
      const allowed = before
        ? !before.hand &&
          (open.includes(before.kind) ||
            before.kind === 'signal' ||
            (before.kind === 'lock' && p === 'a' && i >= 20))
        : slot === 2;
      assert.equal(found.length, allowed ? 1 : 0);
      if (allowed) assert.equal(found[0][2], 0);
      assert.equal(moved.length, allowed && found[0][0] !== 38847 ? 2 : 0);
      assert.ok(moved.every(([m]) => m > found[0][0]));
    }
  }
});
test('Caddy distinguishes the offer, a successful tame and a real storage round trip', () => {
  for (const p of ['a', 'b']) {
    const tasks = (k) => data[p].filter((r) => r.kind === k);
    for (const k of [...open, ...(p === 'a' ? ['lock'] : ['signal'])]) {
      const changes = tasks(k).filter((r) => r.op === 'change');
      const deposited = changes.findIndex((r) => r.box.length);
      assert.ok(deposited >= 1, k);
      assert.deepEqual(changes[deposited - 1].cursor, token);
      assert.deepEqual(changes[deposited].box, stored);
      assert.deepEqual(changes[deposited + 1].cursor, token);
      assert.deepEqual(changes[deposited + 2].bag, held);
    }
    for (const k of ['owner', 'both', 'private'])
      assert.equal(
        tasks(k).some((r) => r.op === 'after'),
        false,
      );
    assert.ok(tasks('offer').some((r) => r.op === 'after'));
    assert.ok(tasks('offer').some((r) => r.used === true));
    assert.ok(!tasks('tame').some((r) => r.tamed === true));
    assert.equal(
      tasks('lock').some((r) => r.tamed === true),
      p === 'a',
    );
  }
});
test('Caddy preserves the stick mark and slot 13 through a second boot', () => {
  const reads = data.b.filter((r) => r.kind === 'signal' && r.op === 'read');
  for (const n of [1, 0])
    assert.ok(reads.some((r) => r.n === n && r.mark && r.box[0]?.[0] === 13 && r.box[0][2] === 3));
  assert.equal(data.b.filter((r) => r.op === 'boot').length, 2);
  assert.equal(reads.at(-1).mark, false);
  assert.deepEqual(reads.at(-1).bag, held);
  assert.deepEqual(reads.at(-1).box, []);
});
test('Caddy independently measures all eight hopper and death combinations twice', () => {
  const noTick = (rows) => rows.map(({ t, ...rest }) => rest);
  assert.deepEqual(noTick(data.c), noTick(data.d));
  const files = caddyFiles('bench');
  const { labels, flags: cases } = data.c.find((r) => r.op === 'fixtures');
  assert.equal(new Set(cases.map((v) => v.join())).size, 8);
  assert.deepEqual(
    cases,
    labels.map((k) => flags(entity(files, k).components['minecraft:inventory'])),
  );
  const death = data.c.find((r) => r.op === 'kill');
  assert.deepEqual(death.initial, Array(8).fill(5));
  assert.deepEqual(death.ok, Array(8).fill(true));
  for (const t of [50, 180]) {
    const row = data.c.find((r) => r.op === 'bench' && r.dt === t);
    assert.equal(row.dropped, 20);
    assert.deepEqual(
      row.samples,
      cases.map(([hidden, , pull]) => [pull ? 0 : 5, pull ? 5 : 0, -59, 0, hidden ? 0 : 5]),
    );
  }
});
test('Caddy demo differs by nameable in the BP actors and ships without either lab script', (t) => {
  const demo = caddyFiles(),
    fallback = caddyFiles('untitled');
  for (const k of ['plain', 'signal']) {
    const def = entity(demo, k);
    assert.ok(def.components['minecraft:nameable']);
    delete def.components['minecraft:nameable'];
    assert.deepEqual(def, entity(fallback, k));
  }
  assert.equal(
    entity(demo, 'signal').components['minecraft:interact'].interactions[0].on_interact.filters
      .value,
    'minecraft:stick',
  );
  const dir = mkdtempSync(join(tmpdir(), 'wiki-caddy-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const file = join(dir, 'Caddy.mcaddon');
  writeCaddy(file);
  assert.throws(() => writeCaddy(file), { code: 'EEXIST' });
  const parts = unzipSync(readFileSync(file));
  assert.equal(Object.keys(parts).length, 13);
  for (const [k, v] of demo)
    if (k.includes('/')) {
      assert.ok(!k.includes('scripts/'));
      assert.deepEqual(
        Buffer.from(
          parts[
            k
              .replace('behavior_packs/caddy/', 'CaddyBP/')
              .replace('resource_packs/caddy/', 'CaddyRP/')
          ],
        ),
        v,
      );
    }
});
