import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { unzipSync } from 'fflate';
import { build, layout, panel, pocketLayout, readAmount, readout } from '../trials/addon-runtime/brass-gauge.mjs';

const file = name => readFileSync(new URL('../' + name, import.meta.url));
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const results = JSON.parse(file('trials/addon-runtime/results/brass-gauge.json'));
const labels = new Map(results.screens.map(s => [s.name, s.value]));
const current = '#item_durability_current_amount';
const limit = '#item_durability_total_amount';

test('One independent row in both profiles, guarded by the small chest screen', () => {
  const classic = layout(26);
  assert.equal(classic.small_chest_screen.$brass_active, true);
  assert.equal(classic.barrel_screen.$brass_active, false);
  assert.equal(classic.shulker_box_screen.$brass_active, false);
  const pocket = pocketLayout(26);
  assert.equal(pocket.small_chest_panel, undefined);
  for (const host of [classic.small_chest_panel_top_half, pocket.header_area]) {
    assert.equal(host['$brass_active|default'], false);
    const [patch] = host.modifications;
    assert.deepEqual([patch.operation, patch.array_name], ['insert_back', 'controls']);
    const gauge = patch.value[0].brass_readout;
    assert.equal(gauge.ignored, '(not $brass_active)');
    assert.equal(gauge.collection_name, 'container_items');
    const row = gauge.controls[0].brass_slot;
    assert.equal(row.collection_index, 26);
    assert.deepEqual(row.bindings, [{binding_type:'collection_details',binding_collection_name:'container_items'}]);
    const { amount, no_wear, bar } = Object.assign({}, ...row.controls);
    assert.deepEqual(amount.bindings, readout.bindings);
    assert.equal(amount.bindings.at(-1).source_property_name, '(' + limit + ' > 0)');
    assert.equal(no_wear.bindings.at(-1).source_property_name, '(not (' + limit + ' > 0))');
    assert.equal(bar.bindings.at(-2).source_property_name, '(' + limit + ' + (' + limit + ' = 0))');
    assert.equal(bar.bindings.at(-1).source_property_name, '(1 - ' + current + ' / #br_limit)');
  }
  for (const bad of [-1, 27, null, 3.5, NaN]) assert.throws(() => panel(bad), /slot/);
});

test('Both generated label chains match the published snippet and integer recurrence', () => {
  const snippet = file('src/examples/BrassGauge.mdx').toString().split('```js')[1].split('```')[0];
  const example = new Function(snippet + '\nreturn readout;')();
  const item = example.controls[0].row;
  assert.equal(item.collection_index, 0);
  assert.deepEqual(item.controls[0].amount.bindings, readout.bindings);
  assert.deepEqual(item.controls[0].amount.property_bag, readout.property_bag);
  assert.equal(Object.keys(readout.property_bag).length, 30);
  for (const [source, stem] of [[current,'br_current'], [limit,'br_total']]) {
    const chain = readAmount(source, stem);
    const weights = chain.map((binding, i) => {
      const weight = 2 ** (14 - i);
      const previous = i ? '#' + stem + (15 - i) : '0';
      const next = '#' + stem + (14 - i);
      assert.equal(binding.target_property_name, next);
      assert.equal(binding.binding_condition, 'always');
      assert.equal(binding.source_property_name,
        '(' + previous + ' + ' + weight + ' * (' + source + ' > ' + previous + ' + ' + (weight - 1) + '))');
      return weight;
    });
    assert.equal(weights.length, 15);
    for (let value = 0; value <= 32767; value++) {
      let total = 0;
      for (const w of weights) total += w * Number(Math.fround(value) > total + (w - 1));
      assert.equal(total, value);
    }
  }
});

test('Both RP archives regenerate all seven members tested in game, with no script', t => {
  const temp = mkdtempSync(join(tmpdir(), 'wiki-brass-'));
  t.after(() => rmSync(temp, { recursive:true, force:true }));
  for (const [variant, slot] of [[40,0], [41,26]]) {
    const dest = join(temp, String(variant));
    build(dest, slot);
    assert.throws(() => build(dest, slot), /EEXIST/);
    const files = unzipSync(readFileSync(join(dest, 'BrassGauge.mcpack')));
    assert.equal(Object.keys(files).length, 7);
    assert.deepEqual(Object.fromEntries(Object.entries(files).map(([key, bytes]) => [key, sha(bytes)])), results.files[variant]);
    const get = key => JSON.parse(Buffer.from(files[key]));
    assert.deepEqual(get('manifest.json').modules.map(m => m.type), ['resources']);
    assert.deepEqual(get('ui/chest_screen.json'), layout(slot));
    assert.deepEqual(get('ui/pocket_containers.json'), pocketLayout(slot));
    for (const fixture of ['bench', 'raw']) {
      const data = JSON.parse(readFileSync(join(dest, fixture, 'resource_packs', fixture, 'ui/chest_screen.json')));
      assert.deepEqual(data, layout(0, fixture === 'raw', false));
    }
  }
});

test('All 79 recorded readbacks match their items, and slot 1 never supplies the slot 0 label', () => {
  assert.deepEqual([results.bench.length, results.raw.length, results.edge.length], [17,10,52]);
  for (const group of [results.bench, results.raw, results.edge]) {
    let watched = '--/--', tick = -1;
    for (const {log, image, raw, bit, tests} of group) {
      assert.ok(log.tick > tick);
      tick = log.tick;
      assert.equal(log.lore, 0);
      assert.equal(log.named, false);
      assert.equal(log.remaining, log.max === null ? null : log.max - log.damage);
      if (log.slot === 0) watched = log.max === null ? '--/--' : log.remaining + '/' + log.max;
      if (!image) continue;
      assert.equal(labels.get(image), watched, image);
      if (group === results.raw) {
        const remaining = Number(watched.split('/')[0]) || 0;
        assert.equal(raw, 'Raw /');
        assert.equal(bit, remaining > 127 ? 128 : 0);
        assert.equal(tests, Number(remaining > 0) + Number(remaining > 100));
      }
    }
  }
  const readings = new Set(results.edge.slice(2).map(({log}) => log.remaining));
  assert.equal(readings.size, 50);
  for (let bit = 0; bit <= 14; bit++) {
    for (const off of [-1,0,1]) assert.ok(readings.has(2 ** bit + off));
  }
  assert.ok(readings.has(32767));
});

test('Control failures, mouse moves and profile switches remain distinct', () => {
  for (const [images, expected] of [
    [['pilot-iron', 'raw'], ['1/1','150/250']],
    [['demo-worn','demo-lift','demo-bow'], ['150/250','--/--','377/384']],
    [['last-bow','last-other','last-near','last-pocket','last-classic'], ['377/384','377/384','377/384',null,'377/384']],
    [['dual40-classic','dual40-pocket','dual40-other','dual40-pick'], ['150/250','150/250','150/250','694/2031']],
    [['dual41-classic','dual41-pocket','dual41-other','dual41-zero','dual41-restored'], ['377/384','377/384','377/384','0/250','--/--']],
  ]) assert.deepEqual(images.map(id => labels.get(id)), expected);
  assert.equal(results.hosts.length, 14);
  for (const {root, position} of results.hosts) assert.equal(!!position, root === 'small_chest_screen');
  assert.equal(labels.size, 113);
  for (const {name, sha256} of results.screens) {
    const path = name.startsWith('edge-') ? 'trials/addon-runtime/results/brass-gauge/' + name
      : 'static/img/design/addon-runtime/brass-gauge-' + name;
    assert.equal(sha(file(path + '.jpg')), sha256, name);
  }
});
