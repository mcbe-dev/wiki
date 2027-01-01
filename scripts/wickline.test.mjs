import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { runInNewContext } from 'node:vm';
import { unzipSync } from 'fflate';
import { block, build, packs } from '../trials/addon-runtime/wickline.mjs';

const file = path => readFileSync(new URL('../' + path, import.meta.url));
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const run = JSON.parse(file('trials/addon-runtime/results/wickline.json'));
const log = run.contentLog.map(s => JSON.parse(s.split('AW-WICKLINE ')[1]));
const sample = name => log.find(s => s.kind === 'sample' && s.case === name);
const action = tag => run.observations.find(o => o.tag === tag);
const demo = packs('wicks').behavior_packs;
const core = demo['scripts/wickline.js'];

test('Wickline package matches the two Survival packs byte for byte', () => {
  const root = mkdtempSync(join(tmpdir(), 'wickline-'));
  try {
    const out = join(root, 'new');
    build(out);
    assert.throws(() => build(out), { code: 'EEXIST' });
    const bundle = unzipSync(readFileSync(join(out, 'Wickline.mcaddon')));
    assert.deepEqual(Object.keys(bundle).sort(), ['Wickline-BP.mcpack', 'Wickline-RP.mcpack']);
    const hashes = {};
    for (const [name, type] of [['BP', 'behavior_packs'], ['RP', 'resource_packs']]) {
      const inner = unzipSync(bundle['Wickline-' + name + '.mcpack']);
      for (const [path, bytes] of Object.entries(inner)) hashes[type + '/' + path] = hash(bytes);
    }
    assert.deepEqual(hashes, run.released);
    assert.equal(demo['manifest.json'].dependencies.find(d => d.module_name === '@minecraft/server').version, '2.12.0');
    assert.equal(core, packs('flick').behavior_packs['scripts/wickline.js']);
    assert.doesNotMatch(demo['scripts/main.js'] + core, /AW-WICKLINE|runCommand|scriptEventReceive/);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('manual flag, power input and lamp emission are independent', () => {
  const button = block('switch')['minecraft:block'];
  const lamp = block('lamp')['minecraft:block'];
  assert.deepEqual(button.components['minecraft:redstone_consumer'], { min_power: 0, propagates_power: false });
  assert.equal(button.permutations[0].condition, "q.block_state('aw:manual')");
  assert.equal(lamp.permutations[0].condition, "q.block_state('aw:lit')");
  const variants = [lamp.components, lamp.permutations[0].components];
  assert.deepEqual(variants.map(v => v['minecraft:light_emission']), [0, 15]);
  assert.deepEqual(variants.map(v => v['minecraft:material_instances'].pane.texture), ['aw_wickline_dark', 'aw_wickline_light']);
  const sync = runInNewContext(core.replace(/^import .*;/, '').replaceAll('export function', 'function') + '\nsync');
  for (const manual of [false, true]) for (const powered of [false, true]) {
    const source = { permutation: { getAllStates: () => ({ 'aw:manual': manual, 'aw:powered': powered }) } };
    let writes = 0;
    let lit = !(manual || powered);
    const target = {
      permutation: { getAllStates: () => ({ 'aw:lit': lit }), withState: (key, value) => ({ key, value }) },
      setPermutation({ key, value }) { assert.equal(key, 'aw:lit'); lit = value; writes++; },
    };
    assert.equal(sync(source, target), manual || powered);
    sync(source, target);
    assert.equal(lit, manual || powered);
    assert.equal(writes, 1);
  }
});

test('four input combinations and two reloads agree with three sky-free light samples', () => {
  assert.equal(log.filter(e => e.kind === 'sample').length, 31);
  for (const [name, manual, power] of [
    ['manual', true, 0], ['both', true, 15], ['powered', false, 15], ['power-off', false, 0],
    ['restore-power', false, 15], ['cut-after-join', false, 0], ['restore-latch', true, 0],
  ]) {
    const s = sample(name);
    const on = manual || power > 0;
    assert.equal(s.power, power);
    assert.equal(s.source.states['aw:manual'], manual);
    assert.equal(s.source.states['aw:powered'], power > 0);
    assert.equal(s.lamp.states['aw:lit'], on);
    assert.deepEqual(s.light, on ? [[14, 0], [13, 0], [12, 0]] : [[0, 0], [1, 0], [2, 0]]);
  }
  assert.deepEqual(action('manual').packets.slice(-2).map(p => [p[0], p[3][0], p[4]]),
    [[18486, 0, 4105848763], [18486, 8, 1419460592]]);
});

test('one lever use produced duplicate rising callbacks and a manual change repeated the power report', () => {
  assert.equal(action('both').packets.filter(p => p[2] === 'use').length, 1);
  const seen = log.filter(e => e.kind === 'power' && [29204, 29206, 29348].includes(e.tick));
  assert.deepEqual(seen.map(e => [e.previous, e.power, e.on]), Array(3).fill([0, 15, true]));
  assert.ok(log.some(e => e.kind === 'power' && e.previous === 0 && e.power === 0 && e.on));
});

test('only the current pair changes, even with ambient light or a replacement block', () => {
  assert.equal(sample('occupied').source.link.x, 8);
  assert.equal(sample('occupied').other.link, null);
  const moved = sample('new-pair');
  assert.equal(moved.source.link.x, 12);
  assert.equal(moved.other.link.x, 0);
  assert.equal(moved.lamp.states['aw:lit'], false);
  assert.equal(moved.other.states['aw:lit'], true);
  assert.deepEqual(moved.light, [[10, 0], [11, 0], [12, 0]]);
  for (const name of ['detach', 'break-target', 'after-break', 'break-retry', 'clean']) assert.equal(sample(name).links, 0);
  assert.equal(sample('after-break').other.type, 'minecraft:stone');
  assert.equal(sample('break-retry').lamp.states['aw:lit'], false);
});

test('Survival used top-face placements 18 blocks apart and an actual power cut after rejoin', () => {
  assert.equal(run.observations.length, 41);
  for (const [tag, x] of [['set-switch', 0], ['set-lamp', 18], ['set-lever', -1]]) {
    const [use, update] = action(tag).packets;
    assert.deepEqual(use.slice(2, 5), ['use', [x, -61, 3], 1]);
    assert.deepEqual(update.slice(2, 4), ['update', [x, -60, 3]]);
  }
  assert.deepEqual(action('demo-on').packets.slice(-2).map(p => p[4]), [4105848763, 1419460592]);
  assert.equal(action('demo-powered').packets.at(-1)[4], 1831136059);
  const join = run.joins.find(j => j.tag === 'demo-kept');
  assert.deepEqual(join.stack.Experiments, []);
  assert.ok(join.to < action('demo-drop').packets[0][0]);
  assert.deepEqual(action('demo-drop').packets.at(-1).slice(2), ['update', [18, -60, 3], 2474767163]);
  assert.deepEqual(run.observations.filter(o => !o.packets.length).map(o => o.tag), ['break-source', 'demo-off']);
  for (const tag of ['break-retry', 'demo-retry']) assert.equal(action(tag).ms, 160);
});

test('original screenshots separate lamp glow from the manual indicator', () => {
  assert.equal(Object.keys(run.photos).length, 62);
  for (const [name, digest] of Object.entries(run.photos)) {
    assert.equal(hash(file('static/img/design/addon-runtime/wickline-' + name + '.jpg')), digest, name);
  }
  const px = run.pixels;
  assert.deepEqual(px['manual-wide'], px['both-wide']);
  assert.deepEqual(px['powered-wide'][0], px['manual-wide'][0]);
  assert.deepEqual(px['powered-wide'][2], px.dark[2]);
  assert.deepEqual(px['power-off-wide'], px.dark);
  assert.deepEqual(px['day-kept'], px['day-lever']);
  assert.deepEqual(px['day-drop'], px['day-off']);
  assert.notDeepEqual(px['day-kept'][0], px['day-off'][0]);
});
