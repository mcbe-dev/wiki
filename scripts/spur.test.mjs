import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { unzipSync } from 'fflate';
import { decode } from '../trials/addon-runtime/emberclock/measure.mjs';

const base = 'trials/addon-runtime/spur';
const raw = JSON.parse(readFileSync('trials/addon-runtime/results/spur.json', 'utf8'));
const image = name => decode('static/img/rendering/spur/' + name + '.png');
const row = (mode, id) => raw.matrix.find(t => t.mode === mode).rows.find(t => t.id === id);

test('Spur packs contain the measured switch, without diagnostic hooks in the demo', () => {
  const root = mkdtempSync(join(tmpdir(), 'spur-'));
  try {
    for (const mode of ['demo', 'lab']) {
      execFileSync(process.execPath, [base + '/build.mjs', join(root, mode), mode]);
    }
    const file = readFileSync(join(root, 'demo/Spur.mcpack'));
    assert.equal(createHash('sha256').update(file).digest('hex'), raw.sha256);
    const files = unzipSync(file);
    assert.deepEqual(Object.keys(files).sort(), ['blocks/selector.json', 'loot_tables/blocks/selector.json',
      'manifest.json', 'recipes/selector.json', 'scripts/main.js']);
    for (const [path, data] of Object.entries(files)) {
      assert.deepEqual(Buffer.from(data), readFileSync(join(root, 'demo/behavior_packs/Spur', path)));
    }
    const json = path => JSON.parse(Buffer.from(files[path]).toString());
    assert.equal(json('manifest.json').dependencies[0].version, '2.12.0');
    const b = json('blocks/selector.json')['minecraft:block'];
    assert.equal(b.components['minecraft:redstone_producer'].power, 0);
    assert.deepEqual(b.description.states['spur:step'], [0, 1, 2, 3, 4]);
    for (const [i, p] of b.permutations.entries()) {
      const side = ['east', 'south', 'west', 'north'][i];
      const out = p.components['minecraft:redstone_producer'];
      assert.deepEqual([out.power, out.connected_faces, out.strongly_powered_face], [15, [side], side]);
    }
    const readLab = path => readFileSync(join(root, 'lab/behavior_packs/SpurLab', path));
    assert.deepEqual(readLab('blocks/selector.json'), Buffer.from(files['blocks/selector.json']));
    const demo = Buffer.from(files['scripts/main.js']).toString();
    assert.doesNotMatch(demo, /scriptEventReceive|runInterval|runCommand/);
    assert.ok(readLab('scripts/main.js').toString().startsWith(demo));
    const snippet = readFileSync('src/examples/Spur.mdx', 'utf8').trim().split('\n').slice(1, -1).join('\n');
    assert.deepEqual(JSON.parse('{' + snippet + '}')['minecraft:redstone_producer'],
      JSON.parse(readLab('blocks/split.json'))['minecraft:block'].components['minecraft:redstone_producer']);
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test('Spur samples keep power, direction and the two readouts distinct', () => {
  for (const grid of raw.matrix) {
    assert.equal(new Set(grid.rows.map(v => v.id)).size, 20);
    for (const s of grid.rows) {
      assert.equal(s.ticks, 40);
      assert.ok(!s.error && s.at.endsWith(':' + s.id));
    }
  }
  for (const id of ['input', 'pass', 'opaque', 'both', 'insulated']) {
    for (const [mode, expected] of [['sideon', 0], ['feed', 14]]) {
      const s = row(mode, id);
      assert.deepEqual([s.near[1], s.input], [14, expected]);
    }
  }
  for (const sample of raw.matrix.find(m => m.mode === 'wire').rows) {
    const later = row('last', sample.id);
    for (const k of ['near', 'far', 'lamp']) assert.deepEqual(sample[k], later[k]);
  }
  assert.deepEqual(row('wire', 'split').near, [8, 8, 0, 0]);
  assert.deepEqual(row('through', 'split').far, [8, 0, 0, 0]);
  assert.deepEqual(row('through', 'weak').far, [0, 0, 0, 0]);
  assert.deepEqual(row('wire', 'turn').near, [11, 0, 0, 0]);
  assert.deepEqual(row('wire', 'fixed').near, [0, 11, 0, 0]);
});

test('Spur cannot infer the current lamps from the newly selected face alone', () => {
  assert.equal(raw.changes.length, 36);
  const pivot = raw.changes.filter(v => v.mode === 'change' && v.id === 'pivot' && v.arg === '1');
  assert.deepEqual(pivot.map(s => [s.ticks, s.config[2], s.lamp.join('')]),
    [[1, 'West', '0100'], [10, 'West', '0001'], [60, 'West', '0001']]);
  for (const s of [...raw.changes, ...raw.selector].filter(v => v.ticks >= 10)) {
    const [power, faces] = s.config;
    const levels = ['North', 'East', 'South', 'West'].map(n => faces.includes(n) ? power : 0);
    assert.deepEqual(s.near, levels);
    assert.deepEqual(s.lamp, levels.map(v => Number(v > 0)));
  }
  assert.deepEqual(raw.selector.map(s => s.step), [0, 1, 2, 3, 4, 0, 1, 2, 3, 3]);
  assert.deepEqual(raw.selector.at(-1).lamp, [0, 0, 0, 1]);
});

test('Spur visible T junctions in both unmodified captures', () => {
  for (const name of raw.rack.images) {
    const rgb = image(name);
    const arms = [240, 520].map(y => [223, 432, 640, 848].map(x => {
      let count = 0;
      for (let j = y - 40; j <= y + 40; j++) for (let i = x - 18; i <= x - 11; i++) {
        const v = rgb(i, j);
        if ((v >> 16) > 2 * Math.max(v & 255, (v >> 8) & 255) + 20) count++;
      }
      assert.ok(count === 0 || count >= 40);
      return count > 0;
    }));
    assert.deepEqual(arms, raw.rack.arm);
  }
});

test('Spur lamp brightness across two complete cycles in the Survival demo', () => {
  const { path, groups, brightPixels } = raw.survival;
  assert.equal(path.length * groups.length, 12);
  for (const prefix of groups) for (const [step, name] of path.entries()) {
    const rgb = image(prefix + name);
    const counts = [[360, 80], [600, 350], [360, 616], [124, 350]].map(([x, y]) => {
      let lit = 0;
      for (let j = y - 24; j < y + 24; j++) for (let i = x - 24; i < x + 24; i++) {
        const p = rgb(i, j);
        if ((p >> 16) > 200 && ((p >> 8) & 255) > 115) lit++;
      }
      return lit;
    });
    assert.deepEqual(counts, brightPixels[step]);
    assert.equal(counts.filter(v => v > 1000).length, Number(step > 0 && step < 5));
  }
});
