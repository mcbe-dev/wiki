import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { runInNewContext } from 'node:vm';
import { unzipSync } from 'fflate';
import { files, generate } from '../trials/addon-runtime/twins.mjs';

const base = 'trials/addon-runtime/';
const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8').replaceAll('\r', '');
const record = JSON.parse(read(base + 'results/twins.json'));
const { trial } = record;
const source = read(base + 'twins.js');
const lab = read(base + 'twins-lab.js');
const first = (group, stage) => trial.find(r => r[1] === group && r[2] === stage);
const steady = trial.filter(r => r[2] === 'steady');
const sizes = r => r[3].map(b => b[2] ?? 0);
const pos = ([x, y, z]) => ({ x, y, z });
const key = p => [p.x, p.y, p.z].join();
const sampleOf = ([kind, face, size]) => size ?
  { type: 'minecraft:' + (kind === 't' ? 'trapped_chest' : 'chest'), face, size } : { type: 'minecraft:air' };
const normal = { type: 'minecraft:chest', size: 54, face: 'north' };
const air = { type: 'minecraft:air' };
function loadScript() {
  const jobs = [], api = { jobs };
  const system = { runTimeout(fn, delay) { jobs.push({ fn, delay }); } };
  const world = { beforeEvents: { playerInteractWithBlock: { subscribe(fn) { api.use = fn; } } } };
  runInNewContext(source.replace(/^import .*;$/m, '').replaceAll('export ', '') +
    '\nObject.assign(api, { tracePair, forcedPartners, sample });', { system, world, api });
  return api;
}
const { tracePair, forcedPartners, sample } = loadScript();

