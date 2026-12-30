import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';
import { unzipSync } from 'fflate';
import { build } from '../trials/addon-runtime/joint/build.mjs';
import { measure } from '../trials/addon-runtime/joint/measure.mjs';

const root = 'trials/addon-runtime/';
const lines = readFileSync(root + 'results/joint-content.txt', 'utf8')
  .trim()
  .split(/\r?\n/);
const logs = lines.filter((s) => s.includes('AW joint ')).map((s) => JSON.parse(s.split('AW joint ')[1]));
const report = JSON.parse(readFileSync(root + 'results/joint.json'));
const states = logs.filter((r) => r.type === 'states');
const access = logs.filter((r) => r.type === 'access');
const names = ['free', 'none', 'all', 'wood', 'north', 'sides', 'blind'];
const nonwood = ['1111', '0000', '1111', '0000', '1000', '0101', '1000'];
const oak = nonwood.map((v, i) => (i === 3 ? '1111' : v));
const key = (r) => [r.page, r.reverse, r.row, r.delay].join('/');
const opposite = (page, row) =>
  states.find((r) => r.page === page && r.row === row && !r.reverse && r.delay === 20).rows.map((a) => a[1]);

test('Joint reads both directions at four ticks for all 140 layouts with either placement order', () => {
  assert.deepEqual(report.columns, names);
  assert.equal(lines.length, 110);
  assert.equal(logs.length, 108);
  assert.equal(states.length, 80);
  assert.equal(logs.filter((r) => r.type === 'end').length, 10);
  assert.ok(lines.every((l) => l.includes('AW joint ') || l.includes('[verbose]-Plugin Discovered')));
  const map = new Map(states.map((r) => [key(r), r]));
  assert.equal(map.size, 80);
  for (const page of ['plain', 'fences', 'panes', 'walls', 'custom'])
    for (const row of [0, 1]) {
      const base = map.get([page, false, row, 20].join('/')).rows;
      assert.equal(base.length, 7);
      for (const reverse of [false, true])
        for (const delay of [0, 1, 5, 20]) {
          const r = map.get([page, reverse, row, delay].join('/'));
          const wall = page === 'walls' && row === 0 && delay === 0;
          assert.deepEqual(r.rows, wall ? names.map(() => ['0000', 'nnnn']) : base);
        }
    }
  for (const r of states.filter(
    (r) => ['plain', 'fences', 'panes'].includes(r.page) || r.neighbor === 'minecraft:cobblestone_wall',
  ))
    assert.deepEqual(
      r.rows.map((a) => a[0]),
      names.map(() => (r.neighbor === 'minecraft:stone' ? '1111' : '0000')),
    );
  assert.deepEqual(opposite('fences', 0), oak);
  for (const [page, row] of [
    ['fences', 1],
    ['panes', 0],
    ['panes', 1],
  ])
    assert.deepEqual(opposite(page, row), nonwood);
  assert.deepEqual(
    opposite('walls', 0),
    nonwood.map((v) => v.replaceAll('1', 's').replaceAll('0', 'n')),
  );
  for (const [page, row] of [
    ['walls', 1],
    ['custom', 0],
    ['custom', 1],
  ])
    assert.deepEqual(
      opposite(page, row),
      names.map((_, i) => (i === 0 ? '1111' : '0000')),
    );
});
test('Joint distinguishes inaccessible native rule, positive controls and author metadata', () => {
  assert.deepEqual(
    access.map((v) => v.block),
    [...names.map((s) => 'joint:' + s), 'minecraft:oak_fence'],
  );
  for (const [i, r] of access.entries()) {
    for (const field of ['minecraft:connection_rule', 'minecraft:connection']) {
      assert.deepEqual(r.fields[field], [false, 'undefined']);
      assert.ok(!r.components.includes(field));
    }
    assert.deepEqual(r.fields['minecraft:map_color'], [true, 'minecraft:map_color']);
    assert.ok(r.components.includes('minecraft:map_color'));
    assert.equal(r.north, r.placedStates['minecraft:connection_north']);
    assert.equal(r.ruleState, 'undefined');
    assert.ok(!('minecraft:connection_rule' in r.placedStates));
    const copied = i > 0 && i < 6;
    assert.deepEqual(r.fields['joint:ports'], [copied, copied ? 'joint:ports' : 'undefined']);
    assert.ok(r.components.includes('joint:ports') === copied);
    assert.deepEqual(r.viaTags, r.viaBase);
    if (i < 7) assert.deepEqual(r.tags, r.baseTags);
    if (!copied) {
      assert.equal(r.ports, 'undefined');
      assert.equal(r.viaBase, null);
    }
  }
  assert.deepEqual(access[4].placedStates, access[6].placedStates);
  assert.deepEqual(access[1].viaTags, { mode: 'none', directions: [] });
  assert.equal(access[6].viaTags, null);
});
test('Joint recomputes all captures and checks visible north and south arms against the opposite block', () => {
  const images = measure();
  assert.equal(Object.keys(images).length, 14);
  assert.deepEqual(images, report.images);
  for (const page of ['plain', 'fences', 'panes', 'walls', 'custom']) {
    const image = images['survey-' + page];
    assert.deepEqual(image.rows, images['survey-' + page + '-reverse'].rows);
    if (!['fences', 'panes', 'walls'].includes(page)) continue;
    const back = opposite(page, 0);
    for (const [i, p] of image.rows[0].entries())
      for (const [side, n] of [
        ['north', 0],
        ['south', 2],
      ])
        assert.equal(parseInt(p[side].slice(0, 2), 16) > 65, ['1', 's'].includes(back[i][n]));
  }
  for (const name of report.guide.columns) assert.ok(images['guide-' + name].textChips > 600);
});
test('Joint metadata matches native input in both packs and the reader is non-mutating', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'joint-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const packs = [];
  for (const stage of ['survey', 'guide']) {
    const out = join(dir, stage);
    build(stage, out);
    const zip = unzipSync(readFileSync(join(out, 'joint-' + stage + '.mcaddon')));
    const get = (f) => Buffer.from(zip[f]).toString('utf8');
    const bp = JSON.parse(get('BP/manifest.json'));
    assert.equal(bp.dependencies[0].uuid, JSON.parse(get('RP/manifest.json')).header.uuid);
    assert.deepEqual(bp.dependencies[1], { module_name: '@minecraft/server', version: '2.12.0' });
    assert.ok(lines.some((l) => l.includes(bp.header.uuid)));
    if (stage === 'guide') {
      assert.doesNotMatch(
        get('BP/scripts/main.js') + get('BP/scripts/ports.js'),
        /runCommand|setType|setPermutation|setBlock|teleport|spawnEntity/,
      );
      assert.match(get('BP/scripts/main.js'), /p\.sendMessage/);
    }
    const defs = names.map((s) => JSON.parse(get('BP/blocks/' + s + '.json'))['minecraft:block']);
    for (const [i, b] of defs.entries()) {
      const c = b.components;
      assert.equal(b.description.identifier, access[i].block);
      assert.deepEqual(
        c['minecraft:connection_rule'],
        i === 0 ? undefined : i === 6 ? access[4].ports : access[i].ports,
      );
      assert.deepEqual(c['joint:ports'] ?? 'undefined', access[i].ports);
      assert.deepEqual([...(c['minecraft:tags'] ?? [])].sort(), access[i].tags);
    }
    packs.push({ defs, ports: get('BP/scripts/ports.js') });
  }
  assert.deepEqual(packs[0], packs[1]);
});
test('Joint article example runs with the same helpers and preserves unknown policies', () => {
  const helpers = readFileSync(root + 'joint/ports.js', 'utf8')
    .split('\n')
    .slice(1)
    .join('\n')
    .replaceAll('export ', '');
  const fence = readFileSync('src/examples/JointPorts.mdx', 'utf8')
    .trim()
    .split('\n')
    .slice(2, -1)
    .join('\n')
    .replace('export ', '');
  const inspect = runInNewContext(helpers + '\n' + fence + '\ninspectConnections', {
    system: { beforeEvents: { startup: { subscribe() {} } } },
  });
  for (const r of access) {
    const value = inspect({
      permutation: { getTags: () => r.tags, getAllStates: () => r.placedStates },
      getComponent: () =>
        r.ports === 'undefined' ? undefined : { customComponentParameters: { params: r.ports } },
    });
    assert.deepEqual(JSON.parse(JSON.stringify(value)), {
      incoming: r.viaTags,
      customCopy: r.ports === 'undefined' ? null : r.ports,
      linksNESW: report.directions.map((d) => r.placedStates['minecraft:connection_' + d]),
    });
  }
});
