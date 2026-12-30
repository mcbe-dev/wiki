import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { unzipSync } from 'fflate';
import { beamBar, build, entity, overlay, patch } from '../trials/addon-runtime/sun-kiln.mjs';

const source = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8');

test('Sun Kiln release ships only the example, with the same display and script as the probe', t => {
  const temp = mkdtempSync(join(tmpdir(), 'sun-kiln-'));
  t.after(() => rmSync(temp, { recursive: true, force: true }));
  const out = join(temp, 'packs');
  build(out);
  assert.throws(() => build(out), { code: 'EEXIST' });
  const kit = unzipSync(readFileSync(join(out, 'SunKiln.mcaddon')));
  const read = path => JSON.parse(Buffer.from(kit[path]).toString());
  const bp = read('SunBP/manifest.json'), rp = read('SunRP/manifest.json');
  assert.equal(bp.modules[1].entry, 'scripts/kiln.js');
  assert.deepEqual(bp.dependencies, [
    { module_name: '@minecraft/server', version: '2.12.0' },
    { uuid: rp.header.uuid, version: rp.header.version },
  ]);
  assert.deepEqual(rp.header.min_engine_version, [1, 26, 70]);
  const list = Object.keys(kit);
  assert.deepEqual(list.filter(n => n.endsWith('.js')), ['SunBP/scripts/kiln.js']);
  assert.deepEqual(list.filter(n => n.includes('/items/')), ['SunBP/items/kiln_dial.json']);
  assert.equal(list.some(n => /probe|loot_tables|recipes|trading|functions/.test(n)), false);
  assert.equal(read('SunBP/items/kiln_dial.json')['minecraft:item'].components['minecraft:durability'].max_durability, 3107);
  assert.equal(read('SunBP/entities/kiln_box.json')['minecraft:entity'].components['minecraft:inventory'].inventory_size, 19);
  for (const path of list) {
    const [top, ...relative] = path.split('/');
    const type = top === 'SunBP' ? 'behavior_packs' : 'resource_packs';
    for (const variant of ['kiln', 'burn']) {
      if (variant === 'burn' && path.endsWith('/manifest.json')) continue;
      const bytes = readFileSync(join(out, variant, type, variant, ...relative));
      assert.deepEqual(Buffer.from(kit[path]), bytes);
    }
  }
  assert.doesNotMatch(Buffer.from(kit['SunBP/scripts/kiln.js']).toString(),
    /storage\(player\)|getAllPlayers|runCommand|itemLock|lockMode|amethyst_shard|aw:probe|setEquipment/i);
});

// Run the actual release functions with an isolated inventory and marker.
// There is no Minecraft process involved in this check.
async function logic() {
  const behavior = source('trials/addon-runtime/sun-kiln.js');
  const mock = `
  const EntityComponentTypes = { Inventory: 'inventory' };
  const ItemComponentTypes = { Durability: 'durability' };
  const system = { afterEvents: { scriptEventReceive: { subscribe() {} } } };
  class ItemStack {
    constructor(typeId, amount) {
      this.typeId = typeId;
      this.amount = amount;
      this.data = new Map();
      this.wear = { damage: 0, maxDurability: 3107 };
    }
    getComponent(key) { return key === 'durability' ? this.wear : undefined; }
    getDynamicProperty(key) { return this.data.get(key); }
    setDynamicProperty(key, value) { this.data.set(key, value); }
  }`;
  const code = behavior.replace(/^import .*? from '@minecraft\/server';/, mock);
  return import('data:text/javascript;base64,' + Buffer.from(code).toString('base64'));
}

