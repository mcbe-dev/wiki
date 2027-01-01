import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { runInNewContext } from 'node:vm';
import { unzipSync } from 'fflate';
import { files, generate } from '../trials/addon-runtime/elbow.mjs';
import { pipe, repair } from '../trials/addon-runtime/elbow-repair.mjs';

const root = new URL('../', import.meta.url);
const read = path => readFileSync(new URL(path, root), 'utf8').replaceAll('\r', '');
const trial = 'trials/addon-runtime/';
const { primary, pilot } = JSON.parse(read(trial + 'results/elbow.json'));
const select = key => primary.filter(r => r[1] === key);
const at = (rows, x, y, z) => rows.find(([u, v, w]) => x === u && y === v && z === w)?.[3];
const delta = [[0, 0, -1], [1, 0, 0], [0, 0, 1], [-1, 0, 0], [0, 1, 0], [0, -1, 0]];
const names = ['north', 'east', 'south', 'west', 'up', 'down'].map(s => 'aw:' + s);
const isPipe = value => /^[01]{6}$/.test(value);
const pipes = rows => rows.filter(r => isPipe(r[3]));
const directions = (rows, x, y, z) => delta.map(([dx, dy, dz]) =>
  Number(isPipe(at(rows, x + dx, y + dy, z + dz)))).join('');
const errors = rows => pipes(rows).filter(([x, y, z, bits]) => directions(rows, x, y, z) !== bits);
const load = n => select('load').find(r => r[2] === n);
const fix = n => select('repair').find(r => r[2] === n);

test('both runs measured every combination and retained the saved pipe states through placement', () => {
  const important = rows => rows.filter(r => ['load', 'repair'].includes(r[1])).map(r => r.slice(1));
  assert.deepEqual(important(primary), important(pilot));
  assert.equal(select('load').length, 32);
  assert.equal(select('repair').length, 32);
  assert.equal(new Set(select('load').map(r => r.slice(3, 7).join('/'))).size, 32);
  assert.deepEqual(primary.at(-1).slice(1), ['done', 32, 16]);
  const source = select('source')[0][2];
  assert.equal(pipes(source).length, 5);
  assert.deepEqual(errors(source), []);
  for (const [, , id, route, degrees, hook, edge, seed, raw, one, five, calls, queued] of select('load')) {
    const turn = degrees / 90;
    assert.ok(['script', 'command'].includes(route));
    assert.equal(seed.length, edge ? 4 : 0);
    assert.equal(pipes(raw).length, edge ? 8 : 5);
    assert.equal(calls.length, 5);
    assert.equal(queued.length, hook ? 5 : 0);
    assert.ok(calls.every(([dt]) => dt === 0));
    assert.ok(queued.every(([dt]) => dt === 0));
    assert.deepEqual(one, five);
    if (!hook) assert.deepEqual(raw, five);
    for (const [x, y, z, value] of source) {
      const [u, w] = [[x, z], [1 - z, x], [2 - x, 1 - z], [z, 2 - x]][turn];
      assert.equal(at(raw, u, y, w), value === 's0' ? ['s0', 's2', 's1', 's3'][turn] : value);
    }
    if (route === 'script') {
      assert.deepEqual(load(id + 16).slice(4), load(id).slice(4));
      assert.deepEqual(fix(id + 16).slice(3), fix(id).slice(3));
    }
  }
});

