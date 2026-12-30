import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { unzipSync } from 'fflate';
import { build, cell, inventory, layer } from '../trials/addon-runtime/parcel.mjs';

const file = path => readFileSync(new URL('../' + path, import.meta.url));
const report = JSON.parse(file('trials/addon-runtime/results/parcel.json'));
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const read = (phase, run = 'observe') => report.rows.find(x => x.run === run && x.phase === phase);
const controls = label => report.controls.find(r => r.scope === label);
const actions = (run, phase) => report.requests.filter(r => r.run === run && r.phase === phase);

test('Parcel ships just the same UI tested with and without the read-only probe', t => {
  const root = mkdtempSync(join(tmpdir(), 'parcel-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const out = join(root, 'packs');
  build(out);
  assert.throws(() => build(out), { code: 'EEXIST' });
  const load = (...segments) => readFileSync(join(out, ...segments));
  const pack = unzipSync(load('Parcel.mcpack'));
  assert.deepEqual(Object.keys(pack).sort(), ['manifest.json', 'pack_icon.png', 'ui/inventory_screen.json']);
  for (const [name, bytes] of Object.entries(pack)) {
    assert.deepEqual(Buffer.from(bytes), load('parcel', 'resource_packs', 'parcel', name));
  }
  assert.deepEqual(JSON.parse(load('parcel', 'world_behavior_packs.json')), []);
  assert.deepEqual(JSON.parse(load('plain', 'world_resource_packs.json')), []);
  for (const {run, ids, ui, bp} of report.runs.filter(r => r.run !== 'prelim')) {
    const list = ['behavior', 'resource'].map(type => JSON.parse(load(run, 'world_' + type + '_packs.json'))[0]?.pack_id ?? null);
    assert.deepEqual(list, ids);
    if (ui) assert.equal(hash(pack['ui/inventory_screen.json']), ui);
    if (bp) {
      const manifest = JSON.parse(load(run, 'behavior_packs', run, 'manifest.json'));
      assert.deepEqual(manifest.dependencies[0], { module_name: '@minecraft/server', version: '2.12.0' });
      assert.equal(hash(load(run, 'behavior_packs', run, 'scripts/observe.js')), bp);
    }
  }
  assert.deepEqual(JSON.parse(load('observe', 'resource_packs', 'observe', 'ui/inventory_screen.json')), inventory);
  assert.deepEqual(JSON.parse(Buffer.from(pack['ui/inventory_screen.json'])), inventory);
});

test('Thirty-six direct child buttons cover just the Classic bag and hotbar', () => {
  const [toggle, bag, bar] = layer.controls;
  assert.equal(toggle.aw_parcel_switch.toggle_default_state, false);
  assert.equal(layer.bindings[1].source_property_name, '(not #is_creative_mode)');
  const mdx = file('src/examples/Parcel.mdx').toString().replaceAll('\r\n', '\n');
  const [gate, excerpt] = mdx.split('```json\n').slice(1).map(s => JSON.parse(s.split('\n```')[0]));
  for (const [strip, name, n, dy] of [[bag.aw_parcel_bag, 'inventory', 27, -26], [bar.aw_parcel_bar, 'hotbar', 9, -5]]) {
    const collection = name + '_items';
    assert.equal(strip.collection_name, collection);
    assert.equal(strip.type, 'collection_panel');
    assert.deepEqual(strip.offset, [0, dy]);
    assert.equal(strip.controls.length, n);
    assert.deepEqual(strip.bindings, gate.bindings);
    assert.equal(strip.bindings[2].source_property_name, '(#quick and (#inventory_selected_item = -1))');
    for (const [i, item] of strip.controls.entries()) {
      const button = item['aw_' + name + '_' + i];
      assert.deepEqual(button, cell(collection, i));
      assert.equal(button.collection_index, i);
      assert.deepEqual(button.offset, [18 * (i % 9), 18 * Math.floor(i / 9)]);
      assert.equal(button.bindings[0].binding_collection_name, collection);
      assert.deepEqual(button.button_mappings[0], {
        from_button_id: 'button.menu_select', to_button_id: 'button.container_auto_place', mapping_type: 'pressed',
      });
    }
  }
  const { controls: faces, default_control, hover_control, pressed_control, ...slot } = cell('inventory_items', 0);
  assert.deepEqual(excerpt, slot);
  assert.equal(faces.length, 3);
});

test('The observed requests account for the sampled inventory and cursor after every click', () => {
  for (const run of ['plain', 'prelim', 'observe']) {
    const observed = report.rows.filter(row => row.run === run);
    let stacks;
    for (const row of observed) {
      const keys = row.slots.map(([i, type, n]) => [i, [type, n]]);
      if (row.cursor) keys.push(['cursor', row.cursor]);
      const sampled = new Map(keys);
      if (!stacks || row.phase.startsWith('stock-') || row.phase === 'full') stacks = new Map(sampled);
      for (const move of actions(run, row.phase)) {
        assert.equal(move.status, 0);
        assert.ok(move.response > move.packet);
        const [src, dst] = [move.from, move.to].map(([id, slot]) => {
          if (id === 59) return 'cursor';
          assert.equal(id, slot < 9 ? 28 : 29);
          return slot;
        });
        const [type, n] = stacks.get(src);
        const [other, existing] = stacks.get(dst) ?? [type, 0];
        assert.equal(type, other);
        assert.ok(move.count > 0 && move.count <= n && existing + move.count <= 64);
        if (n === move.count) stacks.delete(src);
        else stacks.set(src, [type, n - move.count]);
        stacks.set(dst, [type, existing + move.count]);
      }
      assert.deepEqual(stacks, sampled, run + ' / ' + row.phase);
    }
  }
});

test('Control, direct move, split, capacity and rejoin cases remain distinct', () => {
  for (const [run, a, b] of [['plain','sneak','pad-back'], ['observe','forward','reverse'], ['parcel','rp-quick','rp-back']]) {
    const move = phase => actions(run, phase).map(r => [r.from, r.to, r.count, r.status]);
    assert.deepEqual(move(a), [[[29,9], [28,0], 7, 0]]);
    assert.deepEqual(move(b), [[[28,0], [29,9], 7, 0]]);
  }
  for (const label of ['exact-shift','left-mod','right-mod']) assert.deepEqual(read(label, 'plain').cursor, ['amethyst_shard', 7]);
  assert.equal(read('exact-general', 'plain').cursor, null);
  assert.deepEqual(read('bag-a','prelim').cursor, ['amethyst_shard', 7]);
  assert.deepEqual(read('to-bar').cursor, ['amethyst_shard', 7]);
  for (const phase of ['enabled','rp-start']) assert.deepEqual([controls(phase).bag, controls(phase).bar], [27, 9]);
  for (const phase of ['on','split','reopen','rejoin','creative']) assert.equal(controls(phase).bag + controls(phase).bar, 0);
  const [first, second] = actions('observe','merge');
  assert.equal(first.packet, second.packet);
  assert.notEqual(first.id, second.id);
  assert.deepEqual([first.count,second.count], [3,9]);
  for (const phase of ['split','split-off','split-on']) assert.deepEqual(read(phase).cursor, ['brick', 2]);
  assert.equal(read('recombine').cursor, null);
  assert.equal(actions('observe', 'blocked').length, 0);
  assert.deepEqual(read('blocked').slots, read('full').slots);
  assert.deepEqual(read('save').slots, read('rejoin').slots);
  assert.deepEqual(read('rejoin').slots.find(([i]) => i === 8), [8, 'amethyst_shard', 7]);
});

test('Both articles show the recorded pictures and the shared excerpt', () => {
  for (const dir of ['docs', 'i18n/en/docusaurus-plugin-content-docs/current']) {
    const article = file(dir + '/server-ui/inventory-menus.mdx').toString();
    assert.ok(article.includes('<Parcel />'));
    for (const {img, size, sha256} of report.screens) {
      const path = '/img/design/addon-runtime/parcel-' + img + '.jpg';
      assert.ok(article.includes(path));
      const bytes = file('static' + path);
      assert.equal(bytes.length, size);
      assert.equal(hash(bytes), sha256);
    }
  }
});
