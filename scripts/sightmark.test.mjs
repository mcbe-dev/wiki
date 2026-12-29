import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { buildMarker } from '../trials/addon-runtime/sight-kit.mjs';
import { sampleSight } from '../trials/addon-runtime/sight-samples.mjs';

const rows = JSON.parse(readFileSync(new URL('../trials/addon-runtime/results/sightmark.json', import.meta.url)));
const cases = new Map(rows.filter(r => r.case).map(r => [r.case, r]));
const eye = { x: .5, y: -58.48, z: .5 }, goal = { x: .5, y: -50, z: 96.5 };

test('sightmark keeps decimal tokens, a single owner override and three independent bones', t => {
  const parent = mkdtempSync(join(tmpdir(), 'sight-test-'));
  t.after(() => rmSync(parent, { recursive: true, force: true }));
  const root = join(parent, 'kit');
  buildMarker(root);
  const bp = file => readFileSync(join(root, 'behavior_packs/sightmark', file), 'utf8');
  const rp = file => JSON.parse(readFileSync(join(root, 'resource_packs/sightmark', file)));
  const manifest = JSON.parse(bp('manifest.json'));
  assert.equal(manifest.dependencies[0].version, '2.12.0');
  assert.equal(manifest.dependencies[1].uuid, rp('manifest.json').header.uuid);
  const tokens = [];
  const entity = JSON.parse(bp('entities/sight.json'), (key, value, context) => {
    if (typeof value === 'number') tokens.push(context.source);
    return value;
  })['minecraft:entity'];
  for (const s of ['-30000000.0', '30000000.0', '-2048.0', '2048.0', '0.0', '16.0', '192.0', '1024.0']) {
    assert.ok(tokens.includes(s), s + ' needs an explicit decimal');
  }
  const props = entity.description.properties;
  assert.equal(props['aw:viewer'].default, false);
  assert.equal(props['aw:bands'].default, 0);
  assert.ok(Object.values(props).every(p => p.client_sync));
  assert.match(bp('scripts/main.js'), /setPropertyOverrideForEntity\(actor, 'aw:viewer', true\)/);
  assert.match(bp('scripts/main.js'), /spawnEntity\(type, pivot\)/);
  const { bones } = rp('animations/sight.animation.json').animations['animation.aw.sight'];
  for (const [n, bit] of [['tail', 1], ['eye', 2], ['crown', 4]]) {
    assert.equal(bones[n].scale, 'math.mod(math.floor(v.mask / ' + bit + '), 2)');
  }
  assert.throws(() => buildMarker(root));
});

test('sightmark limits the padded ray by voxel entry, even when traveling north', () => {
  assert.equal(sampleSight(eye, goal, 4, 'near').depth, 16);
  assert.equal(sampleSight(eye, goal, 4, 'deep').depth, 64);
  assert.deepEqual(sampleSight(eye, goal, 4, 'terrain'), { mask: 7, depth: 128, samples: [] });
  assert.throws(() => sampleSight(eye, goal, 4, 'invalid'));
  assert.equal(sampleSight(eye, goal, 4, 'center', () => undefined).mask, 7);
  assert.equal(sampleSight(eye, goal, 4, 'center', () => null).mask, 0);
  const at = z => (p, d, max, length) => {
    assert.equal(length, 60);
    assert.ok(max > length);
    return { x: 0, z, y: Math.floor(p.y + (z + (d.z < 0 ? 1 : 0) - p.z) * d.y / d.z), typeId: 'minecraft:stone' };
  };
  assert.equal(sampleSight(eye, goal, 4, 'bands', at(60)).mask, 4);
  assert.equal(sampleSight(eye, goal, 4, 'bands', at(61)).mask, 7);
  assert.equal(sampleSight(eye, { ...goal, z: -95.5 }, 4, 'bands', at(-60)).mask, 4);
  assert.equal(sampleSight(eye, { ...goal, z: -95.5 }, 4, 'bands', at(-61)).mask, 7);
  const close = { ...eye, z: 3.5 };
  const beyond = () => ({ x: 0, y: -59, z: 4, typeId: 'minecraft:stone' });
  assert.equal(sampleSight(eye, close, 4, 'center', beyond).mask, 7);
});

