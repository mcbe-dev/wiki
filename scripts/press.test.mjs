import assert from 'node:assert/strict';
import test from 'node:test';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { unzipSync } from 'fflate';

const root = fileURLToPath(new URL('../trials/addon-runtime/press/', import.meta.url));
const read = path => readFileSync(join(root, path), 'utf8');
const data = JSON.parse(read('../results/press.json'));
const bowls = { bowl: 1, cookie: 4, glass_bottle: 1 };

function counts(slots, ground = []) {
  const totals = {};
  for (const [id, n] of [...slots.map(([, id, n]) => [id, n]), ...ground]) {
    totals[id] = (totals[id] ?? 0) + n;
  }
  return totals;
}

test('published recipe matches playable BP and example, no lab script or test controls', () => {
  const temp = mkdtempSync(join(tmpdir(), 'crumb-'));
  try {
    const dir = join(temp, 'demo');
    execFileSync(process.execPath, [join(root, 'build.mjs'), dir]);
    const files = unzipSync(readFileSync(join(dir, 'Crumb.mcpack')));
    assert.deepEqual(Object.keys(files).sort(), ['manifest.json', 'recipes/press.json', 'recipes/twin.json']);
    assert.equal(JSON.parse(Buffer.from(files['manifest.json']).toString()).dependencies, undefined);
    const text = read('../../../src/examples/CrumbPress.mdx');
    assert.deepEqual(JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1)), JSON.parse(read('press.json')));
    for (const file of ['press.json', 'twin.json']) {
      assert.equal(Buffer.from(files['recipes/' + file]).toString(), read(file));
      const outputs = JSON.parse(read(file))['minecraft:recipe_shaped'].result;
      const id = file === 'press.json' ? 'press-room' : 'twin-room';
      const actual = data.pulseA.find(r => r[0] === 'end' && r[1] === id);
      assert.deepEqual(actual[5][2], outputs.map(({ item, count = 1 }, i) => [i, item.slice(10), count]));
    }
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
});

test('extra results survive partial storage with identical totals across two pulse runs', () => {
  for (const run of [data.pulseA, data.pulseB]) {
    const finished = Object.fromEntries(run.filter(r => r[0] === 'end').map(r => [r[1], r]));
    assert.equal(Object.keys(finished).length, 13);
    for (const [mode, slots] of Object.entries({ room: 3, air: 0, full: 0, one: 1, two: 2, near: 1 })) {
      const [, , , , input, barrel, ground] = finished['press-' + mode];
      const stored = barrel?.[2] ?? [];
      assert.equal(stored.length, slots);
      const totals = counts(stored, ground);
      if (mode === 'near') totals.cookie -= 62;
      assert.deepEqual(totals, bowls);
      assert.deepEqual(input, []);
    }
    assert.deepEqual(finished['press-near'][5][2], [[0, 'cookie', 64]]);
    assert.deepEqual(finished['press-two'][5][2], [[0, 'cookie', 4], [1, 'bowl', 1]]);
    assert.deepEqual(finished['loose-room'][5][2], [[0, 'cookie', 4]]);
    assert.deepEqual(finished['single-room'][5][2], [[0, 'cookie', 4]]);
    assert.equal(finished['none-room'][4].length, 4);
    assert.equal(finished.repeat1[4].length, 4);
    assert.deepEqual(finished.repeat2[4], []);
    assert.deepEqual(finished.repeat2[5], data.manualLever.at(-1)[4]);
  }
  assert.deepEqual(data.manualLever[2], data.manualLever[3]);
});

test('bench evidence keeps missed placements and distinguishes single and stacked bowls', () => {
  assert.equal(data.bench.filter(row => row[0] === 'placement-incomplete').length, 5);
  const one = counts(data.oneBowl.at(-1)[4]);
  const two = counts(data.twoBowls.at(-1)[4]);
  assert.deepEqual(one, { ...bowls, cocoa_beans: 2, wheat: 2, honey_bottle: 2 });
  assert.deepEqual(two, { cookie: 12, bowl: 2, glass_bottle: 3 });
  const three = data.bench.find(([state, row]) => state === 'measured' && row[1] === 'kit press 3');
  assert.deepEqual(counts(three[2][4]), { cookie: 12, bowl: 3, glass_bottle: 3 });
  const full = data.bench.find(([, row]) => row[1] === 'kit press 3 full');
  assert.deepEqual(counts(full[2][4], full[2][5]), { ...one, bowl: 3 });
});