test('add-only leaves old arms, interior repair misses an exterior port, and a full pass is stable', () => {
  const counts = [0, 0, 0, 0];
  let total = 0;
  for (const [, , id, writes, added, , inside, outsideWrites, full, repeat, later] of select('repair')) {
    const [, , , , , hook, edge, , raw] = load(id);
    assert.equal(writes === null, hook);
    total += pipes(raw).length;
    [raw, added, inside, full].forEach((rows, i) => { counts[i] += errors(rows).length; });
    assert.equal(errors(inside).length, edge ? 1 : 0);
    assert.equal(outsideWrites, edge ? 1 : 0);
    assert.equal(repeat, 0);
    assert.deepEqual(full, later);
    assert.equal(full.length, raw.length);
    for (const [x, y, z, bits] of pipes(raw)) {
      assert.equal(at(full, x, y, z).slice(4), bits.slice(4));
    }
  }
  assert.equal(total, 208);
  assert.deepEqual(counts, [124, 100, 16, 0]);
  assert.equal(at(load(6)[8], 1, 0, 1), '010100');
  assert.equal(at(load(6)[10], 1, 0, 1), '111100');
  assert.equal(at(fix(6)[8], 1, 0, 1), '101000');
  const [raw, added, full] = select('board').map(r => r[3]);
  assert.deepEqual(raw, load(6)[8]);
  assert.deepEqual(added, load(6)[10]);
  assert.deepEqual(full, fix(6)[8]);
  const [left, right] = select('border').map(r => r[3]);
  assert.equal(errors(left).length, 2);
  assert.equal(errors(right).length, 0);
  assert.equal(at(left, -1, 0, 1), '110000');
  assert.equal(at(right, -1, 0, 1), '100000');
  assert.equal(at(left, -1, 0, 0), '001100');
  assert.equal(at(right, -1, 0, 0), '011100');
  assert.equal(at(right, -2, 0, 0), '010000');
});

test('one immediate repair works for new and existing pipe cells on both placement routes', () => {
  const direct = select('direct');
  assert.equal(direct.length, 16);
  assert.equal(new Set(direct.map(r => r.slice(2, 5).join('/'))).size, 16);
  for (const [, , , , existing, seed, raw, changed, fixed, later, repeat, atReturn, calls] of direct) {
    assert.equal(seed.length, existing ? 9 : 4);
    assert.equal(pipes(raw).length, 8);
    assert.equal(changed, errors(raw).length);
    assert.equal(errors(fixed).length, 0);
    assert.deepEqual(later, fixed);
    assert.equal(repeat, 0);
    assert.equal(atReturn, 0);
    assert.equal(calls.length, 5);
    for (const [dt, coords, previous] of calls) {
      assert.equal(dt, 0);
      assert.equal(previous, 'minecraft:air');
      assert.equal(isPipe(at(seed, ...coords)), existing);
    }
  }
});

function grid(rows) {
  const blocks = new Map(), writes = [];
  const key = ({ x, y, z }) => [x, y, z].join(',');
  const permutation = states => ({
    getAllStates: () => ({ ...states }),
    withState(name, value) { return permutation({ ...states, [name]: value }); }
  });
  for (const [x, y, z, bits] of pipes(rows)) {
    const p = { x, y, z };
    const states = Object.fromEntries(names.map((k, i) => [k, bits[i] === '1']));
    blocks.set(key(p), {
      typeId: pipe, permutation: permutation({ ...states, 'aw:other': 7 }),
      setPermutation(next) { this.permutation = next; writes.push(key(p)); }
    });
  }
  return { writes, blocks, getBlock: p => blocks.get(key(p)) ?? { typeId: 'minecraft:air' } };
}

test('the shipped helper reproduces every direct trial, preserves unrelated states and writes once', () => {
  for (const [, , , angle, , , raw, count, fixed] of select('direct')) {
    const dim = grid(raw), size = angle % 180 ? { x: 2, y: 2, z: 3 } : { x: 3, y: 2, z: 2 };
    const min = { x: 0, y: 0, z: 0 };
    assert.equal(repair(dim, min, size), count);
    assert.equal(repair(dim, min, size), 0);
    assert.equal(dim.writes.length, new Set(dim.writes).size);
    for (const [x, y, z, bits] of pipes(fixed)) {
      const states = dim.getBlock({ x, y, z }).permutation.getAllStates();
      assert.equal(states['aw:other'], 7);
      assert.equal(names.map(k => Number(states[k])).join(''), bits);
    }
  }
});

test('an unreadable neighbor aborts before committing changes and the sample caps the region', () => {
  const dim = grid([[0, 0, 0, '111111'], [1, 0, 0, '000000']]);
  const get = dim.getBlock;
  dim.getBlock = p => p.x === 2 ? undefined : get(p);
  const p = { x: 0, y: 0, z: 0 };
  assert.throws(() => repair(dim, p, { x: 1, y: 1, z: 1 }), /Load/);
  assert.deepEqual(dim.writes, []);
  for (const x of [0, -1, 1.5, 513, Infinity]) assert.throws(() =>
    repair(dim, p, { x, y: 1, z: 1 }), /integer/);
  assert.deepEqual(dim.writes, []);
});

