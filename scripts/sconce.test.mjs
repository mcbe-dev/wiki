import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { unzipSync } from 'fflate';
import { build } from '../trials/addon-runtime/sconce/build.mjs';

test('Sconce swaps paths without changing definitions and ships only the probe', t => {
  const base = mkdtempSync(join(tmpdir(), 'sconce-'));
  t.after(() => rmSync(base, { recursive: true, force: true }));
  for (const mode of ['a', 'b', 'guide']) build(mode, join(base, mode));
  const file = (mode, f) => readFileSync(join(base, mode, 'behavior_packs/sconce', f));
  for (const id of ['one', 'two', 'deep', 'newer', 'seven', 'off']) {
    const folder = id === 'deep' ? 'other/lamps/' : 'other/';
    const path = root => 'blocks/' + (id === root ? '' : folder) + id + '.json';
    const bytes = file('a', path('one'));
    assert.deepEqual(bytes, file('b', path('two')));
    const block = JSON.parse(bytes)['minecraft:block'];
    assert.equal(block.description.identifier, 'sconce:' + id);
    assert.equal(block.components['minecraft:light_emission'], ({ seven: 7, off: 0 })[id] ?? 15);
  }
  assert.deepEqual(file('a', 'scripts/main.js'), file('b', 'scripts/main.js'));
  const zip = unzipSync(readFileSync(join(base, 'guide/Sconce.mcpack')));
  assert.deepEqual(Object.keys(zip).sort(), ['manifest.json', 'scripts/main.js']);
  for (const [name, data] of Object.entries(zip)) assert.deepEqual(Buffer.from(data), file('guide', name));
});

test('Sconce reports block identity immediately and light at each sampled tick', () => {
  const results = JSON.parse(readFileSync('trials/addon-runtime/results/sconce.json'));
  assert.deepEqual(results.A.slice(0, 10), results.B.slice(0, 10));
  for (const rows of [results.A, results.B]) {
    assert.deepEqual(rows[9], ['done', 9]);
    assert.equal(new Set(rows.slice(0, 9).map(r => r[1])).size, 9);
    for (const [kind, id, samples] of rows) {
      if (kind === 'done') continue;
      assert.deepEqual(samples.map(s => s[0]), [0, 1, 5, 20]);
      const light = ['minecraft:stone', 'minecraft:air', 'sconce:off'].includes(id) ? 0 : id === 'sconce:seven' ? 7 : 15;
      for (const [tick, actual, total, sky] of samples) {
        assert.equal(actual, id);
        assert.deepEqual(sky, [0,0,0,0]);
        if (tick) assert.deepEqual(total, [0, ...[1,2,3].map(x => Math.max(0, light - x))]);
      }
    }
    assert.deepEqual(rows[5][2][0][2], [0,14,13,12]);
    assert.deepEqual(rows[8][2][0][2], [15,14,13,12]);
  }
  assert.match(results.guide[0], /0\/0(   14\/0){6}$/);
  assert.match(results.guide[1], /0\/0(   15\/15){5}   14\/14$/);
});