test('sightmark separates packet removal, player chunk and camera coverage', () => {
  const runs = rows.filter(r => r.kind);
  assert.equal(runs.length, 120);
  assert.equal(runs.filter(r => r.excluded === 'rain' && r.area === undefined).length, 10);
  assert.ok(runs.every(r => r.tracked || !r.area));
  const chunks = n => rows.filter(r => r.series === 'chunk' && r.radius === n);
  const key = r => [r.x, r.z].join();
  const map = new Map(chunks(4).map(r => [key(r), r.remove === null]));
  assert.equal(map.size, 85);
  assert.equal([...map.values()].filter(Boolean).length, 57);
  for (let x = -4; x <= 4; x++) for (let z = -4; z <= 4; z++) assert.ok(map.has([x, z].join()));
  for (const r of [...chunks(4), ...chunks(8)]) {
    assert.ok(r.near < r.move && r.move < r.back);
    if (r.remove !== null) assert.ok(r.move < r.remove && r.remove < r.back);
    assert.equal(r.remove === null, map.get(key(r)));
    assert.equal(r.remove === null, r.x ** 2 + r.z ** 2 <= 17, 'observed sample only');
  }
  assert.equal(new Set(chunks(8).map(key)).size, 38);
  assert.equal(chunks(8).filter(r => r.remove === null).length, 12);
  for (const tag of ['shiftw', 'shiftq']) {
    assert.deepEqual(['b', 'c', 'g', 'h'].map(k => cases.get(tag + k)).map(r =>
      [r.distance, r.tracked, r.area > 0]), [[70, false, false], [70, true, true], [78.4, true, false], [78.6, false, false]]);
  }
  assert.ok(runs.filter(r => r.kind === 'free').every(r => r.tracked && !r.removed.length));
  assert.deepEqual(['cz7204', 'cz7206', 'cd72', 'cd73'].map(k => cases.get(k).area), [1451, 0, 536, 0]);
});

test('sightmark replays the three ray samples, wall occlusion, click controls and raised-marker repeats', () => {
  const counts = [0, 0];
  for (const r of rows.filter(s => s.series.startsWith('marker-') && s.mode)) {
    let i = 0;
    const replay = sampleSight(r.eye, r.target, r.span, r.mode, (p, d, max, length) => {
      const hit = r.samples[i++];
      assert.equal(max, hit.budget);
      assert.ok(Math.abs(length - hit.limit) < .00001);
      if (!hit.block) return hit.status === 'unknown' ? null : undefined;
      const [x, y, z] = hit.block;
      return { x, y, z, typeId: hit.type };
    });
    assert.deepEqual([replay.mask, replay.depth, i], [r.mask, r.depth, r.samples.length]);
    assert.deepEqual(replay.samples.map(t => t.status), r.samples.map(t => t.status));
  }
  for (const r of rows.filter(s => s.series === 'marker-g' && s.case)) {
    counts[0]++;
    if (!r.compare) continue;
    counts[1]++;
    const prev = cases.get(r.compare);
    assert.deepEqual([r.area, r.box], [prev.area, prev.box]);
  }
  assert.deepEqual(counts, [50, 45]);
  assert.deepEqual(['08-mid-center', '09-mid-bands', '39-deep-far', '40-land-far', '44-sky-land']
    .map(s => cases.get('sightg-' + s)).map(r => [r.mask, r.area]), [[0, 0], [4, 170], [7, 666], [7, 0], [7, 674]]);
  const clicks = rows.filter(r => r.series === 'click');
  assert.equal(clicks.length, 7);
  for (const r of clicks) assert.equal(r.status, r.active && r.variant === 'eye' ? 'intact' : 'air');
  const seen = new Set();
  for (const r of rows) for (const name of [r.photo, ...(r.frames || [])].filter(Boolean)) {
    assert.ok(!seen.has(name));
    seen.add(name);
    const paths = ['../trials/addon-runtime/results/', '../static/img/design/addon-runtime/'];
    const images = paths.map(p => {
      try { return readFileSync(new URL(p + name, import.meta.url)); }
      catch (err) { if (err.code !== 'ENOENT') throw err; }
    }).filter(Boolean);
    assert.equal(images.length, 1);
    assert.deepEqual([images[0].readUInt32BE(16), images[0].readUInt32BE(20)], r.size || [820, 442]);
  }
  assert.equal(seen.size, 32);
});
