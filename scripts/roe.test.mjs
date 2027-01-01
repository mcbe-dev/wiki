import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { unzipSync } from 'fflate';
import { build, goal, sets } from '../trials/addon-runtime/roe/build.mjs';

const results = JSON.parse(readFileSync('trials/addon-runtime/results/roe.json'));
const stage = name => results.stages[name];
const matched = name => stage(name).filter(r => r.event !== null).map(r => r.name);

test('Six independent tide pool builds contain the tested scripts, actor and only one active pack pair', t => {
  const dir = mkdtempSync(join(tmpdir(), 'roe-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(Object.keys(sets), Object.keys(results.stages));
  assert.throws(() => build('not-a-stage', join(dir, 'bad')), /Unknown/);
  for (const [name, rows] of Object.entries(sets)) {
    const out = join(dir, name);
    build(name, out);
    assert.throws(() => build(name, out), /EEXIST/);
    const entries = unzipSync(readFileSync(join(out, 'tide-pools.mcaddon')));
    const json = path => JSON.parse(Buffer.from(entries[path]));
    const bp = json('BP/manifest.json'), rp = json('RP/manifest.json');
    assert.deepEqual(bp.dependencies, [
      { uuid: rp.header.uuid, version: rp.header.version },
      { module_name: '@minecraft/server', version: results.serverModule },
    ]);
    for (const [folder, manifest, prefix] of [['behavior', bp, 'BP/'], ['resource', rp, 'RP/']]) {
      assert.deepEqual(JSON.parse(readFileSync(join(out, 'world_' + folder + '_packs.json'))),
        [{ pack_id: manifest.header.uuid, version: manifest.header.version }]);
      for (const [path, b] of Object.entries(entries)) if (path.startsWith(prefix)) {
        assert.deepEqual(Buffer.from(b), readFileSync(join(out, folder + '_packs', 'roe', path.slice(3))));
      }
    }
    const file = json('BP/entities/skipper.json');
    const entity = file['minecraft:entity'];
    assert.equal(file.format_version, results.entityFormat);
    assert.equal(entity.description.identifier, json('RP/entity/skipper.entity.json')['minecraft:client_entity'].description.identifier);
    assert.equal(rows.length, 9);
    assert.deepEqual(stage(name).map(r => r.name), rows.map(([key]) => key));
    for (const row of rows) {
      const group = entity.component_groups['roe:' + row[0]];
      assert.deepEqual(group['minecraft:is_pregnant'], {});
      assert.deepEqual(group['minecraft:behavior.lay_egg'], name === 'guard' ? undefined : goal(row));
    }
    for (const script of ['nest', 'main']) {
      assert.deepEqual(Buffer.from(entries['BP/scripts/' + script + '.js']), readFileSync('trials/addon-runtime/roe/' + script + '.js'));
    }
    if (name === 'swim') {
      const excerpt = JSON.parse(readFileSync('src/examples/RoeGoal.mdx', 'utf8').split('json\n')[1].split('\x60\x60\x60')[0]);
      assert.deepEqual(excerpt['roe:one'], entity.component_groups['roe:one']);
    }
  }
});

test('Material overrides admit air and the two lists do not zip together by index', () => {
  assert.deepEqual(matched('match'), ['air_air', 'air_water', 'air_lava', 'water_water']);
  assert.deepEqual(matched('pairs'), ['sand_air', 'sand_water', 'clay_air', 'clay_water', 'first', 'second']);
  assert.deepEqual(goal(sets.pairs[0]).target_blocks, ['minecraft:clay']);
  assert.deepEqual(goal(sets.pairs[6]).target_blocks, ['minecraft:clay', 'minecraft:calcite']);
  assert.deepEqual(goal(sets.pairs[6]).target_materials_above_block, ['air', 'water']);
  const all = Object.values(results.stages).flat();
  assert.equal(all.length, results.nativeCases + results.scriptCases);
  for (const row of all) {
    assert.equal(row.first, row.event);
    if (row.first === null) assert.deepEqual(row.initial, row.at240);
    else assert.notDeepEqual(row.initial, row.at240);
  }
});

test('Waterlogged turtle eggs and floating frogspawn occupy different heights', () => {
  assert.deepEqual(matched('swim'), ['one', 'one_below', 'two', 'two_below', 'rim']);
  for (const i of [0, 1, 3, 4]) {
    const r = stage('swim')[i];
    assert.equal(r.event, 12);
    assert.equal(r.at240[1], 'turtle_egg');
    assert.equal(r.waterlogged, true);
    assert.deepEqual(r.wet, [true, true, true]);
    assert.equal(r.at240[2], i < 2 ? 'air' : 'water0');
    assert.equal(goal(sets.swim[i]).allow_laying_from_below, i === 1 || i === 4);
  }
  assert.equal(stage('swim')[5].event, 48);
  assert.deepEqual(matched('surface'), ['clay', 'into_water', 'near', 'nearby']);
  for (const r of stage('surface').slice(-2)) assert.deepEqual(r.at240, ['glass', 'water0', 'frog_spawn', 'air']);
  for (const [name, sig] of [['submerged.png', '89504e47'], ['surface.png', '89504e47'], ['matrix.jpg', 'ffd8ffe0']]) {
    assert.equal(readFileSync('static/img/content/roe/' + name).subarray(0, 4).toString('hex'), sig);
  }
});

test('Only three scripted sites accept the guarded placement', () => {
  assert.deepEqual(stage('guard').map(r => r.script), [
    'placed', 'placed', 'not_source', 'dry_mob', 'not_source', 'not_sand', 'not_ready', 'too_far', 'placed',
  ]);
  for (const r of stage('guard')) {
    if (r.script === 'placed') {
      assert.equal(r.initial[1], 'water0');
      assert.equal(r.waterlogged, true);
    } else assert.equal(r.event, null);
  }
});
