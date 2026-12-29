import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { buildLanes } from '../trials/addon-runtime/fluid-lanes.mjs';

const read = path => readFileSync(path, 'utf8');
const json = path => JSON.parse(read(path));
const { templateRows, aboveRows, legend } = json(new URL('../trials/addon-runtime/results/fluid-lanes.json', import.meta.url));

test('Both trial builders preserve the gallery pack and only the second applies the article rule', t => {
  const root = mkdtempSync(join(tmpdir(), 'fluid-lanes-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const gallery = new URL('../addons/custom-fluid/bp/scripts/engine.js', import.meta.url);
  const original = read(gallery);
  const ids = new Set();
  for (const above of [false, true]) {
    const out = join(root, above ? 'above' : 'stock');
    buildLanes(out, above);
    assert.throws(() => buildLanes(out, above), { code: 'EEXIST' });
    const [bp, rp] = ['behavior_packs', 'resource_packs'].map(folder => {
      const pack = json(join(out, folder, 'lanes', 'manifest.json'));
      const { uuid, version } = pack.header;
      assert.deepEqual(version, [1, 3, 0]);
      assert.deepEqual(json(join(out, 'world_' + folder + '.json')), [{ pack_id: uuid, version }]);
      for (const m of [pack.header, ...pack.modules]) {
        assert.ok(!ids.has(m.uuid));
        ids.add(m.uuid);
      }
      return pack;
    });
    assert.deepEqual(bp.dependencies, [
      { module_name: '@minecraft/server', version: '2.12.0' },
      { uuid: rp.header.uuid, version: rp.header.version },
    ]);
    const scripts = join(out, 'behavior_packs', 'lanes', 'scripts');
    assert.match(read(join(scripts, 'main.js')), /import "\.\/fluid-lanes\.js";/);
    const engine = read(join(scripts, 'engine.js'));
    if (above) {
      assert.match(engine, /sources === 1 && above === 0/);
      assert.match(engine, /if \(isRenewable && enoughSources/);
      const line = original.match(/if \(sources >= 2.*next = 0;/)[0];
      assert.equal(engine.replace(/const enoughSources =[\s\S]*?next = 0;\s*\}/, line), original);
    } else assert.equal(engine, original);
  }
  assert.equal(read(gallery), original);
});

const find = (rows, stage, name, field, length) => {
  const found = rows.filter(r => r.stage === stage && r.name === name &&
    (field === undefined || (Array.isArray(r[field]) && r[field].length === length)));
  assert.equal(found.length, 1, stage + ' / ' + name);
  return found[0];
};

test('Recorded rows cover the cut order, support and overhead controls in both worlds', () => {
  for (const rows of [templateRows, aboveRows]) {
    assert.equal(rows.length, 59);
    assert.equal(rows.at(-1).stage, 'done');
    assert.equal(rows.at(-1).tick - rows[0].tick, 1200);
    assert.ok(rows.every((r, i) => !r.error && (!i || r.tick >= rows[i - 1].tick)));
    for (const name of ['water', 'acid', 'cryo']) {
      const pool = stage => find(rows, stage, name, 'top', 5);
      const renewable = name !== 'cryo';
      assert.deepEqual(pool('seed').top, ['S...', 'SS..', 'S..S', 'S..S', 'S..S']);
      assert.deepEqual(pool('grown').top, ['S~~~', 'SS~~', renewable ? 'SSSS' : 'S~~S', 'S~~S', renewable ? 'SSSS' : 'S~~S']);
      assert.deepEqual(pool('grown').below, ['vv', 'SS']);
      assert.deepEqual(pool('repeat').top, pool('grown').top);
      const stages = ['seed', 'grown', 'cutOne', 'afterOne', 'cutEdge', 'afterEdge', 'cutRest', 'afterRest'];
      assert.deepEqual(stages.map(s => pool(s).tick - pool('seed').tick), [0, 100, 100, 180, 180, 260, 260, 360]);
      if (renewable) assert.deepEqual(stages.map(s => pool(s).top[2]), ['S..S', 'SSSS', '.SSS', 'SSSS', '..SS', '~~SS', '~~..', '....']);
      const joins = name === 'water' || (name === 'acid' && rows === aboveRows);
      const fed = find(rows, 'fed', name), stopped = find(rows, 'stopped', name);
      assert.deepEqual(fed.cells, ['0-1-', '-08-', joins ? '000-' : '008-', '088-', '0088']);
      assert.deepEqual(stopped.cells, ['.-.-', '-..-', joins ? '1.0-' : '...-', '...-', '....']);
      assert.equal(fed.tick - find(rows, 'openWells').tick, 120);
      assert.equal(stopped.tick - find(rows, 'cutWells').tick, 160);
    }
  }
  const relative = rows => rows.map(({ tick, ...r }) => JSON.stringify({ tick: tick - rows[0].tick, ...r }));
  const changed = relative(aboveRows);
  assert.deepEqual(relative(templateRows).flatMap((r, i) => r === changed[i] ? [] : [templateRows[i].stage]), ['fed', 'stopped']);
});

test('The first wet neighbors, settled channels, drain and refill match the two recorded layouts', () => {
  assert.deepEqual(legend.dropsWestEast, [[0, 0], [0, 4], [0, 5], [0, 6], [3, 4], [3, 3], [5, 6], [6, 5]]);
  for (const rows of [templateRows, aboveRows]) for (const name of ['water', 'acid']) {
    const directions = ['~~', '.~', '.~', '~~', '~.', '~~', '~.', '.~'];
    assert.deepEqual(find(rows, 'first', name).sides, directions.map(d => [5, d]));
    for (const [step, since, delay] of [['spread', 'pour', 160], ['empty', 'drain', 240], ['repeat', 'refill', 160]]) {
      const lane = find(rows, step, name, 'top', 8);
      assert.equal(lane.tick - find(rows, since).tick, delay);
      assert.deepEqual(lane.top, step === 'empty' ? Array(8).fill('.'.repeat(15)) :
        ['765432101234567', '.......01234...', '.......012345..', '76543210123456.',
          '....3210.......', '....3210123....', '..543210.......', '.......012345..']);
      assert.deepEqual(lane.below, step === 'empty' ? ['--', '-.', '-.', '-.', '..', '..', '..', '..'] :
        ['--', '-c', '-d', '-e', 'b.', 'bb', 'd.', '.d']);
      for (const distance of [1, 7]) {
        const fall = find(rows.filter(r => r.distance === distance), step, name);
        assert.equal(fall.tick, lane.tick);
        assert.equal(fall.top, step === 'empty' ? '.'.repeat(distance + 1) : '01234567'.slice(0, distance + 1));
        assert.equal(fall.fall, step === 'empty' ? '...' : (distance + 8).toString(16).repeat(3));
        assert.equal(fall.tail, step === 'empty' ? '........' : '1234567.');
      }
    }
  }
});
