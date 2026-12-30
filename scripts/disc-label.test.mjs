import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { unzipSync } from 'fflate';
import { build, stages } from '../trials/addon-runtime/disc-label/build.mjs';

const data = JSON.parse(readFileSync('trials/addon-runtime/results/disc-label.json'));
const id = 'minecraft:music_disc_lava_chicken';
const lab = stages.filter(stage => stage !== 'release');
const row = (stage, op) => data.rows.filter(r => r.stage === stage && r.op === op);
function workspace(t) {
  const root = mkdtempSync(join(tmpdir(), 'disc-label-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  return root;
}

test('Ember Label contains only original art, one atlas entry and two track translations', t => {
  const root = workspace(t), out = join(root, 'release');
  build('release', out);
  assert.throws(() => build('release', out), /EEXIST/);
  assert.throws(() => build('invalid', join(root, 'bad')), /Use one/);
  const files = unzipSync(readFileSync(join(out, 'ember-label.mcpack')));
  assert.deepEqual(Object.keys(files).sort(), [
    'manifest.json', 'texts/en_US.lang', 'texts/ko_KR.lang', 'texts/languages.json',
    'textures/item_texture.json', 'textures/items/press_ember.png',
  ]);
  for (const [path, bytes] of Object.entries(files)) {
    assert.deepEqual(Buffer.from(bytes), readFileSync(join(out, 'resource_packs/disc', path)));
  }
  const text = path => Buffer.from(files[path]).toString();
  assert.equal(JSON.parse(text('manifest.json')).header.uuid, data.releaseRP);
  assert.deepEqual(JSON.parse(readFileSync(join(out, 'world_behavior_packs.json'))), []);
  const sample = readFileSync('src/examples/DiscLabel.mdx', 'utf8').split('```')[1].slice(4);
  const atlas = JSON.parse(text('textures/item_texture.json'));
  assert.deepEqual(atlas, JSON.parse(sample));
  const png = Buffer.from(files[atlas.texture_data.record_lava_chicken.textures + '.png']);
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [16, 16]);
  for (const lang of ['en_US', 'ko_KR']) {
    assert.match(text('texts/' + lang + '.lang'), /^item\.record_lava_chicken\.desc=§6[^\r\n]+§r\n$/);
  }
});

test('Disc lab compares IDs, versions, atlas keys, file paths and the same components on a second item', t => {
  const root = workspace(t);
  const uuids = new Set();
  for (const stage of lab) {
    const folder = join(root, stage);
    build(stage, folder);
    for (const type of ['behavior', 'resource']) {
      const [entry] = JSON.parse(readFileSync(join(folder, 'world_' + type + '_packs.json')));
      assert.equal(entry.pack_id, JSON.parse(readFileSync(join(folder, type + '_packs/disc/manifest.json'))).header.uuid);
      uuids.add(entry.pack_id);
    }
  }
  assert.equal(uuids.size, lab.length * 2);
  const get = (stage, path) => JSON.parse(readFileSync(join(root, stage, 'resource_packs/disc', path)));
  const item = (stage, name = 'music_disc_lava_chicken') => get(stage, 'items/' + name + '.json');
  for (const [stage, format] of [['rare', '1.10'], ['epic', '1.10'], ['early', '1.16.0'], ['edge', '1.16.100'], ['modern', '1.21.30']]) {
    const entry = item(stage);
    assert.equal(entry.format_version, format);
    assert.equal(entry['minecraft:item'].description.identifier, id);
    assert.deepEqual(entry['minecraft:item'].components, { 'minecraft:rarity': stage === 'rare' ? 'rare' : 'epic' });
  }
  assert.equal(item('alias-icon')['minecraft:item'].description.identifier, 'minecraft:record_lava_chicken');
  assert.deepEqual(item('legacy-icon')['minecraft:item'].components, item('modern-icon')['minecraft:item'].components);
  assert.deepEqual(item('pair')['minecraft:item'].components, item('pair', 'purple')['minecraft:item'].components);
  const atlas = stage => get(stage, 'textures/item_texture.json').texture_data;
  assert.equal(atlas('key').music_disc_lava_chicken.textures, 'textures/items/press_candidate');
  assert.equal(atlas('atlas').record_lava_chicken.textures, 'textures/items/press_ember');
  assert.deepEqual(atlas('file'), atlas('base'));
  assert.deepEqual(readFileSync(join(root, 'file/resource_packs/disc/textures/items/music_disc_lava_chicken.png')),
    readFileSync(join(root, 'key/resource_packs/disc/textures/items/press_candidate.png')));
  for (const stage of ['base', 'pair']) {
    execFileSync(process.execPath, ['--check', join(root, stage, 'behavior_packs/disc/scripts/inspect.js')]);
  }
});

test('Disc evidence preserves alias failures, color controls, per-stage diagnostics and RP-only command results', () => {
  assert.equal(data.rows.length, 139);
  assert.deepEqual(data.screens.map(r => r[0]), stages);
  assert.deepEqual(data.screens.filter(r => r[6]).map(r => r[0]), ['modern', 'modern-icon', 'edge']);
  assert.deepEqual(data.screens.filter(r => r[1] === 'ember').map(r => r[0]), ['atlas', 'release']);
  assert.deepEqual(data.screens.find(r => r[0] === 'file').slice(1, 5), ['mint', 'shared yellow', 'original', 'shared yellow']);
  for (const stage of lab) {
    const ids = row(stage, 'id');
    assert.equal(ids.length, 9);
    assert.deepEqual(ids.slice(0, 3).map(r => r.stack), data.releaseDiscs);
    for (const item of ids.slice(0, 3)) assert.equal(item.key, 'item.record.name');
    for (const [i, alias] of ids.slice(3, 5).entries()) {
      assert.equal(alias.id, data.legacyIds[i]);
      assert.equal(alias.stack, 'threw');
      assert.equal(alias.normalized, data.releaseDiscs[i]);
      assert.equal(alias.type, alias.normalized);
    }
    assert.deepEqual(row(stage, 'slots')[0].ids.slice(0, 3), data.releaseDiscs);
  }
  for (const stage of ['base', 'atlas']) {
    assert.deepEqual(row(stage, 'hand').map(r => [r.slot, r.match]), [[0, true], [1, false], [2, false]]);
  }
  assert.deepEqual(row('pair', 'controls')[0].ids, ['press:plain', 'press:purple']);
  assert.deepEqual(data.controls.pair['press:purple'], ['iris', 'magenta']);
  assert.deepEqual(data.giveCommands.map(r => r[1]), ['error', 'ok', 'error', 'ok']);
  assert.equal(data.releaseCommands.filter(([, key]) => key === 'commands.give.success').length, 3);
});
