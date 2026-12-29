import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { runInNewContext } from 'node:vm';
import { unzipSync } from 'fflate';
import { hopFiles, writeHop } from '../trials/addon-runtime/hop.mjs';

const raw = JSON.parse(readFileSync(new URL('../trials/addon-runtime/results/hop.json', import.meta.url)));
const samples = (n, op) => raw.log.filter((r) => r.n === n && r.op === op);
const button = (n) => samples(n, 'button'),
  boost = (n) => samples(n, 'boost'),
  frames = (n) => samples(n, 'frame');
const near = (a, b, eps = 0.00002) => assert.ok(Math.abs(a - b) < eps, a + ' vs ' + b);
const source = (mode) => hopFiles(mode).get('behavior_packs/hop/scripts/core.js').toString();
const core = source('demo');
const { advance, impulse } = runInNewContext(
  core.replace(/^import .*\n/, '').replaceAll('export function', 'function') + '\n;({advance,impulse})',
);
test('Skylark includes only the standalone BP files and the same core as the measurement build', () => {
  const dir = mkdtempSync(join(tmpdir(), 'hop-wiki-'));
  try {
    const path = join(dir, 'demo.mcpack');
    writeHop(path);
    const files = unzipSync(readFileSync(path));
    assert.equal(Object.keys(files).length, 6);
    for (const [key, bytes] of hopFiles()) {
      if (!key.includes('/')) continue;
      assert.deepEqual(Buffer.from(files[key.replace('behavior_packs/hop/', '')]), bytes);
    }
    assert.throws(() => writeHop(path), { code: 'EEXIST' });
    assert.throws(() => writeHop(join(dir, 'lab.mcpack'), 'lab'));
    assert.throws(() => hopFiles('unknown'));
    assert.deepEqual(JSON.parse(Buffer.from(files['manifest.json'])).dependencies, [
      { module_name: '@minecraft/server', version: '2.12.0' },
    ]);
    const entry = Buffer.from(files['scripts/main.js']).toString();
    assert.doesNotMatch(
      entry + core,
      /teleport|clearVelocity|newbuttonState|scriptEventReceive|console\.warn|setDynamicProperty/,
    );
    assert.match(entry, /applyImpulse\(vector\)/);
    assert.equal(source('lab'), core);
    for (const mode of ['jump', 'dash', 'off']) {
      const fn = Buffer.from(files['functions/hop/' + mode + '.mcfunction']).toString();
      assert.match(fn, /tag @s remove aw:hop_jump/);
      assert.match(fn, /tag @s remove aw:hop_dash/);
      if (mode === 'off') assert.doesNotMatch(fn, /tag @s add/);
      else assert.ok(fn.includes('tag @s add aw:hop_' + mode));
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
test('Handle button-before-takeoff and airborne-first delivery. A fall or stale lift does not arm a boost', () => {
  for (const airborne of [true, false]) {
    const s = {};
    advance(s, 0, true, 0, false);
    assert.equal(advance(s, 1, !airborne, airborne ? 0.42 : 0, true), false);
    assert.equal(advance(s, 2, false, 0.33, false), false);
    assert.equal(advance(s, 4, false, 0.16, true), true);
    assert.equal(advance(s, 5, false, 0.22, false), false);
    assert.equal(advance(s, 8, false, -0.07, true), false);
    advance(s, 15, true, 0, false);
    assert.equal(advance(s, 16, false, 0.42, true), false);
    assert.equal(advance(s, 21, false, 0, true), true);
  }
  const s = {};
  advance(s, 2, true, 0, true);
  advance(s, 3, true, 0, false);
  assert.equal(advance(s, 12, false, 0.3, false), false);
  assert.equal(advance(s, 16, false, 0.01, true), false);
  assert.equal(advance(s, 18, false, -0.14, true), false);
  assert.equal(advance({}, 23, false, 0.12, true), false);
});

test('Shared snippet reuses the gate and impulse calculation and contains only one interval', () => {
  const md = readFileSync(new URL('../src/examples/Hop.mdx', import.meta.url), 'utf8').replaceAll('\r', '');
  assert.ok(
    md.includes(core.split('export function register')[0].replaceAll('export function', 'function').trim()),
  );
  assert.equal(md.split('system.runInterval(').length, 2);
  assert.match(md, /e\?\.newButtonState === ButtonState.Pressed/);
  assert.doesNotMatch(md, /newbuttonState|clearVelocity|setDynamicProperty/);
});
test('Replay all 57 trials from native button edges and interval readings', () => {
  assert.equal(raw.plan.length, 57);
  for (const [op, count] of Object.entries({ setup: 57, frame: 2970, button: 224, boost: 48 }))
    assert.equal(raw.log.filter((x) => x.op === op).length, count);
  for (const [n, label, mode, durations, yaw, lead, path] of raw.plan) {
    const s = samples(n, 'setup')[0],
      // Setup is grounded. In run 52 even the earliest retained sample is already on the way down.
      state = { air: false };
    assert.deepEqual([s.label, s.mode, s.rotation.y, s.gameMode], [label, mode, yaw, 'Survival']);
    assert.equal(button(n).length, durations.length + 1, n + ' delivered every edge');
    assert.equal(path, n >= 31 && n <= 34 ? 'pad' : 'key');
    let count = 0;
    for (const ev of raw.log.filter((row) => row.n === n)) {
      if (ev.op === 'button' || ev.op === 'frame') {
        const v = ev.state ?? ev.before;
        const eligible = advance(state, ev.t, !!v[6], v[4], ev.edge === 'Pressed');
        if (ev.op === 'frame') {
          assert.equal(eligible, false);
          assert.equal(state.air, ev.air);
          assert.equal(state.start, ev.start);
          continue;
        }
        assert.equal(ev.key, 'Jump');
        assert.equal(ev.typo, 'undefined');
        assert.equal(ev.edge, v[8]);
        assert.equal(ev.edge, count++ % 2 ? 'Released' : 'Pressed');
        assert.equal(ev.device, n >= 31 && n <= 53 ? 'Gamepad' : 'KeyboardAndMouse');
        assert.equal(eligible, ev.ready, 'gate ' + n + ' at ' + ev.t);
      }
    }
    assert.deepEqual(
      button(n)
        .filter((e) => e.ready)
        .map((e) => e.t),
      boost(n).map((b) => b.t),
    );
    const first = button(n)[0].before;
    assert.equal(first[6], 0);
    assert.equal(first[4] > 0, n < 51 || n > 53);
    assert.equal(frames(n).at(-1).state[6], 1);
  }
});
test('A single release can trigger the two-edge counter. Holding and stepping off a ledge do not grant a boost', () => {
  assert.deepEqual(
    button(1).map((b) => [b.edge, b.count, b.hit]),
    [
      ['Pressed', 2, false],
      ['Released', 1, true],
    ],
  );
  assert.deepEqual(
    button(2).map((b) => b.count),
    [2, 1, 0, -1],
  );
  assert.equal(button(4)[1].hit, true);
  assert.equal(button(4)[1].edge, 'Released');
  const peak = (n) => Math.max(...frames(n).map((x) => x.state[1])) + 60;
  near(peak(4), 2.89046);
  near(peak(6), 1.2522);
  assert.equal(button(7).length, 2);
  assert.ok(button(7)[1].t - button(7)[0].t >= 30);
  for (const n of [1, 4, 5, 6, 7, 19, 25, 31, 51, 52, 53]) assert.equal(boost(n).length, 0);
  for (const n of [3, 24, 33]) {
    assert.equal(button(n).length, 6);
    assert.equal(boost(n).length, 1);
  }
  for (const n of [12, 26]) {
    const [b1, b2] = boost(n);
    assert.ok(frames(n).some((f) => f.t > b1.t && f.t < b2.t && f.state[6]));
  }
});
test('Immediate velocity is unchanged. Group by measured press tick and vertical speed before comparing height', () => {
  for (const b of raw.log.filter((x) => x.op === 'boost')) {
    assert.deepEqual(b.after, b.before);
    if (b.mode === 'fixed') near(b.vector[1], 0.42);
    if (b.mode === 'jump' || b.mode === 'dash') {
      const v = impulse(b.mode, b.before[4], samples(b.n, 'setup')[0].rotation.y);
      near(b.vector[0], v.x, 0.00004);
      near(b.vector[1], v.y);
      near(b.vector[2], v.z, 0.00004);
    }
  }
  for (const [n, t, vy, rise] of [
    [54, 4, 0.08308, 0.86458],
    [55, 4, 0.08308, 1.26942],
    [56, 9, -0.30154, 0.88521],
    [57, 9, -0.30154, 0.0461],
  ]) {
    const b = boost(n)[0];
    assert.equal(b.t - button(n)[0].t, t);
    near(b.before[4], vy);
    near(
      Math.max(
        ...frames(n)
          .filter((e) => e.t > b.t)
          .map((f) => f.state[1]),
      ) - b.before[1],
      rise,
    );
  }
});
test('The eight stationary dash headings agree with the final offset. Movement changes distance', () => {
  for (const n of [13, 14, 15, 16, 27, 28, 29, 30, 34]) {
    const [x, , z] = frames(n).at(-1).state,
      yaw = (samples(n, 'setup')[0].rotation.y * Math.PI) / 180;
    near(Math.hypot(x - 0.5, z - 0.5), 4.49923, 0.0001);
    near(x - 0.5, -4.49923 * Math.sin(yaw), 0.00025);
    near(z - 0.5, 4.49923 * Math.cos(yaw), 0.00025);
  }
  near(frames(18).at(-1).state[2] - 0.5, 7.99643);
});
