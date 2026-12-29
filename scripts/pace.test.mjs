import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { runInNewContext } from 'node:vm';
import { unzipSync } from 'fflate';
import { paceFiles, writePace } from '../trials/addon-runtime/pace.mjs';

const raw = JSON.parse(readFileSync(new URL('../trials/addon-runtime/results/pace.json', import.meta.url)));
const pick = (n, op) => raw.log.find((e) => e.n === n && e.op === op);
const cast = (n) => pick(n, 'cast');
const delta = (n, gap = 1) => {
  const v = cast(n).before,
    s = raw.log.find((e) => e.n === n && e.op === 'frame' && e.gap === gap).state;
  return [s[0] - v[0], s[2] - v[2]];
};
const near = (a, b, eps = 0.00002) => assert.ok(Math.abs(a - b) < eps, `${a} vs ${b}`);
const core = paceFiles().get('behavior_packs/pace/scripts/step.js').toString();
const push = runInNewContext(
  core.replace(/^import .*\n/, '').replaceAll('export function', 'function') + '\n;push',
);
test('The playable Compass Step archive contains just the two tested packs', () => {
  const dir = mkdtempSync(join(tmpdir(), 'pace-wiki-'));
  try {
    const path = join(dir, 'demo.mcaddon');
    writePace(path);
    const files = unzipSync(readFileSync(path));
    assert.equal(Object.keys(files).length, 7);
    for (const [key, bytes] of paceFiles()) {
      if (!key.includes('/')) continue;
      const relative = key
        .replace('behavior_packs/pace/', 'PaceBP/')
        .replace('resource_packs/pace/', 'PaceRP/');
      assert.deepEqual(Buffer.from(files[relative]), bytes);
    }
    assert.throws(() => writePace(path), { code: 'EEXIST' });
    assert.throws(() => writePace(join(dir, 'lab.mcaddon'), 'lab'));
    assert.throws(() => paceFiles('unknown'));
    const bp = JSON.parse(Buffer.from(files['PaceBP/manifest.json']));
    assert.equal(bp.dependencies[0].version, '2.12.0');
    const item = JSON.parse(Buffer.from(files['PaceBP/items/pace.json']))['minecraft:item'].components;
    assert.deepEqual(item['minecraft:cooldown'], { category: 'aw_pace', duration: 1 });
    const entry = Buffer.from(files['PaceBP/scripts/main.js']).toString();
    assert.doesNotMatch(entry + core, /teleport|clearVelocity|setItem|scriptEventReceive|\.z\s*\*\s*\.5/);
    assert.equal(!!entry.match(/applyKnockback\(force, 0.15\)/), true);
    assert.equal(phaseCore('lab'), core);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
function phaseCore(mode) {
  return paceFiles(mode).get('behavior_packs/pace/scripts/step.js').toString();
}
test('The shared article uses the playable conversion function', () => {
  const snippet = readFileSync(new URL('../src/examples/Pace.mdx', import.meta.url), 'utf8')
    .replaceAll('\r', '')
    .split('\n')
    .slice(1);
  const source = snippet.slice(0, snippet.indexOf('```')).join('\n');
  assert.ok(source.includes(core.split('export function register')[0].split('export ')[1].trim()));
  assert.match(source, /player\.inputInfo\.getMovementVector\(\)/);
  assert.doesNotMatch(source, /input\.z/);
});
test('Yaw rotates the local axes, preserving partial deflection and limiting long diagonals', () => {
  for (const [angle, x, z] of [
    [0, 0, 0.5],
    [90, -0.5, 0],
    [180, 0, -0.5],
    [-90, 0.5, 0],
    [450, -0.5, 0],
  ]) {
    const forward = push({ x: 0, y: 1 }, angle),
      left = push({ x: 1, y: 0 }, angle);
    near(forward.x, x);
    near(forward.z, z);
    near(left.x, z);
    near(left.z, -x);
  }
  for (const n of [0.025, 0, 0.049, NaN, Infinity]) assert.equal(push({ x: 0, y: n }, 0), undefined);
  assert.equal(push({ x: 1, y: 0 }, NaN), undefined);
  for (const [input, len] of [
    [{ x: 0, y: 0.5 }, 0.25],
    [{ x: 0, y: 0.05 }, 0.025],
    [{ x: -1, y: 1 }, 0.5],
    [{ x: 1, y: 0 }, 0.5],
  ])
    for (let yaw = -180; yaw <= 180; yaw += 13) {
      const result = push(input, yaw);
      near(Math.hypot(result.x, result.z), len);
    }
});
test('Preserve every input and the missing callback. Only the two invalid Z probes threw', () => {
  const list = raw.log.filter((r) => r.op === 'cast');
  assert.equal(raw.plan.length, 93);
  assert.equal(list.length, 92);
  assert.equal(list.filter((r) => r.device === 'Gamepad').length, 23);
  assert.equal(list.filter((r) => r.device === 'KeyboardAndMouse').length, 69);
  assert.equal(raw.log.filter((r) => r.op === 'frame').length, 920);
  assert.deepEqual(
    list.filter((x) => x.error).map((x) => x.n),
    [1, 58],
  );
  assert.equal(cast(47), undefined);
  assert.equal(cast(57).mode, 'step');
  for (const [n, label, keys, yaw, mode, pitch] of raw.plan) {
    const s = pick(n, 'setup');
    assert.deepEqual([s.label, s.rotation.y, s.mode, s.rotation.x], [label, yaw, mode, pitch]);
    assert.ok(pick(n, 'ready'));
    if (n === 47) continue;
    const c = cast(n);
    assert.equal(c.zType, 'undefined');
    if (mode === 'bad') assert.match(c.error, /NaN/);
    assert.deepEqual(c.before, c.after);
    if (Array.isArray(keys)) {
      near(c.input[0], -keys[0]);
      near(c.input[1], keys[1]);
    }
    const result = push({ x: c.input[0], y: c.input[1] }, c.rot[1]);
    if (result) {
      near(c.force[0], result.x);
      near(c.force[1], result.z);
    } else assert.equal(c.force, null);
    assert.deepEqual(
      raw.log.filter((r) => r.n === n && r.op === 'frame').map((f) => f.gap),
      [1, 2, 3, 4, 5, 6, 8, 10, 15, 20],
    );
  }
});
test('All 24 keyboard cases at eight headings point along measured movement', () => {
  for (let n = 9; n <= 32; n++) {
    const expected = [
        [0, 1],
        [1, 0],
        [-0.70711, 0.70711],
      ][(n - 9) % 3],
      c = cast(n);
    assert.deepEqual(c.input, expected);
    const [u, v] = delta(n),
      [x, z] = c.force;
    near(Math.hypot(u, v), 0.35685, 0.0003);
    assert.ok(u * x + v * z > 0);
    near(u * z - v * x, 0, 0.0001);
  }
  for (const i of [2, 53, 54]) {
    assert.equal(cast(i).force, null);
    assert.deepEqual(delta(i, 20), [0, 0]);
  }
  for (const i of [49, 50, 51, 52]) {
    near(cast(i).force[0], -Math.SQRT1_2 / 2, 0.0001);
    near(cast(i).force[1], Math.SQRT1_2 / 2, 0.0001);
  }
});
test('Walking and unrotated controls isolate the sideways and backward error', () => {
  for (const [walk, simple, step] of [
    [37, 38, 39],
    [87, 86, 85],
  ]) {
    near(delta(walk)[0], -0.2156, 0.0004);
    near(delta(walk)[1], 0);
    near(delta(simple)[0], -0.1569, 0.0004);
    near(delta(simple)[1], 0.2, 0.0002);
    near(delta(step)[0], -0.3568, 0.0004);
    near(delta(step)[1], 0);
  }
  for (const [simple, step] of [
    [42, 43],
    [89, 88],
  ]) {
    assert.ok(delta(simple, 3)[1] > 0);
    assert.ok(delta(step, 3)[1] < -0.77);
  }
});
test('Gamepad route samples include partial, full and over-unit diagonals', () => {
  near(delta(70)[0], -0.1784, 0.0002);
  near(delta(72)[0], -0.3568, 0.0002);
  near(delta(78)[0], -0.1078, 0.0002);
  assert.deepEqual(cast(75).input, [-1, 1]);
  near(Math.hypot(...cast(75).force), 0.5);
  assert.equal(cast(65).force, null);
  assert.deepEqual(cast(66).force, [-0.025, 0]);
  const used = raw.log.filter((r) => r.op === 'cast' && r.mode === 'step' && r.force);
  assert.equal(used.length, 61);
  assert.deepEqual(
    used.filter((c) => pick(c.n, 'frame').state[1] === c.before[1]).map((c) => c.n),
    [56, 69],
  );
  for (const c of used) {
    const [dx, dz] = delta(c.n, 3);
    assert.ok(dx * c.force[0] + dz * c.force[1] > 0);
  }
});