test('the lab alone can place blocks and probe real slots', () => {
  const entries = files(true);
  const toText = p => entries['behavior_packs/probe/' + p].toString().replaceAll('\r', '');
  const manifest = JSON.parse(toText('manifest.json'));
  assert.equal(manifest.modules[1].entry, 'scripts/twins-lab.js');
  assert.equal(toText('scripts/twins-lab.js'), lab);
  assert.equal(toText('scripts/twins.js'), source);
  assert.ok(lab.includes('Use a fresh flat Creative test world'));
  assert.ok(lab.includes('finally {') && lab.includes('b.setItem(slot, saved[j])'));
  assert.ok(lab.indexOf('const before = read(cells)') < lab.indexOf('b.setItem(slot, probe)'));
  assert.doesNotMatch(source, /getItem\(|setItem\(|getSlot\(|setPermutation\(|runCommand\(|\.getDynamicProperty\(/);
});

test('fresh inventory wrappers failed identity even on the original block', () => {
  const r = first('empty', 'api');
  assert.deepEqual(r[3], { facing_direction: 2, 'minecraft:cardinal_direction': 'north' });
  assert.ok(r[4].includes('minecraft:inventory'));
  assert.deepEqual(r.slice(5), [false, false]);
});

test('every initial inference can be replayed from block type and capacity', () => {
  assert.equal(trial.length, 170);
  assert.equal(steady.length, 19);
  const count = { pair: 0, single: 0, unresolved: 0, limit: 0 };
  for (const [, name, , before, , hits, restored] of steady) {
    assert.equal(restored, true);
    const cells = first(name, 'layout')[3].map(pos);
    const map = new Map(cells.map((p, i) => [key(p), sampleOf(before[i])]));
    for (const [i, cell] of cells.entries()) {
      const seen = new Set();
      const result = tracePair(cell, p => {
        assert.equal(p.y, cell.y);
        assert.ok(!seen.has(key(p)));
        seen.add(key(p));
        return map.get(key(p)) ?? air;
      });
      assert.ok(seen.size <= 65);
      const index = result.partner && cells.findIndex(p => key(p) === key(result.partner));
      const expected = index ?? result.reason ?? result.status;
      assert.equal(before[i][3], expected, name + ' block ' + i);
      if (result.status === 'pair') {
        assert.deepEqual(hits[i], [index], name + ' shared slots');
        assert.deepEqual(hits[index], [i], name + ' reciprocal');
      } else if (result.status === 'single') assert.deepEqual(hits[i], []);
      count[result.reason ?? result.status]++;
    }
  }
  assert.deepEqual(count, { pair: 84, single: 6, unresolved: 16, limit: 18 });
});

test('identical empty and full chests reveal the same adjacent pairs', () => {
  const empty = first('empty', 'steady'), full = first('full', 'steady');
  assert.deepEqual(empty[4], Array(6).fill(54));
  assert.deepEqual(full[4], Array(4).fill(0));
  assert.deepEqual(empty[5], [[1], [0], [3], [2], [5], [4]]);
  assert.deepEqual(full[5], empty[5].slice(0, 4));
  assert.deepEqual(first('reverse', 'steady')[5], empty[5]);
  assert.deepEqual(first('kinds', 'steady')[5], empty[5]);
  assert.deepEqual(first('trapped', 'steady')[5], full[5]);
  assert.deepEqual(first('bend', 'steady')[5], full[5]);
  assert.deepEqual(sizes(first('inward', 'steady')), [27, 54, 54, 27]);
  assert.deepEqual(first('inward', 'steady')[5], [[], [2], [1], []]);
  assert.deepEqual(sizes(first('ends', 'steady')), [27, 27, 27, 27]);
  assert.ok(trial.filter(r => Array.isArray(r[5]) && typeof r[6] === 'boolean').every(r => r[6]));
});

test('a click broke the link immediately and re-placement restored it', () => {
  const pre = first('empty', 'pre3'), post = first('empty', 'broke3');
  assert.equal(pre[0], post[0]);
  assert.deepEqual(sizes(pre), Array(6).fill(54));
  for (const n of [0, 1, 3, 20]) {
    const r = first('empty', 'broke3' + (n ? '+' + n : ''));
    assert.equal(r[0] - pre[0], n);
    assert.deepEqual(sizes(r), [54, 54, 0, 27, 54, 54]);
    assert.deepEqual(sizes(first('empty', 'placedAt3' + (n ? '+' + n : ''))), Array(6).fill(54));
  }
  const clicks = trial.filter(r => r[1] === 'use' && r[3][0] === 4 && r[3][2] === 2);
  assert.deepEqual(clicks.map(r => r[4].status), ['single', 'pair']);
  assert.equal(clicks[1][4].partner.x, 3);
});

test('the two adjacent survivors of separate pairs stayed single across reopening', () => {
  const after = first('broken', 'later5');
  assert.equal(after[0] - first('broken', 'remove5')[0], 20);
  assert.deepEqual(sizes(after), [54, 54, 0, 27, 27, 0]);
  assert.deepEqual(after[5], [[1], [0], null, [], [], null]);
  const restored = trial.find(r => r[0] > 30543 && r[1] === 'broken' && r[2] === 'check');
  assert.deepEqual(sizes(restored), sizes(after));
});

test('equal states and empty counts supported different pairings until save', () => {
  const x = first('gridX', 'rotated'), z = first('gridZ', 'rotated');
  const states = first('gridX', 'rotated-states')[3];
  assert.deepEqual(states, first('gridZ', 'rotated-states')[3]);
  assert.deepEqual(states, Array(4).fill({ facing_direction: 2, 'minecraft:cardinal_direction': 'north' }));
  assert.deepEqual(x[3], z[3]);
  assert.deepEqual(x[4], z[4]);
  assert.deepEqual(z[4], [54, 54, 54, 54]);
  assert.deepEqual(x[5], [[1], [0], [3], [2]]);
  assert.deepEqual(z[5], [[2], [3], [0], [1]]);
  for (const r of [x, z]) {
    assert.ok(r[3].every(cell => cell[3] === 'unresolved'));
    assert.deepEqual(first(r[1], 'loaded')[5], r[5]);
  }
  assert.equal(first('gridZ', 'loaded')[0], 30055);
  const after = first('gridZ', 'loaded-skip');
  assert.equal(after[0], 30543);
  assert.deepEqual(sizes(after), Array(4).fill(27));
  assert.deepEqual(trial.find(r => r[0] === 30543 && r[1] === 'gridX' && r[2] === 'loaded')[5], x[5]);
  assert.deepEqual(first('turn', 'later')[5], x[5]);
  assert.deepEqual(sizes(trial.find(r => r[0] > 30543 && r[1] === 'turn' && r[2] === 'check')), [27, 27, 54, 54]);
});

test('a visible 54-slot half outlived access to its peer on either side of X 16', () => {
  for (const [name, x, west] of [['westbound', -56, true], ['eastbound', 88, false]]) {
    const split = first(name, x), hold = first(name, 'hold');
    assert.equal(hold[0] - split[0], 50);
    for (const r of [split, hold, first(name, 'home0')]) {
      assert.deepEqual(r.slice(3, 5), [west, !west]);
      assert.deepEqual(r[5].slice(west ? 3 : 0, west ? 6 : 3), [null, null, null]);
      assert.deepEqual(r[5].filter(Boolean), Array(3).fill(['c', 'north', 54, 'unloaded']));
    }
    for (const n of [1, 3, 20, 80]) {
      const r = first(name, 'home' + n);
      assert.equal(r[0] - hold[0], n);
      assert.deepEqual(r.slice(3, 5), [true, true]);
      assert.deepEqual(r[5], first('seam', 'steady')[3]);
    }
  }
});

test('the eliminator agrees with exhaustive perfect matchings on every 3 by 4 footprint', () => {
  const enumeration = (edges, vertices, pairs, answers) => {
    if (answers.length > 1) return;
    if (!vertices.length) { answers.push([...pairs]); return; }
    const i = vertices[0];
    for (const j of edges[i]) {
      if (!vertices.includes(j)) continue;
      pairs[i] = j;
      pairs[j] = i;
      enumeration(edges, vertices.filter(k => k !== i && k !== j), pairs, answers);
    }
  };
  for (let mask = 1; mask < 4096; mask++) {
    const cells = Array.from({ length: 12 }, (_, i) => i).filter(i => mask & (1 << i));
    const edges = cells.map(v => cells.flatMap((u, i) =>
      Math.abs(u % 4 - v % 4) + Math.abs((u >> 2) - (v >> 2)) === 1 ? [i] : []));
    const answers = [];
    enumeration(edges, [...cells.keys()], [], answers);
    const result = forcedPartners(edges);
    if (answers.length === 1) assert.deepEqual([...result], answers[0]);
    else assert.equal(result, undefined);
  }
});

test('unloaded chunks, exceptions, missing components and unsupported sizes never produce a pair', () => {
  const origin = pos([-1, 65, 0]);
  const fail = () => { throw Error('read failed'); };
  assert.equal(sample({ isChunkLoaded: () => false, getBlock: fail }, origin), undefined);
  assert.equal(sample({ isChunkLoaded: () => true, getBlock: fail }, origin), undefined);
  const block = { isValid: true, typeId: normal.type, getComponent: () => undefined };
  assert.equal(sample({ isChunkLoaded: () => true, getBlock: () => block }, origin), undefined);
  assert.equal(tracePair(origin, p => p.x === 0 ? undefined : normal).reason, 'unloaded');
  assert.equal(tracePair(origin, () => ({ ...normal, size: 55 })).reason, 'state');
  assert.equal(tracePair(origin, p => p.x === -1 && p.z === 0 ? normal : air).reason, 'unresolved');
  assert.equal(tracePair(origin, p => p.z || ![-1, 0].includes(p.x) ? air :
    { ...normal, type: p.x ? normal.type : 'minecraft:trapped_chest' }).reason, 'unresolved');
});

test('the key defers changes, suppresses repeats and leaves ordinary use alone', () => {
  const { jobs, use } = loadScript();
  const messages = [];
  const d = { id: 'overworld', isChunkLoaded: () => true, getBlock: p => {
    if (p.z || ![-1, 0].includes(p.x)) return { isValid: true, typeId: air.type };
    return { isValid: true, typeId: normal.type, permutation: { getState: () => normal.face },
      getComponent: () => ({ container: { isValid: true, size: 54 } }) };
  } };
  const player = { dimension: d, isValid: true, id: 1,
    onScreenDisplay: { setActionBar: data => messages.push(data.rawtext) } };
  const event = { player, isFirstEvent: true, block: { typeId: normal.type, dimension: d, location: pos([-1, 65, 0]) } };
  use(event);
  assert.equal(event.cancel, undefined);
  event.itemStack = { typeId: 'aw:twin_key' };
  use({ ...event, isFirstEvent: false });
  assert.equal(jobs.length, 0);
  use(event);
  assert.equal(event.cancel, true);
  assert.equal(jobs[0].delay, 3);
  jobs.shift().fn();
  assert.equal(messages[0][0].translate, 'aw.twins.pair');
  assert.equal(messages[0][1].text.trim(), '-1 65 0  ↔  0 65 0');
  use(event);
  d.isChunkLoaded = p => p.x < 0;
  jobs.shift().fn();
  assert.equal(messages[1][0].translate, 'aw.twins.unknown');
  assert.equal(messages[1][1].text, '');
  use(event);
  use(event);
  jobs.shift().fn();
  player.isValid = false;
  jobs.shift().fn();
  assert.equal(messages.length, 2);
});

test('the distributable packs contain only the key and its resources', () => {
  const dir = mkdtempSync(join(tmpdir(), 'twins-'));
  try {
    const dest = join(dir, 'Twins.mcaddon');
    generate(dest, true);
    assert.throws(() => generate(dest, true), { code: 'EEXIST' });
    const archive = unzipSync(readFileSync(dest));
    const bp = unzipSync(archive['Twins-BP.mcpack']), rp = unzipSync(archive['Twins-RP.mcpack']);
    const txt = x => Buffer.from(x).toString('utf8').replaceAll('\r', '');
    const manifest = JSON.parse(txt(bp['manifest.json']));
    assert.deepEqual(manifest.header.min_engine_version, [1, 26, 70]);
    assert.equal(manifest.dependencies[0].uuid, JSON.parse(txt(rp['manifest.json'])).header.uuid);
    assert.deepEqual(manifest.dependencies[1], { module_name: '@minecraft/server', version: '2.12.0' });
    assert.deepEqual(Object.keys(bp).sort(), ['items/twin_key.json', 'manifest.json', 'scripts/twins.js']);
    assert.equal(txt(bp[manifest.modules[1].entry]), source);
    assert.equal(JSON.parse(txt(bp['items/twin_key.json']))['minecraft:item'].description.identifier, 'aw:twin_key');
    assert.ok(rp['textures/aw/twin_key.png']);
    for (const lang of ['ko_KR', 'en_US']) for (const id of ['pair', 'unknown', 'single'])
      assert.ok(txt(rp['texts/' + lang + '.lang']).includes('aw.twins.' + id + '='));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('the bilingual pages use the actual eliminator and the captures match their file formats', () => {
  const snippet = read('src/examples/Twins.mdx').split('\n').slice(1, -2).join('\n').trim();
  assert.ok(snippet.includes('export function forcedPartners') && source.includes(snippet));
  for (const prefix of ['docs/', 'i18n/en/docusaurus-plugin-content-docs/current/']) {
    const page = read(prefix + 'scripting/entities-and-components.mdx');
    for (const ref of ['<Twins />', 'twins/survey.jpg', 'twins/single.png', 'twins/rotated.png',
      'twins/reopened.png', 'twins/defer.jpg', 'results/twins.json', '#pairing-adjacent-double-chests'])
      assert.ok(page.includes(ref));
  }
  assert.equal(new Set(record.screens).size, 17);
  for (const name of record.screens) {
    const bytes = readFileSync(new URL('../static/img/design/addon-runtime/twins/' + name, import.meta.url));
    assert.ok(bytes.length > 1000);
    assert.equal(bytes.readUInt16BE(), name.endsWith('.jpg') ? 0xffd8 : 0x8950);
  }
});
