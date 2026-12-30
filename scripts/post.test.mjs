import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { unzipSync } from 'fflate';
import { build, entity, roadblock, rows } from '../trials/addon-runtime/post/build.mjs';

function packs(t, stage) {
  const temp = mkdtempSync(join(tmpdir(), 'post-'));
  t.after(() => rmSync(temp, { recursive: true, force: true }));
  const dir = join(temp, stage);
  build(stage, dir);
  assert.throws(() => build(stage, dir), /EEXIST/);
  const archive = unzipSync(readFileSync(join(dir, 'checkpoint-' + stage + '.mcaddon')));
  const json = key => JSON.parse(Buffer.from(archive[key]).toString());
  for (const [key, data] of Object.entries(archive)) {
    const [kind, ...parts] = key.split('/');
    assert.ok(['BP', 'RP'].includes(kind));
    assert.ok(!parts.includes('..'));
    const root = kind === 'BP' ? 'behavior_packs' : 'resource_packs';
    assert.deepEqual(Buffer.from(data), readFileSync(join(dir, root, 'post', ...parts)));
    if (key.endsWith('.json')) json(key);
  }
  assert.deepEqual(json('BP/blocks/stop.json'), roadblock);
  assert.equal(roadblock['minecraft:block'].components['minecraft:collision_box'], true);
  assert.equal(json('BP/manifest.json').dependencies[0].uuid, json('RP/manifest.json').header.uuid);
  assert.equal(json('RP/textures/terrain_texture.json').texture_data.post_stop.textures, 'textures/blocks/post_stop');
  assert.equal(Buffer.from(archive['RP/textures/blocks/post_stop.png']).toString('hex', 0, 8), '89504e470d0a1a0a');
  return { json, archive };
}

test('The portable block pack and instrumented actors share the same physical stop and painted tile', t => {
  const mini = packs(t, 'block'), demo = packs(t, 'demo');
  assert.equal(mini.json('BP/manifest.json').modules.length, 1);
  assert.equal(mini.json('BP/manifest.json').dependencies.length, 1);
  assert.equal(demo.json('BP/manifest.json').dependencies[1].version, '2.12.0');
  assert.ok(!Object.keys(mini.archive).some(key => /scripts|entit/.test(key)));
  for (const key of Object.keys(mini.archive)) if (key !== 'BP/manifest.json') {
    assert.deepEqual(mini.archive[key], demo.archive[key]);
  }
  for (const [name, row] of Object.entries(rows)) {
    const doc = demo.json('BP/entities/' + name + '.json');
    assert.deepEqual(doc, entity(name, row));
    const bp = doc['minecraft:entity'], rp = demo.json('RP/entity/' + name + '.entity.json')['minecraft:client_entity'];
    assert.equal(bp.description.identifier, rp.description.identifier);
    assert.deepEqual(bp.components['minecraft:collision_box'], { width: 1, height: 2 });
    assert.equal(bp.components['minecraft:push_through']?.value, row[0]);
    assert.deepEqual(bp.components['minecraft:pushable_by_entity'], row[1]);
  }
});

const read = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const results = JSON.parse(read('trials/addon-runtime/results/post.json'));
const walks = [...results.walks, ...results.repeats, ...results.correctedBuild];

test('Forty forward walks clear every actor but stop one combined half-width before the block center', () => {
  const examples = read('src/examples/CheckpointStop.mdx');
  assert.deepEqual(JSON.parse(examples.match(/```json[^\n]*\n([\s\S]*?)\n```/)[1]), roadblock);
  assert.equal(walks.length, 40);
  for (const mode of ['Creative', 'Survival']) {
    const records = results.walks.filter(r => r.mode === mode);
    assert.deepEqual(records.map(r => r.name).sort(), ['air', 'block', ...Object.keys(rows)].sort());
  }
  for (const row of walks) {
    const { path, name } = row;
    const stop = name === 'block';
    assert.equal(row.elapsed, 47);
    assert.equal(path.length, 48);
    assert.deepEqual(row.input, { x: 0, y: 1 });
    assert.equal(row.player, null);
    assert.deepEqual(row.playerSize, [0.6, 1.8, 0.6]);
    assert.equal(row.misses + row.sprint + row.jumping + row.flying + row.maxX + row.maxY, 0);
    assert.deepEqual(row.blocks, Array(2).fill(stop ? 'post:stop' : 'minecraft:air'));
    assert.equal(path.at(-1)[0], stop ? 3.2 : 8.2);
    assert.equal(row.value, rows[name]?.[0] ?? null);
    assert.equal(path.filter(([z, a]) => Math.abs(z - a) < 0.7999).length, row.overlap);
    const first = distance => path.findIndex(([z, a]) => z - a > distance);
    assert.equal(first(0), row.crossed ?? -1);
    assert.equal(first(0.79999), row.cleared ?? -1);
    if (rows[name]) {
      assert.deepEqual(row.actorSize, [1, 2, 1]);
      assert.ok(row.overlap > 0 && row.cleared > row.crossed, name);
    }
    if (stop) assert.ok(path.every(([z]) => z <= 3.2));
  }
});

test('The first marker response changes sign above one in the default push mode', () => {
  const deltas = { slide0: 0.07681, slide5: 0.03841, slide1: 0, slide2: -0.07681 };
  for (const row of results.walks.filter(r => r.mode === 'Creative' && r.name in deltas)) {
    const z = row.path.find(([, marker]) => marker !== 4)?.[1] ?? 4;
    assert.equal(+(z - 4).toFixed(5), deltas[row.name]);
  }
  for (const row of walks.filter(r => ['plain', 'zero', 'one', 'none', 'slide1', 'brace0', 'brace5', 'brace1'].includes(r.name))) {
    assert.ok(row.path.every(([, z]) => z === 4), row.name);
  }
});

test('A stationary reference separates the probe response from the walking client', () => {
  assert.deepEqual(results.pairs.map(r => r.name), Object.keys(rows));
  for (const { name, value, path } of results.pairs) {
    assert.equal(value, rows[name][0] ?? null);
    assert.equal(path.length, 7);
    assert.deepEqual(path[0], [0, 0.5, 0, 0]);
    assert.ok(path.every(([, z, , velocity]) => z === 0.5 && velocity === 0));
    const delta = { loose: -0.03536, slide0: -0.03536, slide5: -0.01768, slide2: 0.03536 }[name] ?? 0;
    assert.deepEqual(path[2], [delta, 0.5, delta, 0], name);
    assert.equal(Math.sign(path.at(-1)[0]), Math.sign(delta), name);
  }
});
