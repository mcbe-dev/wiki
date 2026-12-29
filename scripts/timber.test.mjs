import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { unzipSync } from 'fflate';
import { build } from '../trials/addon-runtime/timber/build.mjs';

const root = 'trials/addon-runtime/';
const read = path => readFileSync(root + path, 'utf8').replaceAll('\r\n', '\n');
const spec = JSON.parse(read('timber/wood.json'));
const capture = JSON.parse(read('results/timber.json'));
const variants = ['log', 'stripped_log', 'wood', 'stripped_wood', 'planks', 'mosaic'];
const id = key => spec.id + '_' + key;
const rows = op => capture.rows.filter(r => r.op === op);
const plans = [
  ...variants.slice(0, 4).map(k => [k, 1, 'planks', 4]),
  ['log', 4, 'wood', 3], ['stripped_log', 4, 'stripped_wood', 3], ['planks', 4, 'mosaic', 4],
];
function workspace(t) {
  const dir = mkdtempSync(join(tmpdir(), 'timber-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}

test('Timber builds a playable pair, its archive and a separate lab', t => {
  const dir = workspace(t);
  const out = join(dir, 'play');
  build(spec, out);
  assert.throws(() => build(spec, out), /EEXIST/);
  const archive = unzipSync(readFileSync(join(out, 'grove_rosewood.mcaddon')));
  const json = name => JSON.parse(Buffer.from(archive[name]));
  for (const [path, bytes] of Object.entries(archive)) {
    assert.match(path, /^(BP|RP)\//);
    const target = join(out, path.replace('BP/', 'behavior_packs/timber/').replace('RP/', 'resource_packs/timber/'));
    assert.deepEqual(Buffer.from(bytes), readFileSync(target));
    if (path.endsWith('.js')) execFileSync(process.execPath, ['--check', target]);
  }
  const script = Buffer.from(archive['BP/scripts/strip.js']).toString().replaceAll('\r\n', '\n');
  assert.equal(script, read('timber/strip.js'));
  assert.ok(!archive['BP/scripts/lab.js'] && !script.includes('lab.js'));
  const snippet = readFileSync('src/examples/TimberFace.mdx', 'utf8').replaceAll('\r\n', '\n').split('\n').slice(1).join('\n').split('```')[0].trim();
  assert.match(snippet, /^function replaceLog/);
  assert.ok(script.includes(snippet));

  const lab = join(dir, 'lab');
  build(spec, lab, true);
  assert.ok(!existsSync(join(lab, 'grove_rosewood.mcaddon')));
  execFileSync(process.execPath, ['--check', join(lab, 'behavior_packs/timber/scripts/lab.js')]);
  for (const [which, location] of [['play', out], ['lab', lab]]) {
    const ids = new Set();
    for (const [role, folder] of [['bp', 'behavior_packs'], ['rp', 'resource_packs']]) {
      const load = name => JSON.parse(readFileSync(join(location, name)));
      const pack = load(folder + '/timber/manifest.json');
      assert.equal(pack.header.uuid, capture[which][role]);
      assert.deepEqual(load('world_' + folder + '.json'), [{ pack_id: pack.header.uuid, version: [1, 0, 0] }]);
      for (const entry of [pack.header, ...pack.modules]) ids.add(entry.uuid);
      if (role === 'bp') {
        assert.equal(pack.dependencies[0].version, capture.environment.server);
        assert.equal(pack.dependencies[1].uuid, capture[which].rp);
      }
    }
    assert.equal(ids.size, 5);
  }
  assert.notEqual(capture.play.bp, capture.lab.bp);
  const atlas = json('RP/textures/terrain_texture.json').texture_data;
  assert.equal(Object.keys(atlas).length, 6);
  for (const entry of Object.values(atlas)) {
    const data = Buffer.from(archive['RP/' + entry.textures + '.png']);
    assert.equal(data.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
    assert.deepEqual([data.readUInt32BE(16), data.readUInt32BE(20)], [16, 16]);
  }
  for (const [index, key] of variants.entries()) {
    const data = json('BP/blocks/' + key + '.json');
    assert.equal(data.format_version, capture.environment.blockFormat);
    const { description, components, permutations } = data['minecraft:block'];
    assert.equal(description.identifier, id(key));
    const loot = json('BP/' + components['minecraft:loot']).pools;
    assert.deepEqual(loot, [{ rolls: 1, entries: [{ type: 'item', name: id(key), weight: 1 }] }]);
    const faces = components['minecraft:material_instances'];
    for (const { texture } of Object.values(faces)) assert.ok(atlas[texture]);
    if (index < 4) {
      assert.deepEqual(description.traits['minecraft:placement_position'].enabled_states, ['minecraft:block_face']);
      assert.deepEqual(faces.up, faces.down);
      assert.equal(faces.up.texture === faces['*'].texture, index >= 2);
      assert.deepEqual(permutations.map(r => r.components['minecraft:transformation'].rotation), [[0, 0, 90], [90, 0, 0]]);
    } else assert.ok(!permutations && !description.traits);
    for (const lang of ['ko_KR', 'en_US']) {
      assert.ok(Buffer.from(archive['RP/texts/' + lang + '.lang']).toString().includes('tile.' + id(key) + '.name='));
    }
  }
  assert.equal(Object.keys(archive).filter(p => p.startsWith('BP/recipes/')).length, plans.length);
  for (const [input, amount, output, count] of plans) {
    const data = json('BP/recipes/' + output + '_from_' + input + '.json');
    assert.equal(data.format_version, capture.environment.recipeFormat);
    const recipe = data[amount === 1 ? 'minecraft:recipe_shapeless' : 'minecraft:recipe_shaped'];
    if (amount === 1) assert.deepEqual(recipe.ingredients, [{ item: id(input) }]);
    else {
      assert.deepEqual(recipe.pattern, ['AA', 'AA']);
      assert.equal(recipe.key.A.item, id(input));
    }
    assert.deepEqual(recipe.result, { item: id(output), count });
  }
});

test('Timber regenerates the names and pack identity for another species and rejects bad inputs', t => {
  const dir = workspace(t);
  const out = join(dir, 'new-pack');
  for (const fields of [{ id: '../oops' }, { id: 'minecraft:oak' }, { name: { en_US: 'a\n' } }, { bark: ['#000000'] }]) {
    assert.throws(() => build({ ...spec, ...fields }, out), /Use a custom|Invalid name|Expected five/);
    assert.ok(!existsSync(out));
  }
  build({ ...spec, id: 'other:pine', name: { en_US: 'Pine', ko_KR: '소나무' } }, out);
  const pack = unzipSync(readFileSync(join(out, 'other_pine.mcaddon')));
  const readPack = name => Buffer.from(pack[name]).toString();
  assert.notEqual(JSON.parse(readPack('BP/manifest.json')).header.uuid, capture.play.bp);
  assert.match(readPack('RP/texts/ko_KR.lang'), /tile.other:pine_log.name=소나무 원목/);
  assert.doesNotMatch(readPack('BP/scripts/species.js'), /rosewood/);
});

test('Timber records both replacement controls, real placements, axes, attachment and drops', () => {
  const faces = ['up', 'down', 'east', 'west', 'north', 'south'];
  assert.equal(capture.rows.length, 91);
  assert.deepEqual(rows('error'), []);
  assert.deepEqual(rows('matrix').map(r => r.results), faces.map(v => [v, 'down', 'down', 'down', v, v]));
  assert.deepEqual(rows('ready')[0].blocks, variants.map(id));
  assert.deepEqual(rows('placed').slice(0, 6).map(r => [r.result, r.pos]), faces.map(face => [['log', face], [0, 65, 0]]));
  const stripped = rows('read').filter(r => r.block[0] === 'stripped_log');
  assert.deepEqual(stripped.map(r => r.block[1]), [...faces, 'south', 'down']);
  for (const r of stripped) {
    assert.equal(r.mode, 'Survival');
    assert.deepEqual(r.held, ['minecraft:iron_axe', 1, 1]);
  }
  assert.deepEqual(stripped.slice(0, 2).map(r => r.look[1]), ['North', 'North']);
  const after = op => capture.rows[capture.rows.findIndex(r => r.op === op) + 1];
  assert.deepEqual(after('equip-wrong').block, ['log', 'west']);
  assert.deepEqual(after('equip-attach').pos, [-1, 65, 0]);
  assert.deepEqual(after('equip-attach').result, ['planks', null]);
  assert.equal(rows('equip-last')[0].held[2], 249);
  assert.equal(after('equip-last').held, null);
  assert.deepEqual(after('equip-last').block, ['stripped_wood', 'north']);
  assert.deepEqual(after('equip-creative').block, ['stripped_wood', 'east']);
  assert.equal(after('equip-creative').held[2], 0);
  assert.deepEqual(rows('broken').map(r => r.was[0]), variants);
  assert.deepEqual(rows('ground').map(r => r.drops), variants.map(k => [[k, 1, null]]));
  assert.deepEqual(rows('ground').map((r, i) => r.tick - rows('broken')[i].tick), [3, 3, 3, 3, 3, 3]);
  assert.deepEqual(capture.play.observations.map(r => r[3]), ['rosewood_log east', 'rosewood_stripped_log east', 'commands.execute.falseCondition (if, block)']);
});

test('Timber counts only transferred crafting output and retains the three unchanged attempts', () => {
  assert.deepEqual(rows('craft'), []);
  const crafted = [], unchanged = [];
  for (const r of rows('inventory')) {
    const prep = capture.rows[capture.rows.indexOf(r) - 1];
    assert.equal(prep.op, 'prepared');
    assert.equal(prep.trial, r.trial);
    assert.equal(r.items.length, 1);
    if (r.items[0][0] === prep.held[0]) {
      assert.deepEqual(r.items[0], prep.held);
      unchanged.push(r.trial);
    } else crafted.push([...prep.held.slice(0, 2), ...r.items[0].slice(0, 2)]);
  }
  assert.deepEqual(unchanged, ['craft log 1', 'craft wood 1', 'craft stripped_wood 1']);
  assert.deepEqual(crafted.sort(), plans.slice().sort());
});
