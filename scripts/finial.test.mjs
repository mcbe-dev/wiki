import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { unzipSync } from 'fflate';
import { item, cell, room, facing } from '../trials/addon-runtime/finial/snap.js';
import { names, measure } from '../trials/addon-runtime/finial/measure.mjs';

const dir = fileURLToPath(new URL('../trials/addon-runtime/finial/', import.meta.url));
const read = file => readFileSync(join(dir, file), 'utf8');
const log = JSON.parse(read('../results/finial.json'));

test('snap signed yaw to the nearest quarter, face the player and preserve measured tie cases', () => {
  const input = [0, 44.99, 45, 45.01, 90, 134.99, 135, 135.01, 180];
  assert.deepEqual(input.map(facing), [-180, -180, -90, -90, -90, -90, 0, 0, 0]);
  assert.deepEqual(input.map(x => facing(-x)), [-180, -180, 90, 90, 90, 90, 0, 0, 0]);
  assert.equal(facing(44.99998474121094), -90);
  assert.equal(facing(-134.99725341796875), 90);
  for (let i = -1800; i <= 1800; i++) assert.ok([-180, -90, 0, 90].includes(facing(i / 10)));
});

test('negative coordinates, unloaded cells, spawners and existing owls are checked before use', () => {
  const dimension = {
    getBlock: () => ({ isAir: true }),
    getEntities: query => {
      assert.deepEqual(query, { type: item, location: { x: -2.5, y: -60, z: 1.5 }, maxDistance: 0.95 });
      return [];
    },
  };
  const block = { x: -3, y: -61, z: 1, dimension };
  assert.deepEqual(cell(block), { x: -2.5, y: -60, z: 1.5 });
  assert.equal(room(block), true);
  for (const change of [{ isAir: true }, { isLiquid: true }, { typeId: 'minecraft:mob_spawner' }]) {
    assert.equal(room({ ...block, ...change }), false);
  }
  dimension.getEntities = () => [{}];
  assert.equal(room(block), false);
  dimension.getBlock = () => { throw Error('unloaded'); };
  assert.equal(room(block), false);
});

test('only allow one top-face use and align a single newly placed decoration', () => {
  let before, after;
  const world = {
    beforeEvents: { playerInteractWithBlock: { subscribe: fn => { before = fn; } } },
    afterEvents: { playerInteractWithBlock: { subscribe: fn => { after = fn; } } },
  };
  Function('Direction', 'world', 'cell', 'facing', 'room', 'item', read('main.js').replace(/^import .*$/gm, ''))(
    { Up: 'Up' }, world, cell, facing, room, item);
  const actors = [], turns = [];
  const dimension = { getBlock: () => ({ isAir: true }), getEntities: () => actors };
  const stack = { typeId: item, amount: 2 };
  const event = { player: { getRotation: () => ({ y: -45 }) }, blockFace: 'Up', isFirstEvent: true,
    itemStack: stack, beforeItemStack: stack, block: { x: 0, y: -61, z: 3, dimension } };
  for (const [data, expected] of [[{}, undefined], [{ blockFace: 'West' }, true], [{ isFirstEvent: false }, true],
    [{ itemStack: { typeId: 'minecraft:stick' }, blockFace: 'West' }, undefined]]) {
    const e = { ...event, ...data };
    before(e);
    assert.equal(e.cancel, expected);
  }
  after(event);
  actors.push({ setRotation: v => turns.push(v) });
  after(event);
  const retry = { ...event };
  before(retry);
  assert.equal(retry.cancel, true);
  actors.push(actors[0]);
  after(event);
  assert.deepEqual(turns, [{ x: 0, y: 90 }]);
  assert.equal(stack.amount, 2);
});

