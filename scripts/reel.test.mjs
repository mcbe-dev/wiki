import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { unzipSync } from 'fflate';
import { build } from '../trials/addon-runtime/reel/build.mjs';
import { rows } from '../trials/addon-runtime/reel/matrix.mjs';
import { measure } from '../trials/addon-runtime/reel/measure.mjs';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const log = JSON.parse(read('trials/addon-runtime/results/reel.json'));
const decode = bytes => JSON.parse(Buffer.from(bytes).toString('utf8'));

function make(t, stage) {
  const temp = mkdtempSync(join(tmpdir(), 'reel-'));
  t.after(() => rmSync(temp, { recursive: true, force: true }));
  const root = join(temp, 'test');
  build(stage, root);
  const stock = ['gem', 'stock'].includes(stage);
  const zip = readFileSync(join(root, 'reel-' + stage + (stock ? '.mcpack' : '.mcaddon')));
  const files = unzipSync(zip);
  const rp = stock ? '' : 'RP/';
  for (const [path, bytes] of Object.entries(files)) {
    const loose = stock ? 'resource_packs/reel/' + path
      : path.replace(/^BP\//, 'behavior_packs/reel/').replace(/^RP\//, 'resource_packs/reel/');
    assert.deepEqual(Buffer.from(bytes), readFileSync(join(root, loose)), path);
  }
  const manifest = decode(files[rp + 'manifest.json']);
  const world = role => decode(readFileSync(join(root, 'world_' + role + '_packs.json')));
  assert.deepEqual(world('resource'), [{ pack_id: manifest.header.uuid, version: manifest.header.version }]);
  assert.deepEqual(manifest.header.min_engine_version, [1, 26, 70]);
  if (stock) {
    assert.deepEqual(world('behavior'), []);
    assert.ok(Object.keys(files).every(path => path === 'manifest.json' || path.startsWith('textures/')));
  } else {
    const bp = decode(files['BP/manifest.json']);
    assert.deepEqual(bp.dependencies[0], { uuid: manifest.header.uuid, version: manifest.header.version });
    assert.deepEqual(world('behavior'), [{ pack_id: bp.header.uuid, version: bp.header.version }]);
    assert.equal(bp.modules.some(m => m.type === 'script'), stage === 'signal');
  }
  const atlas = decode(files[rp + 'textures/terrain_texture.json']);
  const flips = decode(files[rp + 'textures/flipbook_textures.json']);
  for (const f of flips) {
    const bytes = Buffer.from(files[rp + f.flipbook_texture + '.png']);
    assert.equal(bytes.readUInt32BE(16), 16);
    assert.equal(bytes.readUInt32BE(20), 64);
    assert.ok(atlas.texture_data[f.atlas_tile]);
    assert.equal(f.ticks_per_frame, 12);
    assert.equal(f.blend_frames, false);
  }
  return { files, atlas, flips };
}

test('The resource-only gem pack changes one vanilla key, in array order', t => {
  const { files, atlas, flips } = make(t, 'gem');
  const blocks = [...read('src/examples/ReelAtlas.mdx').matchAll(/```json\s+([\s\S]*?)```/g)];
  assert.deepEqual(blocks.map(m => JSON.parse(m[1])), [atlas, flips]);
  assert.deepEqual(Object.keys(atlas.texture_data), ['diamond_block']);
  const choices = atlas.texture_data.diamond_block.textures.variations;
  assert.deepEqual(choices.map(v => v.weight), [1, 1, 1]);
  assert.deepEqual(flips.map(v => v.atlas_tile_variant), [0, 1, 2]);
  for (const [i, v] of choices.entries()) {
    assert.ok(!('atlas_index' in flips[i]));
    assert.equal(flips[i].flipbook_texture, v.path + '_spin');
    assert.equal(Buffer.from(files[v.path + '.png']).readUInt32BE(20), 16);
  }
});

test('Both mixed walls bind the same files but use different tile keys', t => {
  const a = make(t, 'stock'), b = make(t, 'custom');
  assert.equal(rows.length, 10);
  for (const [name, stock, key = stock] of rows) {
    const tile = 'reel_' + name;
    assert.deepEqual(a.atlas.texture_data[key], b.atlas.texture_data[tile]);
    const block = decode(b.files['BP/blocks/' + name + '.json'])['minecraft:block'];
    assert.equal(block.description.identifier, 'reel:' + name);
    assert.equal(block.components['minecraft:material_instances']['*'].texture, tile);
    const one = a.flips.filter(f => f.atlas_tile === key);
    const two = b.flips.filter(f => f.atlas_tile === tile);
    assert.deepEqual(one.map(f => ({ ...f, atlas_tile: tile })), two);
    if (name === 'shuffled') assert.deepEqual(one.map(v => v.atlas_tile_variant), [2, 0, 1]);
    if (name === 'middle') assert.deepEqual(one.map(v => v.atlas_tile_variant), [1]);
    if (name === 'once') assert.equal(one[0].atlas_tile_variant, undefined);
    if (name === 'outer') assert.ok(Array.isArray(a.atlas.texture_data[key].textures));
    for (const f of one) assert.deepEqual(a.files[f.flipbook_texture + '.png'], b.files['RP/' + f.flipbook_texture + '.png']);
  }
  for (const [s, expected] of [['stock', ['emerald_block', 'lapis_block']], ['custom', ['reel_index', 'reel_both']]]) {
    assert.deepEqual(log.errors[s], Array.from({ length: 2 }, () => expected.flatMap(key => [1, 2].map(index =>
      'Texture ' + key + ' is using an invalid atlas index ' + index + ' for the expected UV count 1'))).flat());
  }
});

test('A single saved block switches material on placement and binds three independent tiles', t => {
  const { files, flips } = make(t, 'signal');
  const bp = decode(files['BP/manifest.json']);
  assert.deepEqual(bp.dependencies[1], { module_name: '@minecraft/server', version: '2.12.0' });
  const js = Buffer.from(files['BP/scripts/main.js']).toString('utf8').replaceAll('\r', '');
  assert.ok(js.includes(read('src/examples/ReelChoice.mdx').replaceAll('\r', '').split('```js\n')[1].split('```')[0].trim()));
  const data = decode(files['BP/blocks/signal.json'])['minecraft:block'];
  assert.deepEqual(data.description.states, { 'reel:color': [0, 1, 2] });
  assert.deepEqual(data.components['reel:choose'], {});
  assert.equal(data.permutations.length, 2);
  const tiles = [data, ...data.permutations].map(v => v.components['minecraft:material_instances']['*'].texture);
  assert.equal(new Set(tiles).size, 3);
  assert.deepEqual(tiles, flips.map(f => f.atlas_tile));
  assert.deepEqual(data.permutations.map(p => p.condition), [1, 2].map(i => "q.block_state('reel:color') == " + i));
  assert.ok(flips.every(f => !('atlas_index' in f) && !('atlas_tile_variant' in f)));
});

test('Recalculate all wall and signal patches from the original crops', () => {
  assert.deepEqual(measure(), log.frames);
  const entries = Object.entries(log.frames);
  const initial = log.frames['stock-0'].map(v => v.hues);
  for (const tag of ['stock', 'custom']) {
    const sequence = entries.filter(([name]) => name.startsWith(tag + '-')).map(([, frame]) => frame);
    assert.equal(sequence.length, 8);
    for (const frame of sequence) assert.deepEqual(frame.map(v => v.hues), initial);
    const moving = initial.map((row, r) => Array.from(row).filter((_, c) =>
      new Set(sequence.map(frame => frame[r].corners[c])).size > 1).length);
    assert.deepEqual(moving, [0, 16, 16, 16, 8, 2, 16, 16, 16, 16]);
    for (const frame of sequence) {
      for (const [r, expected] of [[4, 'Z'], [5, 'A']]) {
        for (const [i, hue] of Array.from(frame[r].hues).entries()) assert.equal(frame[r].corners[i] !== '-', hue === expected);
      }
    }
  }
  assert.deepEqual(initial.map(row => new Set(row).size), [3, 1, 3, 1, 3, 3, 1, 3, 3, 1]);
  const gem = log.frames['gem-0'].map(v => v.hues).join('');
  assert.deepEqual(Array.from('ZAI', c => gem.split(c).length - 1), [53, 56, 51]);
  for (const [key, frame] of entries) {
    if (key.startsWith('gem-')) assert.equal(frame.map(v => v.hues).join(''), gem);
  }
  assert.equal(log.frames['gem-0'].map(v => v.corners).join(''), '1'.repeat(160));
  assert.equal(log.frames['gem-2'].map(v => v.corners).join(''), '3'.repeat(160));
});

test('Only the four replaced positions reroll after ten saved states match through rejoin', () => {
  const { initial, rejoined, replacedByHand, preliminary } = log.signal;
  assert.deepEqual(log.errors.gemAndSignal, []);
  assert.ok(preliminary.some(v => v.z !== 11));
  assert.deepEqual(rejoined, initial);
  assert.equal(initial.length, 10);
  assert.deepEqual(replacedByHand.map(v => v.x), [7, 8, 9, 10]);
  const after = initial.map(v => replacedByHand.find(w => w.x === v.x) ?? v);
  assert.equal(after.filter((v, i) => v.color !== initial[i].color).length, 3);
  const hue = values => values.map(({ color, x, y, z }, i) => {
    assert.deepEqual([x, y, z], [4 + i, 84, 11]);
    return 'ZAI'[color];
  }).reverse().join('');
  const names = Object.keys(log.frames).filter(k => k.startsWith('signal-'));
  assert.equal(names.length, 7);
  for (const name of names) {
    const [row] = log.frames[name];
    assert.equal(row.hues, hue(name.startsWith('signal-rebuilt-') ? after : initial));
    assert.match(row.corners, /^[0-3]{10}$/);
  }
  assert.notEqual(log.frames['signal-rejoined-0'][0].corners, log.frames['signal-rejoined-1'][0].corners);
});
