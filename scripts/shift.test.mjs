import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { execFileSync } from 'node:child_process';
import { unzipSync } from 'fflate';
import { settle } from '../trials/addon-runtime/shift/ledger.mjs';

const { lab, guide } = JSON.parse(readFileSync('trials/addon-runtime/results/shift.json'));
test('Shift compares three load policies with and without daylight', () => {
  for (const pass of [0,1]) {
    const rows = lab.slice(pass*11, pass*11+11);
    for (const id of ['free','held','remote']) {
      const [, , start, max] = rows.find(r => r[0] === id && r[1] === 'start');
      const [, , a, b, loaded] = rows.find(r => r[0] === id && r[1] === 'away');
      const [, , end, settled, repeated, type] = rows.find(r => r[0] === id && r[1] === 'return');
      assert.equal(max, 300);
      assert.equal(b[0]-a[0], 120);
      assert.equal(b[1]-a[1], pass*120);
      assert.equal(b[3]-a[3], id === 'free' ? 0 : 24);
      assert.equal(loaded, id === 'free' ? 0 : 120);
      assert.equal(end[5], 0);
      assert.equal(type, 'shift:press');
      assert.deepEqual(settle({ at: start[1], partial: 0, units: 0 }, end[1]), settled);
      assert.deepEqual(settled, repeated);
      if (id === 'free') continue;
      const [, , before, after] = rows.find(r => r[0] === id && r[1] === 'create');
      assert.equal(before[4], id === 'held' ? 1 : 0);
      assert.deepEqual(after.slice(4), [1,1]);
      assert.equal(after[0]-before[0], id === 'held' ? 1 : 2);
    }
  }
});
test('Shift separates a time command from a save and return', () => {
  const [save, jump, save2, reopen] = lab.slice(22);
  for (const [a,b,delta] of [[save,jump,1200],[save2,reopen,0]]) {
    assert.equal(b[1][1]-a[1][1] - (b[1][0]-a[1][0]), delta);
    assert.deepEqual(b[2], { at: a[1][1], units: 2, partial: 13 });
    assert.deepEqual(settle(b[2], b[1][1]), b[3]);
  }
  assert.equal(reopen[4]-save2[2], 23066);
});
test('Shift replays the same guide ledger across travel, collection and rejoin', () => {
  let state = { at: 133, partial: 15, units: 0 };
  for (const line of guide.slice(0,10)) {
    const [units, cap, gained, partial, period, now] = line.match(/\d+/g).map(Number);
    const next = settle(state, now);
    assert.deepEqual([cap,period,gained], [64,20,next.units-state.units]);
    assert.deepEqual(next, { at: now, units, partial });
    assert.deepEqual(settle(next, now), next);
    state = line.includes('Spent') ? { ...next, units: 0 } : next;
  }
  assert.deepEqual(state, { at: 2095, units: 0, partial: 15 });
  assert.deepEqual(settle(state, 1), state);
  assert.deepEqual(settle(state, 100000), { at: 100000, units: 64, partial: 0 });
  assert.match(guide[10], /Stored 6\/64/);
  assert.match(guide[11], /Stored 1\/64/);
});
test('Shift guide strips periodic block ticks and remote area control', t => {
  const root = mkdtempSync(join(tmpdir(), 'shift-'));
  t.after(() => rmSync(root, {recursive:true, force:true}));
  for (const mode of ['lab','guide']) {
    const dir = join(root, mode);
    execFileSync(process.execPath, ['trials/addon-runtime/shift/build.mjs', mode, dir]);
    const file = n => readFileSync(join(dir, 'behavior_packs/shift', n));
    const c = JSON.parse(file('blocks/press.json'))['minecraft:block'].components;
    if (mode === 'lab') {
      assert.deepEqual(c['minecraft:tick'].interval_range, [5,5]);
      continue;
    }
    assert.ok(!('minecraft:tick' in c));
    const zip = unzipSync(readFileSync(join(dir,'Shift.mcpack')));
    for (const [k,v] of Object.entries(zip)) assert.deepEqual(Buffer.from(v), file(k));
    assert.doesNotMatch(file('scripts/main.js').toString(), /tickingAreaManager|getAbsoluteTime|runCommand/);
  }
});

test('Shift checks both chest pairs against every callback and final settlement', () => {
  const runs = JSON.parse(readFileSync('trials/addon-runtime/results/shift-pair.json'));
  for (const name of ['120','127','flush']) {
    const rows = runs[name], end = rows[0][5];
    assert.deepEqual(rows.at(-1), ['done',end]);
    assert.deepEqual(rows[1][1][1], [33,0,1]);
    for (let i=0; i<4; i++) {
      let state = { at:0, units:0, partial:i%2 ? 12 : 2 };
      const events = rows.filter(r => r[0]==='ticks' && r[1]===i).flatMap(r => r[3]);
      assert.equal(events.find(r => r[0]>31)[0], i<2 ? rows[0][4] : 35);
      for (const [at,partial,added,units] of events) {
        const next = settle(state, at);
        assert.deepEqual([next.partial,next.units-state.units,next.units], [partial,added,units]);
        state = next;
      }
      const box = rows.find(r => r[0]==='box' && r[1]===i);
      assert.deepEqual(box.slice(2), ['minecraft:brick',state.units,26]);
      assert.equal(state.units, name !== '127' && i===0 ? 9 : 10);
      const reads = rows.filter(r => r[0]==='flush' && r[2]===i);
      assert.equal(reads.length, name==='flush' ? 2 : 0);
      for (const [,pass,,at,partial,delta,stock] of reads) {
        const next = settle(state,end);
        assert.deepEqual([at, partial, delta, stock], [end, next.partial, next.units-state.units, 10]);
        if (pass) assert.equal(delta, 0);
        state = next;
      }
    }
  }
});
