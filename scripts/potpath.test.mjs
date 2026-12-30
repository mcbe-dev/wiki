import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { unzipSync } from 'fflate';
import { files, generate } from '../trials/addon-runtime/potpath.mjs';

const root = new URL('../', import.meta.url);
const read = name => readFileSync(new URL(name, root), 'utf8').replaceAll('\r', '');
const trial = 'trials/addon-runtime/';
const data = JSON.parse(read(trial + 'results/potpath.json'));
const gallery = new URL('static/img/design/addon-runtime/potpath/', root);
const rp = 'resource_packs/probe/', bp = 'behavior_packs/probe/';

test('the standalone Potpath archive uses only BP and RP, with no script or test fixtures', () => {
  const dir = mkdtempSync(join(tmpdir(), 'potpath-'));
  try {
    const path = join(dir, 'Potpath.mcaddon');
    generate(path, true);
    assert.throws(() => generate(path, true), { code: 'EEXIST' });
    const outer = unzipSync(readFileSync(path));
    const value = (pack, key) => JSON.parse(Buffer.from(pack[key]).toString());
    const b = unzipSync(outer['Potpath-BP.mcpack']), r = unzipSync(outer['Potpath-RP.mcpack']);
    const manifest = value(b, 'manifest.json');
    assert.equal(manifest.dependencies[0].uuid, value(r, 'manifest.json').header.uuid);
    assert.equal(manifest.dependencies.length, 1);
    assert.deepEqual(manifest.modules.map(m => m.type), ['data']);
    assert.deepEqual(Object.keys(b).sort(), ['entities/beetle.json', 'entities/guide.json', 'manifest.json']);
    for (const key of ['beetle', 'guide']) {
      const body = value(b, 'entities/' + key + '.json')['minecraft:entity'];
      assert.equal(body.components['minecraft:timer'].time_down_event.event, 'aw:retire');
      assert.ok(body.component_groups['aw:gone']['minecraft:instant_despawn']);
      assert.equal(body.component_groups['aw:potpath_land']['minecraft:variant'].value, 1);
      assert.deepEqual(body.events['tp:sit_in_pot'].remove.component_groups, ['tp:seek_pot']);
      assert.ok(!JSON.stringify(body).includes('queue_command'));
    }
    assert.ok(![...Object.keys(b), ...Object.keys(r)].some(k => /lab|shutter|mcfunction/.test(k)));
    for (const k of Object.keys(b).filter(k => k.startsWith('entities/'))) {
      const id = value(b, k)['minecraft:entity'].description.identifier;
      assert.ok(id.startsWith('aw:potpath_'));
      const visual = value(r, k.replace('entities/', 'entity/').replace('.json', '.entity.json'));
      assert.equal(visual['minecraft:client_entity'].description.identifier, id);
    }
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('both localized pages link the original PNG captures and share one example', () => {
  const images = readdirSync(gallery);
  assert.ok(images.length >= 2);
  for (const prefix of ['docs/', 'i18n/en/docusaurus-plugin-content-docs/current/']) {
    const text = read(prefix + 'content/entities.mdx');
    assert.ok(text.includes('<Potpath />'));
    for (const file of images) {
      assert.ok(text.includes('/img/design/addon-runtime/potpath/' + file), file);
      const bytes = readFileSync(new URL(file, gallery));
      assert.equal(bytes.readUInt32BE(16), 1120);
      assert.equal(bytes.toString('ascii', 1, 4), 'PNG');
    }
  }
});

const recipe = 'minecraft:behavior.move_to_block';
function entity(entries, key) { return JSON.parse(entries[bp + 'entities/' + key + '.json']); }
function goal(entries, key) { return entity(entries, key)['minecraft:entity'].component_groups['tp:seek_pot'][recipe]; }

test('the sample changes only the selector list in the question and matches the script-free demo', () => {
  const lab = files(), demo = files(true);
  const source = goal(lab, 'source');
  assert.deepEqual(source.target_blocks, ['flower_pot', 'brewing_stand', 'cauldron', 'hopper']);
  assert.deepEqual(source.target_offset, [0, 0.5, 0]);
  assert.equal(source.goal_radius, 1.5);
  const direct = { ...source, target_blocks: source.target_blocks.map(k => 'tile.minecraft:' + k) };
  assert.deepEqual(goal(lab, 'list'), direct);
  assert.deepEqual(goal(demo, 'beetle'), direct);
  assert.deepEqual(JSON.parse(read('src/examples/Potpath.mdx').split('```')[1].slice(4)), { [recipe]: direct });
  assert.equal(entity(demo, 'beetle').format_version, '1.26.0');
  assert.equal(entity(demo, 'guide').format_version, '1.26.70');
  assert.deepEqual(goal(demo, 'guide'), goal(lab, 'base'));
  assert.deepEqual(goal(demo, 'guide'), { ...source, target_blocks: ['minecraft:gold_block'],
    target_offset: [0, 1, 0], goal_radius: 0.75 });
});

const worlds = ['primary', 'probe', 'bridge', 'clean'];
const groups = name => data[name].filter(a => a[1] === 'group');
const rows = (name, id) => data[name].filter(a => a[1] === 'lane' && a[2] === id);
const signs = (name, id) => rows(name, id).map(r => r[6].length ? '+' : r[5] ? '~' : '-').join('');
test('all 437 observations have a matching recipe, block and arrival state', () => {
  let total = 0, arrived = 0;
  assert.deepEqual(worlds.map(w => groups(w).length), [22, 6, 13, 23]);
  for (const w of worlds) {
    const entries = files(false, ['probe', 'bridge'].includes(w) && w);
    assert.equal(data[w].filter(a => a[1] === 'failed').length, 0);
    for (const group of groups(w)) {
      const lanes = rows(w, group[2]);
      const blocks = data[w].filter(r => r[1] === 'block' && r[2] === group[2]);
      assert.equal(lanes.length, group[7].length);
      assert.equal(blocks.length, lanes.length);
      for (const l of lanes) {
        assert.ok(goal(entries, l[4]));
        assert.equal(l[6].length, l[7]);
        assert.ok([0, 1].includes(l[7]));
        assert.equal(l[10], 0);
        total++;
        arrived += l[7];
      }
    }
  }
  assert.deepEqual([total, arrived], [437, 205]);
});

test('separate aliases from the positive controls and retain the two noisy worlds', () => {
  for (let i = 1; i <= 5; i++) {
    assert.equal(signs('primary', i), '--------');
    assert.equal(signs('probe', i), '--+-----');
    assert.equal(signs('bridge', i), '++++++--');
    assert.equal(signs('bridge', 6 + i), '++++++--');
    if (i < 5) assert.equal(signs('clean', i), '--+++++');
  }
  for (let i = 6; i <= 8; i++) assert.equal(signs('primary', i), '---+++++');
  for (let i = 9; i <= 16; i++) assert.equal(signs('primary', i), '--------');
  for (const [name, n] of [['probe', 24], ['bridge', 16]]) {
    const errors = data[name + 'Diagnostics'];
    assert.equal(errors.length, n);
    assert.ok(errors.every(e => e.includes('Missing referenced asset')));
  }
  const bridge = files(false, 'bridge');
  assert.deepEqual(['oldtag', 'first', 'before', 'after', 'modern'].map(k => entity(bridge, k + '_pot').format_version),
    ['1.21.120', '1.26.0', '1.26.39', '1.26.40', '1.26.70']);
  function states(id) { return data.bridge.find(l => l[1] === 'block' && l[2] === id)[6]; }
  assert.equal(states(7).update_bit, true);
  assert.equal(states(8).brewing_stand_slot_a_bit, false);
  assert.equal(states(9).fill_level, 6);
  assert.deepEqual(states(10), { facing_direction: 2, toggle_bit: false });
  assert.equal(states(11).bite_counter, 2);
});

test('movement, arrival and being at center are different observations', () => {
  const first = rows('clean', 5).map(l => l[6][0][1][2]);
  assert.deepEqual([first[0], first[4], first[5]], [1.9873, 3.0321, 0.9426]);
  for (const id of [7, 8]) {
    const [, tiny, half, feet] = rows('clean', id);
    assert.equal(signs('clean', id), '+++~++');
    assert.equal(feet[8], 1.281);
    assert.equal(tiny[8], 0.775);
    assert.equal(tiny[6][0][1][2], 1.275);
    assert.ok(half[6][0][1][1] > 64.7);
  }
  assert.equal(signs('clean', 9), '---');
  assert.equal(signs('clean', 11), '-------');
  const near = rows('clean', 10)[2];
  assert.equal(near[5], null);
  assert.equal(near[6][0][0], 3);
  assert.equal(signs('clean', 19), '----');
  assert.equal(signs('clean', 20), '---++');
  for (let i = 12; i <= 16; i++) assert.equal(signs('clean', i), [14, 15].includes(i) ? '----++++' : '++--++++');
  assert.equal(signs('primary', 22), '----+');
  assert.deepEqual([21, 22, 23].map(i => signs('clean', i)), ['++--+', '+++++', '+++++']);
});
