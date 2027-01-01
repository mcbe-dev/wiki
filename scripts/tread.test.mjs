import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { unzipSync } from 'fflate';
import { treadFiles, writeTread } from '../trials/addon-runtime/tread.mjs';

const read = (p) => readFileSync(new URL('../' + p, import.meta.url));
const data = JSON.parse(read('trials/addon-runtime/results/tread.json'));
const { raw } = data;
const close = (a, b, tolerance = 0.000011) => assert.ok(Math.abs(a - b) <= tolerance, `${a} vs ${b}`);
const along = (x, z, yaw) => z * Math.cos((yaw * Math.PI) / 180) - x * Math.sin((yaw * Math.PI) / 180);
const bp = 'behavior_packs/tread/',
  rp = 'resource_packs/tread/';
test('Tread has a script-free demo whose expressions match the shared example', () => {
  const demo = treadFiles(),
    lab = treadFiles('lab');
  const manifest = JSON.parse(demo.get(bp + 'manifest.json'));
  assert.deepEqual(
    manifest.modules.map((x) => x.type),
    ['data'],
  );
  assert.equal(manifest.dependencies[0].uuid, JSON.parse(demo.get(rp + 'manifest.json')).header.uuid);
  assert.equal(
    JSON.parse(lab.get(bp + 'manifest.json')).dependencies.find((x) => x.module_name === '@minecraft/server')
      .version,
    '2.12.0',
  );
  assert.ok(!demo.has(bp + 'scripts/main.js') && lab.has(bp + 'scripts/main.js'));
  const desc = JSON.parse(demo.get(rp + 'entity/tread.entity.json'))['minecraft:client_entity'].description;
  const sample = read('src/examples/Tread.mdx')
    .toString()
    .split(/\x60{3}(?:json)?/)[1];
  assert.deepEqual(desc.scripts, JSON.parse(sample).scripts);
  const wheels = JSON.parse(demo.get(rp + 'animations/tread.animation.json')).animations[
    desc.animations.roll
  ];
  assert.equal(Object.keys(wheels.bones).length, 4);
  for (const wheel of Object.values(wheels.bones)) assert.deepEqual(wheel.rotation, ['v.spin', 0, 0]);
  assert.throws(() => treadFiles('test'));
  const dir = mkdtempSync(join(tmpdir(), 'tread-'));
  try {
    const path = join(dir, 'tractor.mcaddon');
    assert.throws(() => writeTread(path, 'lab'));
    writeTread(path);
    assert.throws(() => writeTread(path));
    const files = unzipSync(readFileSync(path));
    assert.equal(Object.keys(files).length, demo.size - 2);
    for (const [name, bytes] of demo) {
      if (!name.includes('/')) continue;
      assert.deepEqual(Buffer.from(files[name.replace(bp, 'TreadBP/').replace(rp, 'TreadRP/')]), bytes);
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
test('Tread forward component separates reverse from strafing in five headings and two motion modes', () => {
  assert.ok(!raw.some((x) => x.op === 'fail'));
  const cases = raw.filter((r) => r.op === 'setup' && r.speed === 0.06);
  assert.equal(cases.length, 10);
  for (const mode of ['step', 'push']) {
    assert.deepEqual(
      cases
        .filter((r) => r.mode === mode)
        .map((x) => x.yaw)
        .sort((a, b) => a - b),
      [-90, 0, 45, 90, 180],
    );
  }
  for (const { n, label, yaw, lanes } of cases) {
    const start = raw.find((q) => q.n === n && q.stage === 'base').rows;
    const end = raw.find((q) => q.n === n && q.stage === 'settled').rows;
    assert.deepEqual(lanes, ['front', 'back', 'right', 'stop', 'left']);
    assert.equal(end.length, 5);
    const colors = end.map(([x, , z], i) => {
      const dx = x - start[i][0],
        dz = z - start[i][2];
      const f = along(dx, dz, yaw);
      if (i === 0) assert.ok(f > 1);
      else if (i === 1) assert.ok(f < -1);
      else close(f, 0, 0.00002);
      const moving = Math.hypot(dx, dz) > 1;
      assert.equal(moving, i !== 3);
      return (moving ? 'G' : 'Y') + (f > 0.005 ? 'G' : f < -0.005 ? 'R' : 'Y') + 'YY';
    });
    assert.deepEqual(colors, data.overview[label]);
  }
  for (const key of ['p005', 's005', 'zero']) assert.ok(data.overview[key].every((x) => x[1] === 'Y'));
  assert.equal(Object.keys(data.overview).length, 14);
});
test('Tread rider samples include coasting and lateral movement', () => {
  const cases = raw.filter((x) => x.op === 'seatSetup');
  assert.deepEqual(
    cases.map((x) => x.label),
    ['idle', 'w1', 's1', 'a1', 'd1'],
  );
  for (const { n, label } of cases) {
    const rows = raw.filter((x) => x.op === 'ridden' && x.n === n);
    const report = data.ridden[label];
    assert.equal(rows.length, 115);
    const held = rows.filter((x) => x.keys.some((k) => k !== 0));
    assert.equal(held.length, report.held);
    for (const sample of held) assert.deepEqual(sample.keys, report.keys);
    assert.ok(rows.every((q, i) => q.i === i + 1 && q.riders === 1 && q.state[6] === report.yaw));
    const a = rows[0].state,
      b = rows.at(-1).state;
    assert.deepEqual(b.slice(3, 6), [0, 0, 0]);
    close(b[0] - a[0], report.x);
    close(b[2] - a[2], report.z);
    close(along(b[0] - a[0], b[2] - a[2], b[6]), report.along);
    assert.equal(data.riderColor[label][1], report.along > 0.005 ? 'G' : report.along < -0.005 ? 'R' : 'Y');
  }
});
test('Tread hub/marker angles match half a block of travel on both axles', () => {
  const n = raw.find((x) => x.label === 'pins').n;
  const settled = raw.find((x) => x.stage === 'settled' && x.n === n).rows;
  for (const [name, i] of [
    ['still', 3],
    ['plus', 0],
    ['minus', 1],
  ]) {
    const move = settled[i][2] - 0.5;
    const [hubs, pins, angles] = data.wheel[name];
    assert.equal(angles.length, 2);
    for (const [j, angle] of angles.entries()) {
      const [x, y] = hubs[j],
        [u, v] = pins[j];
      close((Math.atan2(x - u, y - v) * 180) / Math.PI, angle, 0.006);
      close(angle, (move * 180) / (0.375 * Math.PI), move === 0 ? 2.1 : 0.31);
    }
  }
  assert.equal(data.files.length, 30);
  for (const file of data.files) {
    const bytes = read('static/img/design/addon-runtime/tread/' + file);
    assert.ok(bytes.length > 1000 && bytes[0] === (file.endsWith('.png') ? 137 : 255));
  }
});
