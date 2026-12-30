import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { unzipSync } from 'fflate';
import { sillFiles, writeSill } from '../trials/addon-runtime/sill.mjs';
import { contacts, readLog, match } from '../trials/addon-runtime/sill-read.mjs';

const data = JSON.parse(
  readFileSync(new URL('../trials/addon-runtime/results/sill.json', import.meta.url), 'utf8'),
);
const { events, repeat, aim } = data;
const rows = (m, dt) => events.find((e) => e.op === 'read' && e.m === m && e.dt === dt).rows;
const bp = 'behavior_packs/sill/',
  rp = 'resource_packs/sill/';
const object = (m, filename) => JSON.parse(m.get(filename).toString());

test('Sill demo contains the tested cart, no runtime id, lab entities or world script', (t) => {
  const tmp = mkdtempSync(join(tmpdir(), 'sill-'));
  t.after(() => rmSync(tmp, { recursive: true, force: true }));
  const out = join(tmp, 'sill.mcaddon');
  assert.throws(() => writeSill(out, 'lab'), /folder/);
  assert.throws(() => sillFiles('other'), /Choose/);
  writeSill(out);
  assert.throws(() => writeSill(out), { code: 'EEXIST' });
  const pack = unzipSync(readFileSync(out));
  const demo = sillFiles(),
    lab = sillFiles('lab'),
    aimLab = sillFiles('aim');
  assert.equal(Object.keys(pack).length, 8);
  for (const [name, buf] of demo) {
    if (!name.includes('/')) continue;
    const archived = name.replace(bp, 'SillBP/').replace(rp, 'SillRP/');
    assert.deepEqual(Buffer.from(pack[archived]), buf);
    if (!name.endsWith('/manifest.json'))
      for (const src of [lab, aimLab]) assert.deepEqual(buf, src.get(name));
  }
  const manifest = object(demo, bp + 'manifest.json');
  assert.deepEqual(
    manifest.modules.map((x) => x.type),
    ['data'],
  );
  assert.deepEqual(
    manifest.dependencies.map((x) => x.uuid),
    [object(demo, rp + 'manifest.json').header.uuid],
  );
  assert.equal(object(lab, bp + 'manifest.json').dependencies[0].version, '2.12.0');
  assert.ok(![...demo.keys()].some((k) => k.endsWith('.js')));
  const actor = object(demo, bp + 'entities/runner.json')['minecraft:entity'];
  assert.equal(actor.description.runtime_identifier, undefined);
  assert.equal(actor.components['minecraft:physics'].has_gravity, false);
  const { 'aw:coast': on, 'aw:drop': off } = actor.component_groups;
  assert.deepEqual(on['minecraft:custom_hit_test'].hitboxes, [
    { width: 0.98, height: 0.7, pivot: [0, 0, 0] },
  ]);
  assert.ok(off['minecraft:physics'].has_gravity && !off['minecraft:custom_hit_test']);
  assert.deepEqual(actor.events['aw:off'].remove.component_groups, ['aw:coast']);
  assert.ok(actor.description.properties['aw:latched'].client_sync);
  const animation = object(demo, rp + 'animations/settle.animation.json').animations[
    'animation.sill.settle'
  ];
  assert.equal(animation.bones.core.position[1], "q.property('aw:latched') ? -5.6 : 0");
});

test('Sill preserves both runs and drops only absolute ticks when comparing them', () => {
  assert.equal(data.sameExceptTick, true);
  assert.equal(events.length, 633);
  assert.notEqual(events[2].t, repeat[2].t);
  assert.ok(match(events, repeat));
  assert.ok(!match(events, repeat.slice(1)));
  const lines = events.map((e) => 'prefix [sill] ' + JSON.stringify(e)).join('\r\n');
  assert.deepEqual(
    readLog('other\n[sill] {"op":"pad"}\n' + lines + '\n[sill] {"op":"start"}'),
    events,
  );
  assert.throws(() => readLog(lines.slice(0, lines.lastIndexOf('\n'))), /Missing end/);
  const starts = events.filter((e) => e.op === 'start');
  assert.equal(new Set(starts.map((x) => x.m)).size, 26);
  for (const { m, s, t } of starts) {
    assert.deepEqual(s.slice(0, 5), [
      ['rail', 0, null],
      ['golden_rail', 0, false],
      ['golden_rail', 0, true],
      ['activator_rail', 0, false],
      ['activator_rail', 0, true],
    ]);
    assert.equal(s[5][0], 'detector_rail');
    assert.equal(s[6][0], 'air');
    const samples = events.filter((x) => x.op === 'read' && x.m === m);
    assert.deepEqual(
      samples.map((x) => x.dt),
      [...Array.from({ length: 16 }, (_, i) => 1 + i), 19, 20, 22, 30, 40],
    );
    assert.ok(samples.every((e) => e.t === t + e.dt && e.rows.length === 7));
  }
});