test('A missing or unrelated marker never changes progress or overwrites a foreign item', async () => {
  const api = await logic();
  const data = new Map();
  let marker;
  let writes = 0;
  const inventory = {
    size: 19,
    getItem(index) { assert.equal(index, api.slot); return marker; },
    setItem(index, value) { assert.equal(index, api.slot); marker = value; writes++; },
  };
  const box = {
    id: 'demo-a',
    getComponent: key => key === 'inventory' ? { container: inventory } : undefined,
    getDynamicProperty: key => data.get(key),
    setDynamicProperty: (key, value) => data.set(key, value),
  };
  data.set(api.valueKey, 0);
  marker = api.display(box, 0);
  for (const n of [0, 1, 37, 50, 100, 74, 0]) {
    const before = writes;
    const old = data.get(api.valueKey);
    assert.equal(api.publish(box, n), n === old ? 'same' : 'written');
    assert.equal(data.get(api.valueKey), n);
    assert.equal(marker.wear.damage, 3106 - n);
    assert.equal(marker.nameTag.endsWith(n + '%'), true);
    assert.equal(api.publish(box, n), 'same');
    assert.equal(writes - before, n === old ? 0 : 1);
  }
  const previous = writes;
  for (const n of [-1, 101, NaN, 0.5, '12']) assert.equal(api.publish(box, n), 'range');
  for (const other of [undefined, { typeId: 'minecraft:paper' }, api.display({ id: 'demo-b' }, 100)]) {
    marker = other;
    assert.equal(api.publish(box, 88), 'foreign');
    assert.equal(marker, other);
    assert.equal(data.get(api.valueKey), 0);
  }
  assert.equal(writes, previous);
  marker = api.display(box, 100);
  assert.equal(api.publish(box, 0), 'written');
  assert.equal(marker.wear.damage, 3106);
  assert.equal(api.handle({ id: 'other', dimension: { getEntities: () => [box] } }, '90'), 'missing');
  assert.equal(data.get(api.valueKey), 0);
});

const record = JSON.parse(source('trials/addon-runtime/results/sun-kiln.json'));
const firstWindow = run => {
  const rows = record.packets.filter(r => r.run === run);
  assert.equal(rows[0].name, 'ContainerOpen');
  const end = rows.findIndex(r => r.name === 'ContainerClose');
  assert.ok(end > 1);
  return rows.slice(1, end);
};
const sample = (phase, run = 'probe') => {
  const row = record.rows.find(r => r.phase === phase && r.run === run);
  assert.ok(row, phase);
  return row;
};
const sha = bytes => createHash('sha256').update(bytes).digest('hex');

test('The published snippets, slot routing and tested release sources agree', () => {
  const article = source('src/examples/SunKiln.mdx').replaceAll('\r\n', '\n');
  const logic = source('trials/addon-runtime/sun-kiln.js').replaceAll('\r\n', '\n');
  assert.ok(logic.includes(article.split('```js\n')[1].split('\n```')[0]));
  assert.deepEqual(JSON.parse(article.split('```json\n')[1].split('\n```')[0]), beamBar);
  const route = overlay.panel.controls[0].route;
  assert.equal(route.collection_name, 'container_items');
  const frame = route.controls[0].aw_kiln_frame;
  const size = entity['minecraft:entity'].components['minecraft:inventory'].inventory_size;
  assert.equal(frame.collection_index, size - 1);
  assert.deepEqual(frame.controls[0].cargo.grid_dimensions, [9, 2]);
  assert.equal(frame.controls[1].meter.controls[2].progress, beamBar);
  assert.equal(frame.controls[1].meter.controls[3].first_line.clips_children, true);
  assert.doesNotMatch(JSON.stringify(frame.controls[1]), /button|chest_grid_item/);
  const inverse = patch.small_chest_grid.modifications[0].value[0];
  assert.equal(inverse.source_control_name, 'aw_kiln_frame');
  assert.equal(inverse.source_property_name, '(not #visible)');
  for (const run of record.runs.filter(r => ['probe', 'guide'].includes(r.run))) {
    assert.equal(sha(logic), run.script);
    assert.equal(sha(JSON.stringify(overlay, null, 2) + '\n'), run.overlay);
    assert.equal(sha(JSON.stringify(patch, null, 2) + '\n'), run.chest);
  }
});