test('rebuild the exact two-pack archive and compare ordinary definitions with the diagnostic copy', () => {
  const temp = mkdtempSync(join(tmpdir(), 'finial-'));
  try {
    for (const mode of ['demo', 'lab', 'survey']) {
      execFileSync(process.execPath, [join(dir, 'build.mjs'), join(temp, mode), mode]);
    }
    const bytes = readFileSync(join(temp, 'demo', 'Finial.mcaddon'));
    assert.equal(createHash('sha256').update(bytes).digest('hex'), log.sha256);
    const files = unzipSync(bytes);
    assert.deepEqual(Object.keys(files).sort(), ['FinialBP.mcpack', 'FinialRP.mcpack']);
    const packs = {};
    for (const [side, suffix] of [['behavior_packs', 'BP'], ['resource_packs', 'RP']]) {
      const pack = unzipSync(files['Finial' + suffix + '.mcpack']);
      packs[suffix] = pack;
      for (const [path, file] of Object.entries(pack)) {
        assert.doesNotMatch(path, /lab|probe|survey|body\d|axis\d/);
        const data = Buffer.from(file);
        assert.deepEqual(data, readFileSync(join(temp, 'demo', side, 'Finial' + suffix, path)));
        if (path.endsWith('.js')) assert.doesNotMatch(data.toString(), /runCommand|setItem|spawnEntity|scriptEventReceive/);
        if (path === 'manifest.json' || path === 'scripts/main.js') continue;
        assert.deepEqual(data, readFileSync(join(temp, 'lab', side, 'FinialLab' + suffix, path)));
      }
    }
    const bp = path => JSON.parse(Buffer.from(packs.BP[path]));
    const manifest = bp('manifest.json');
    assert.deepEqual(manifest.dependencies[1], { module_name: '@minecraft/server', version: '2.12.0' });
    assert.equal(manifest.dependencies[0].uuid, JSON.parse(Buffer.from(packs.RP['manifest.json'])).header.uuid);
    const example = read('../../../src/examples/Finial.mdx');
    const [entity, placer] = [...example.matchAll(/```json\s+([\s\S]*?)```/g)].map(m => JSON.parse(m[1]));
    const components = bp('entities/owl.json')['minecraft:entity'].components;
    for (const key of Object.keys(entity)) assert.deepEqual(components[key], entity[key]);
    assert.equal(components['minecraft:body_rotation_blocked'], undefined);
    assert.deepEqual(bp('items/owl.json')['minecraft:item'].components['minecraft:entity_placer'], placer['minecraft:entity_placer']);
    assert.equal(bp(components['minecraft:loot'].table).pools[0].entries[0].name, item);
    assert.deepEqual(bp('recipes/finial.json')['minecraft:recipe_shapeless'].result, { item, count: 2 });
    assert.ok(example.includes(read('snap.js').split('export function room')[0].trim()));
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
});

const extract = (group, key) => group.filter(r => r[1] === key);
const samples = (group, key) => extract(group, key).flatMap(r => r.slice(2));
const at = (rows, tick) => rows.filter(r => r[0] === tick);

test('check the body alias registration on both sides of the 1.21.100 file format boundary', () => {
  for (const trial of [log.pilot, log.guard]) {
    assert.deepEqual(extract(trial, 'versions').map(r => r.slice(2)), [
      ['axis', true, true, true, true, true],
      ['body', true, true, false, false, false],
    ]);
  }
  assert.equal(log.schema.length, 3);
  for (const issue of log.schema) assert.match(issue, /body_rotation_axis_aligned.*not present in the Schema/);
  assert.deepEqual(log.survey[0].slice(2), ['free', 'axis', 'held', 'fixed', 'legacy', 'alternate']);
});

test('allow time for entity rotation and distinguish the exact native half-way cases', () => {
  assert.ok(samples(log.angles, 'immediate').every(a => a[5] === 32));
  const tests = { stable: 0, 'yaw 44.99': 0, 'yaw -44.99': 0, 'yaw 45': 90, 'yaw -45': -90,
    'yaw 46': 90, 'yaw -45.01': -90, 'yaw 135': -180, 'yaw -135': -180 };
  for (const [label, target] of Object.entries(tests)) {
    const samplesAt = samples(log.angles, label);
    assert.equal(samplesAt.length, 6);
    const input = label === 'stable' ? 32 : Number(label.split(' ')[1]);
    for (const [id, , , , pitch, yaw] of samplesAt) {
      assert.equal(pitch, 0);
      assert.equal(yaw, ['free', 'held'].includes(id) ? input : target);
    }
  }
});

test('the first two bodies keep their initial pose until the world reopens', () => {
  for (const name of names) assert.deepEqual(measure(name), log.beaks[name]);
  const [a, b, c] = names.map(name => log.beaks[name]);
  assert.deepEqual(a.slice(0, 2), b.slice(0, 2));
  assert.deepEqual(b.slice(2), c.slice(2));
  for (let i = 0; i < 4; i++) assert.ok(c[i][0] > a[i][0] + 40);
  const last = extract(log.display, 'yaw 122').at(-1);
  const reopen = extract(log.display, 'read').at(-1);
  assert.deepEqual(last.slice(2), reopen.slice(2));
  assert.deepEqual(last.slice(2).map(r => r[5]), [122, 90, 122, 90]);
});

test('edge clicks can create two ornaments at one cell before a placement guard', () => {
  assert.deepEqual(extract(log.use, 'count').slice(0, 3).map(r => r[3]), [1, 1, 2]);
  const spawned = extract(log.use, 'spawn').slice(0, 2).map(r => r[2]);
  assert.deepEqual(spawned[0], spawned[1]);
  const actors = extract(log.use, 'read')[2].slice(2);
  assert.deepEqual(actors.map(a => a[3]), [8.5, 9.4]);
  assert.deepEqual(extract(log.guard, 'counts').slice(0, 3).map(r => r.slice(2)), Array(3).fill([1, 15, 0]));
});

test('the guard build aligns every real floor click, including precision loss near a tie', () => {
  const counts = extract(log.guard, 'counts');
  const positions = samples(at(log.guard, counts[3][0]), 'owl');
  const inputs = extract(log.guard, 'use').slice(0, -1);
  assert.equal(inputs.length, 13);
  assert.equal(positions.length, 13);
  assert.ok(inputs.some(row => row[2] > 44.9999 && row[2] < 45));
  for (const [, , raw, [x, y, z]] of inputs) {
    const expected = [x + 0.5, y + 1, z + 0.5, facing(raw)];
    assert.ok(positions.some(p => p.every((v, i) => v === expected[i])), String(expected));
  }
});

test('breaking, collecting, placing again and reopening conserve all 16 ornaments', () => {
  const counts = extract(log.guard, 'counts');
  assert.deepEqual(counts.slice(3).map(r => r.slice(2)), [[13, 3, 0], [12, 3, 1], [12, 4, 0], [13, 3, 0], [13, 3, 0]]);
  const before = samples(at(log.guard, counts[6][0]), 'owl');
  const after = samples(at(log.guard, counts[7][0]), 'owl');
  assert.equal(before.length, 13);
  assert.deepEqual(before, after);
  assert.deepEqual(before.at(-1), [3.5, -60, 8.5, -90]);
});

test('ordinary pack reload packets distinguish initial placement yaw from final orientation', () => {
  assert.deepEqual(log.demo.map(r => r.slice(3)), [
    ['finial:owl', [3.5, -60, 8.5], -143.4375],
    ['finial:owl', [5.5, -60, 8.5], 115.3125],
    ['finial:owl', [3.5, -60, 8.5], -180],
    ['finial:owl', [5.5, -60, 8.5], 90],
  ]);
});