test('Sill distinguishes braking, the spawn tick and toggling gravity later', () => {
  for (const k of ['wagon', 'low', 'tall']) {
    assert.deepEqual(
      [1, 2, 8, 9, 40].map((t) => rows(k + ' 0.28', t)[0][0]),
      [0.499989, 0.421589, 0, 0.4216, 0.195683],
    );
    assert.deepEqual(rows(k + ' 0.28', 2)[1].slice(0, 6), [
      0.5,
      { wagon: 0.499998, low: 0.5, tall: 0.500002 }[k],
      { wagon: 0.700001, low: 0.25, tall: 1.799999 }[k],
      0.5,
      0,
      0,
    ]);
  }
  const y = (m, t = 40) =>
    rows(m, t)
      .slice(0, 6)
      .map((r) => r[0]);
  for (const [k, h] of [
    ['runner', 0.5],
    ['loose', 0],
    ['regular', 0.150002],
    ['vanilla', 0.150002],
  ])
    assert.deepEqual(y(k + ' 0.28'), Array(6).fill(h));
  assert.deepEqual(y('sensor 0.28').slice(0, 2), [0.421589, 0.5]);
  const m = 'runner 0.5 0 cut';
  assert.deepEqual(
    [12, 14, 16, 19].map((t) => [rows(m, t)[1][0], rows(m, t)[1][7]]),
    [
      [0.5, 1],
      [0.5, 0],
      [0.032738, 0],
      [0, 0],
    ],
  );
  assert.deepEqual(y(m, 19), Array(6).fill(0));
  for (const s of [-1, 1]) {
    for (const [v, after] of [
      [0.0299, 0],
      [0.03, 0.015],
      [0.0301, 0.01505],
    ]) {
      const r = rows('wagon 0.28 ' + s * v, 1)[1];
      assert.equal(r[5], s * after || 0);
      assert.equal(r[3], 0.5 + s * after);
    }
  }
  assert.deepEqual(
    [1, 2, 3].map((t) => rows('wagon 0.28 0.3', t)[1][3]),
    [0.65, 0.7319, 0.7319],
  );
  const lower = events.find((e) => e.op === 'reset' && e.m.endsWith('lower'));
  assert.ok(lower.ok.every((x) => x) && lower.rows.every((r) => r[0] === 0.049999));
  assert.equal(rows(lower.m, 11)[1][0], 0.5);
  assert.deepEqual(
    ['wagon', 'runner', 'regular', 'vanilla'].map((k) => rows(k + ' 0.5 0.1', 40)[0][3]),
    [1.481103, 0.840529, 2.431121, 2.431121],
  );
  assert.deepEqual(
    ['level', 'clear'].map((k) => rows('wagon 0.5 0.1 ' + k, 40)[0][3]),
    [1.694142, 1.273571],
  );
});

test('Sill separates horizontal rays, player view rays and 28 attacks from the discarded control', () => {
  for (const kind of ['runner', 'regular', 'vanilla', 'paint']) {
    const { rays } = events.find((e) => e.op === 'rays' && e.m === kind + ' 0.28');
    assert.deepEqual(
      rays.slice(0, 6),
      Array(6).fill(kind === 'paint' ? '0000011111110' : '0111111100000'),
    );
  }
  const measured = contacts(aim);
  assert.deepEqual(measured, data.contacts);
  assert.throws(() => contacts(aim.slice(0, -1)), /two checks/);
  assert.deepEqual(
    measured.filter((x) => x[4] === null),
    [[7, 'regular', 0.25, 1, null, 0]],
  );
  for (const [kind, rays, hits] of [
    ['paint', '0001111', '0011111'],
    ['runner', '1111100', '1111000'],
  ]) {
    for (const [i, y] of [0.05, 0.15, 0.25, 0.65, 1.04, 1.199, 1.35].entries()) {
      const pair = measured.filter((x) => x[1] === kind && x[2] === y);
      assert.equal(pair.length, 2);
      for (const [n, , , count, hp, hurt] of pair) {
        assert.deepEqual([count, hp, hurt], [+rays[i], 50 - Number(hits[i]), +hits[i]]);
        const [pre, post] = aim.filter((e) => e.n === n && e.op === 'after');
        assert.equal(pre.hp, 50);
        assert.deepEqual(pre.hurts, []);
        assert.deepEqual(pre.position, [-5.5, -59.5, 0.5]);
        assert.deepEqual(post.hurts, hurt ? [[1, 'entityAttack', 'minecraft:player']] : []);
        assert.equal(post.position[1], -59.5);
      }
    }
  }
});