test('The open window, measured widths and the observer-free demonstration agree', () => {
  assert.deepEqual(record.pixels.map(r => r.percent), [0, 37, 50, 100, 68, 1, 0, 82]);
  for (const r of record.pixels) {
    assert.equal(r.track, 400);
    assert.equal(r.filled, r.percent * 4);
    assert.ok(record.screens.some(pic => pic.run === 'probe' && pic.img === r.img));
  }
  for (const [run, expected] of [
    ['probe', record.pixels.slice(1).map(r => r.percent)],
    ['guide', [25, 50, 75, 100, 64, 37, 0, 55]],
  ]) {
    const dial = firstWindow(run).filter(r => r.name === 'InventorySlot' && r.slot === 18);
    assert.ok(dial.every(r => r.window === 2 && r.count === 1));
    assert.deepEqual(dial.map(r => 3106 - r.damage), expected.flatMap(n => [n, n]));
  }
  assert.equal(sample('set-101').progress, 82);
  assert.equal(sample('spawn').progress, 82);
  assert.equal(sample('spawn').damage, 3024);
  const stale = sample('stale-read');
  assert.equal(stale.progress, 61);
  assert.equal(3106 - stale.damage, 99);
  const fixed = record.rows.find(r => r.run === 'probe' && r.tick > stale.tick && r.phase === 'set-61');
  assert.equal(fixed.damage, 3045);
  for (const [phase, cell] of [['set-84', null], ['set-24', 'minecraft:paper'], ['set-94', 'aw:kiln_dial']]) {
    const row = sample(phase);
    assert.equal(row.progress, 61);
    assert.equal(row.cell, cell);
    assert.equal(row.own, false);
  }
  assert.equal(sample('plain').nameMatches, false);
});

test('Cargo requests stay in the first two rows, but the stock layout allowed taking a locked dial', () => {
  const window = firstWindow('probe');
  const transfers = window.filter(r => r.name === 'ItemStackRequest');
  assert.equal(transfers.length, 8);
  for (const row of transfers) {
    assert.equal(row.count, 7);
    for (const slot of [row.source, row.target]) assert.ok(['7,1', '59,0', '29,9'].includes(slot.join(',')));
    assert.ok(window.some(r => r.name === 'ItemStackResponse' && r.request === row.request && r.status === 0));
  }
  for (const phase of ['before-meter', 'after-meter', 'meter-slow', 'out-slow', 'back-slow', 'spawn']) {
    const row = sample(phase);
    assert.equal(row.own, true);
    assert.equal(row.damage, 3024);
    assert.equal(row.held + row.stored, 7);
    assert.deepEqual(row.inPlayer, []);
  }
  assert.equal(sample('out-slow').held, 7);
  assert.equal(sample('back-slow').stored, 7);
  const raw = record.packets.filter(r => r.run === 'raw' && [-7, -9].includes(r.request));
  assert.deepEqual(raw.filter(r => r.source).map(r => [r.source, r.target]),
    [[[7, 18], [59, 0]], [[59, 0], [29, 10]]]);
  assert.deepEqual(raw.filter(r => r.status !== undefined).map(r => r.status), [0, 0]);
  assert.equal(sample('slot', 'raw').lock, 'slot');
  assert.deepEqual(sample('locked-retry', 'raw').inPlayer, ['10/slot']);
});

test('Every public screenshot matches the measured JPEG', () => {
  assert.equal(new Set(record.screens.map(pic => pic.img)).size, 32);
  for (const pic of record.screens) {
    const path = '../static/img/design/addon-runtime/sun-kiln-' + pic.img + '.jpg';
    const jpeg = readFileSync(new URL(path, import.meta.url));
    assert.equal(jpeg.length, pic.size);
    assert.equal(sha(jpeg), pic.sha256, pic.img);
  }
});
