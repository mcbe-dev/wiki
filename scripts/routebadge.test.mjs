import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { unzipSync } from 'fflate';

const root = fileURLToPath(new URL('../trials/addon-runtime/routebadge/', import.meta.url));
const read = path => readFileSync(join(root, path), 'utf8').replaceAll('\r\n', '\n');
const report = JSON.parse(read('../results/routebadge.json'));
const patch = 'ui/data_driven_container_screen.json';
const cases = report.cases;
const hash = data => createHash('sha256').update(data).digest('hex');
const label = key => cases[key].tree.badge.map(path => path.match(/routebadge_[a-z]+/)[0]);
const types = key => cases[key].inbound.filter(r => r[1] === 'ContainerOpen').map(r => r[3]);

test('the RP is independent, deterministic and targets only the canonical screen path', () => {
  const tmp = mkdtempSync(join(tmpdir(), 'routebadge-test-'));
  try {
    for (const mode of ['demo', 'pair', 'lab', 'locale', 'separate']) {
      execFileSync(process.execPath, [join(root, 'build.mjs'), join(tmp, 'out', mode), mode]);
    }
    const bytes = (mode, file) => readFileSync(join(tmp, 'out', mode, file));
    const json = (mode, file) => JSON.parse(bytes(mode, file));
    const rp = 'resource_packs/RouteBadge/';
    const lab = 'resource_packs/RouteBadgeLab/';
    const pack = bytes('demo', 'RouteBadge.mcpack');
    assert.equal(hash(pack), report.sha256);
    assert.deepEqual(pack, bytes('pair', 'RouteBadge.mcpack'));
    assert.deepEqual(json('demo', 'world_behavior_packs.json'), []);
    assert.equal(hash(bytes('pair', 'Signalbox.mcpack')), report.behaviorSha256);
    assert.equal(hash(bytes('separate', 'Signalbox.mcpack')), report.behaviorSha256);
    const files = unzipSync(pack);
    assert.deepEqual(Object.keys(files).sort(), ['manifest.json', 'texts/en_US.lang', 'texts/ko_KR.lang', 'texts/languages.json', patch]);
    for (const [key, value] of Object.entries(files)) {
      assert.deepEqual(Buffer.from(value), bytes('pair', rp + key));
    }
    assert.deepEqual(json('pair', rp + 'manifest.json').modules.map(m => m.type), ['resources']);
    assert.equal(hash(files[patch]), report.patchSha256);
    assert.deepEqual(bytes('pair', rp + patch), bytes('lab', lab + patch));
    assert.deepEqual(bytes('pair', rp + patch), bytes('separate', rp + 'ui/routebadge.json'));
    assert.deepEqual(json('separate', rp + 'ui/_ui_defs.json').ui_defs, ['ui/routebadge.json']);
    assert.equal(existsSync(join(tmp, 'out/separate/RouteBadge.mcpack')), false);
    assert.equal(json('lab', lab + 'ui/chest_screen.json').namespace, 'chest');
    const blockTitle = id => json('locale', 'behavior_packs/SignalboxLab/blocks/' + id + '.json')
      ['minecraft:block'].components['minecraft:block_entity'].container.title;
    const keys = ['first', 'second', 'vanilla'].map(blockTitle);
    assert.deepEqual(keys, ['routebadge.box.one', 'routebadge.box.two', 'tile.chest.name']);
    assert.equal(blockTitle('relay'), blockTitle('other'));
    const text = bytes('locale', lab + 'texts/ko_KR.lang').toString();
    for (const key of keys.slice(0, 2)) assert.ok(text.includes(key + '=Signal Box\n'));
    const labels = json('locale', lab + patch).panel_top_half.modifications[0].value;
    assert.deepEqual(labels.slice(1).map(item => Object.values(item)[0].ignored),
      keys.map(key => "(not ($routebadge_title = '" + key + "'))"));
  } finally { rmSync(tmp, { recursive: true, force: true }); }
});

test('the published patch appends a title-filtered label and preserves the grid', () => {
  const ui = JSON.parse(read('routebadge.json'));
  assert.equal(ui.namespace, 'data_driven_container');
  assert.deepEqual(Object.keys(ui.panel_top_half), ['$routebadge_title', 'modifications']);
  assert.equal(ui.panel_top_half.$routebadge_title, '$container_title');
  const [op] = ui.panel_top_half.modifications;
  assert.equal(op.array_name, 'controls');
  assert.equal(op.operation, 'insert_back');
  const hint = op.value[0].routebadge_hint;
  assert.equal(hint.type, 'label');
  assert.equal(hint.ignored, "(not ($routebadge_title = 'Signal Box'))");
  assert.equal(hint.localize, true);
  assert.equal(read('../../../src/examples/RouteBadge.mdx').trim(), '```json\n' + read('routebadge.json').trim() + '\n```');
});

test('a blank header did not mean the slot update was lost', () => {
  for (const key of ['plain', 'misroute', 'pair']) {
    assert.equal(types(key)[0], 37);
    assert.ok(cases[key].inbound.some(row => row[1] === 'InventorySlot' && row[3] === 8 && row[5] === 2));
  }
  assert.deepEqual(cases.misroute.tree.labels, []);
  assert.deepEqual(cases.pair.tree.labels, cases.plain.tree.labels);
  assert.deepEqual(label('misroute'), []);
  assert.deepEqual(label('pair'), ['routebadge_hint']);
  assert.deepEqual(types('pair'), [37, 37]);
  const firstClose = cases.pair.inbound.find(r => r[1] === 'ContainerClose');
  assert.ok(cases.pair.inbound.some(r => r[0] < firstClose[0] && r[1] === 'InventorySlot' && r[3] === 0 && r[5] === 0));
});

test('the red chest patch and the blue custom container patch use distinct hosts', () => {
  for (const key of ['Chest', 'Barrel']) {
    assert.deepEqual(types(key), [0]);
    assert.deepEqual(label(key), ['routebadge_chest']);
    assert.match(cases[key].tree.labels[0], /small_chest_panel_top_half/);
  }
  for (const key of ['Relay', 'Control', 'Other']) {
    assert.deepEqual(types(key), [37]);
    assert.match(cases[key].tree.labels[0], /container_panel \/ panel_top_half/);
  }
  assert.deepEqual(label('Relay'), ['routebadge_hint']);
  assert.deepEqual(label('Other'), label('Relay'));
  assert.notEqual(cases.Other.events[0][2], cases.Relay.events[0][2]);
  assert.deepEqual(cases.Control.tree.hidden, []);
});

test('same displayed titles retain their distinct raw keys in matching', () => {
  for (const [key, suffix] of Object.entries({ Literal: 'hint', KeyOne: 'first', KeyTwo: 'second', VanillaKey: 'vanilla' })) {
    assert.deepEqual(types(key), [37]);
    assert.deepEqual(label(key), ['routebadge_' + suffix]);
    assert.deepEqual(cases[key].tree.hidden, cases[key].tree.badge);
    assert.deepEqual(cases[key].events.map(r => r[1]), ['opened', 'closed']);
  }
});