test('the standalone archive pairs the checked helper with a six-boolean pipe and no lab commands', () => {
  const dir = mkdtempSync(join(tmpdir(), 'elbow-'));
  try {
    const out = join(dir, 'Elbow.mcaddon');
    generate(out, true);
    assert.throws(() => generate(out, true), { code: 'EEXIST' });
    const archive = unzipSync(readFileSync(out));
    const b = unzipSync(archive['Elbow-BP.mcpack']), r = unzipSync(archive['Elbow-RP.mcpack']);
    const json = (pack, name) => JSON.parse(Buffer.from(pack[name]).toString());
    const manifest = json(b, 'manifest.json');
    assert.equal(manifest.dependencies[0].uuid, json(r, 'manifest.json').header.uuid);
    assert.deepEqual(manifest.dependencies[1], { module_name: '@minecraft/server', version: '2.12.0' });
    assert.equal(manifest.modules[1].entry, 'scripts/elbow.js');
    const block = json(b, 'blocks/elbow.json')['minecraft:block'];
    assert.equal(block.description.identifier, pipe);
    assert.deepEqual(Object.keys(block.description.states), names);
    assert.ok(!block.description.traits && !block.components['minecraft:connection_rule']);
    assert.ok(!block.components['aw:elbow_watch']);
    assert.ok(!b['scripts/elbow-lab.js']);
    assert.ok(files()['behavior_packs/probe/scripts/elbow-lab.js']);
    const geo = json(r, 'models/blocks/elbow.geo.json')['minecraft:geometry'][0];
    assert.equal(geo.description.identifier, block.components['minecraft:geometry'].identifier);
    for (const name of names) {
      assert.deepEqual(block.description.states[name], [false, true]);
      const short = name.slice(3);
      assert.ok(geo.bones.some(bone => bone.name === short));
      assert.equal(block.components['minecraft:geometry'].bone_visibility[short], "q.block_state('" + name + "')");
    }
    for (const path of ['elbow.js', 'elbow-repair.js', 'elbow-shape.js']) {
      const actual = Buffer.from(b['scripts/' + path]).toString().replaceAll('\r', '');
      assert.equal(actual, read(trial + (path === 'elbow-repair.js' ? 'elbow-repair.mjs' : path)));
      assert.doesNotMatch(actual, /runCommand|gameRules|teleport|setCamera|connection_rule/);
    }
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('both languages use the same rotation adapter, captures and evidence links', () => {
  const adapter = read('src/examples/Elbow.mdx').split('```js')[1].split('```')[0];
  const run = runInNewContext(adapter.replace(/^import .*$/gm, '').replace('export function', 'function') +
    '\nfinishPipePlacement', { StructureRotation: { Rotate90: 90, Rotate270: 270 },
    repair: (dim, min, size) => [size.x, size.y, size.z] });
  for (const turn of [0, 90, 180, 270]) assert.deepEqual(run({}, {}, { x: 3, y: 2, z: 2 }, turn),
    turn % 180 ? [2, 2, 3] : [3, 2, 2]);
  const dir = 'img/design/addon-runtime/elbow/';
  const shots = readdirSync(new URL('static/' + dir, root)).sort();
  assert.deepEqual(shots, ['board.png', 'border.png', 'demo.png', 'height.png']);
  for (const prefix of ['docs/', 'i18n/en/docusaurus-plugin-content-docs/current/']) {
    const doc = read(prefix + 'content/blocks-reports-definition.mdx');
    assert.ok(doc.includes('<Elbow />'));
    assert.ok(doc.includes('results/elbow.json'));
    assert.ok(doc.includes('native-notes/addon-runtime/elbow.md'));
    assert.ok(read(prefix + 'content/biomes-reports-dimensions.mdx').includes('#rotating-scripted-pipe-connections'));
    for (const name of shots) {
      assert.ok(doc.includes('/' + dir + name));
      const bytes = readFileSync(new URL('static/' + dir + name, root));
      assert.equal(bytes.toString('ascii', 1, 4), 'PNG');
      assert.equal(bytes.readUInt32BE(16), 1120);
    }
  }
});
