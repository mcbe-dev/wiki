import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import test from 'node:test';
import { azimuthFiles } from '../trials/addon-runtime/azimuth.mjs';
const root = new URL('../trials/addon-runtime/', import.meta.url);
const dir = new URL('../static/img/design/addon-runtime/azimuth/', import.meta.url);
const log = JSON.parse(readFileSync(new URL('results/azimuth.json', root), 'utf8'));
const entries = (key, op) => log[key].filter((x) => x.op === op);
test('Azimuth keeps fixtures out of the player camera demo', () => {
  for (const mode of ['lab', 'switch', 'demo']) {
    const files = azimuthFiles(mode);
    assert.equal(files.size, 4);
    const name = 'behavior_packs/azimuth/';
    const script = files.get(name + 'scripts/main.js');
    const origin = 'azimuth' + (mode === 'demo' ? '' : '-' + mode) + '.js';
    assert.equal(
      script.toString(),
      readFileSync(new URL(origin, root), 'utf8').replaceAll('\r\n', '\n'),
    );
    assert.equal(JSON.parse(files.get(name + 'manifest.json')).dependencies[0].version, '2.12.0');
    if (mode === 'demo') assert.doesNotMatch(script.toString(), /runCommand|fill |setPermutation/);
  }
  assert.throws(() => azimuthFiles('bad'));
});
test('Incoming two-key instructions carry the requested path and both angles', () => {
  for (const k of ['lab', 'switches', 'demo', 'cancel']) {
    const rows = entries(k, k === 'demo' || k === 'cancel' ? 'start' : 'go');
    const wire = log[k + 'Wire'].filter((x) => ![146, 154].includes(x[2]));
    assert.equal(wire.length, rows.length);
    for (const [i, r] of rows.entries()) {
      const [, , len, hex] = wire[i],
        b = Buffer.from(hex, 'hex');
      assert.equal(b.length, len);
      assert.equal(b[6], 1);
      const keys = r.keys || [
        [r.heading ?? r.yaw, 0],
        [r.heading ?? r.end, r.secs ?? 5],
      ];
      assert.equal(b.readFloatLE(7), r.secs ?? 5);
      assert.equal(b[12], 3);
      if (r.path)
        assert.deepEqual(
          Array.from({ length: 9 }, (_, k) => b.readFloatLE(13 + 4 * k)),
          r.path.flat(),
        );
      assert.equal(b[80], keys.length);
      for (const [n, [yaw, t]] of keys.entries()) {
        assert.equal(b.readFloatLE(85 + 23 * n), yaw);
        assert.equal(b.readFloatLE(93 + 23 * n), t);
      }
    }
  }
});
test('Nine completed replay runs show the requested wall in 27 observations', () => {
  assert.deepEqual(
    log.labFrames.slice(41).map((r) => r.samples.map((s) => s[3]).join('')),
    ['NNN', 'WWW', 'NNN', 'EEE', 'SSS', 'WWW', 'NNN', 'NNN', 'SSS'],
  );
  const holds = entries('lab', 'hold');
  assert.equal(holds.length, 10);
  for (const h of holds.slice(4)) {
    const prev = entries('lab', 'go').find((x) => x.n === h.n - 1);
    assert.equal(prev.yaw + h.yaw, 180);
    assert.equal(log.labFrames[h.n - 1].samples[0][3], log.labFrames[h.n - 2].samples[0][3]);
  }
});
test('Retain the mixed 100-tick outcome and distinguish a screen from its requested heading', () => {
  const second = entries('switches', 'go').filter((x) => x.stage === 'B');
  assert.equal(second.length, 36);
  for (const [n, delay, yaw, wall] of [
    [1, 40, 90, 'N'],
    [2, 40, 90, 'N'],
    [4, 45, 90, 'N'],
    [18, 99, 180, 'N'],
    [19, 100, 90, 'W'],
    [23, 120, 90, 'W'],
    [35, 100, 90, 'N'],
  ]) {
    const q = second[n - 1];
    assert.equal(q.dt, delay);
    assert.equal(q.yaw, yaw);
    assert.equal(log.switchesFrames[n - 1].samples[2][3], wall);
  }
  assert.equal(log.switchesFrames[0].samples[3][3], 'N');
  assert.equal(log.switchesFrames[6].samples[1][3], 'W');
});
test('Progress and rotation share the strict first interval check', () => {
  for (const key of ['progress', 'rotation']) {
    const runs = entries('switches', 'test').filter((x) => x.key === key);
    assert.deepEqual(
      runs.map((r) => r.dt),
      [-1, 0, 0.049, 0.05, 0.051, 0.1, 1],
    );
    assert.deepEqual(
      runs.map((r) => r.ok),
      [false, false, false, false, true, true, true],
    );
    assert.match(runs[0].detail, /time 0\.0/);
    assert.match(runs[3].detail, /greater than 0\.05/);
  }
  assert.equal(log.switchesWire.filter((x) => [146, 154].includes(x[2])).length, 6);
});
test('Demo keeps only the last request and stop prevents a follow-up', () => {
  assert.deepEqual(
    entries('demo', 'queue').map((r) => r.yaw),
    [180, 90],
  );
  const starts = entries('demo', 'start');
  assert.deepEqual(
    starts.map((x) => [x.yaw, x.heading]),
    [
      [0, 180],
      [90, 90],
    ],
  );
  assert.equal(starts[1].t - starts[0].t, 120);
  assert.equal(entries('cancel', 'start').length, 1);
  assert.equal(log.cancel.at(-1).op, 'stop');
  assert.equal(log.cancelWire.length, 1);
});
test('Screenshots and wall summaries match the archived captures', () => {
  assert.deepEqual(
    readdirSync(dir).sort(),
    Object.keys(log.images)
      .map((k) => k + '.png')
      .sort(),
  );
  for (const [k, [w, h, sha]] of Object.entries(log.images)) {
    const b = readFileSync(new URL(k + '.png', dir));
    assert.equal(b.readUInt32BE(16), w);
    assert.equal(b.readUInt32BE(20), h);
    assert.equal(createHash('sha256').update(b).digest('hex'), sha);
  }
  for (const group of [...log.labFrames, ...log.switchesFrames])
    for (const [name, , , wall, , middle, digest] of group.samples) {
      const v = Math.max(...middle);
      assert.equal(wall, v > 7 ? 'SWNE'[middle.indexOf(v)] : '?');
      if (log.images[name]) assert.equal(log.images[name][2], digest);
    }
});
