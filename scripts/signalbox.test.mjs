import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { unzipSync } from 'fflate';

const root = fileURLToPath(new URL('../trials/addon-runtime/signalbox/', import.meta.url));
const read = name => readFileSync(join(root, name), 'utf8').replaceAll('\r\n', '\n');
const report = JSON.parse(read('../results/signalbox.json'));
const cases = report.cases;
const events = (name, kind) => cases[name].events.filter(r => r[1] === kind);
const opens = key => cases[key].inbound.filter(r => r[1] === 'ContainerOpen');
const closes = key => cases[key].inbound.filter(r => r[1] === 'ContainerClose');

test('stable archive matches the measured build and contains no test component or commands', () => {
  const tmp = mkdtempSync(join(tmpdir(), 'signalbox-test-'));
  try {
    for (const mode of ['demo', 'lab', 'gate']) {
      execFileSync(process.execPath, [join(root, 'build.mjs'), join(tmp, 'packs', mode), mode]);
    }
    const dir = join(tmp, 'packs');
    const data = readFileSync(join(dir, 'demo/Signalbox.mcpack'));
    assert.equal(createHash('sha256').update(data).digest('hex'), report.sha256);
    const pack = unzipSync(data);
    const json = file => JSON.parse(Buffer.from(pack[file]).toString());
    assert.deepEqual(Object.keys(pack).sort(), ['blocks/relay.json', 'manifest.json', 'recipes/relay.json', 'scripts/main.js']);
    for (const [file, bytes] of Object.entries(pack)) {
      assert.deepEqual(Buffer.from(bytes), readFileSync(join(dir, 'demo/behavior_packs/Signalbox', file)));
      assert.doesNotMatch(Buffer.from(bytes).toString(), /signalbox:watch|lab\.js|runCommand|scriptEvent|clearAll|setItem/);
    }
    assert.deepEqual(json('manifest.json').dependencies, [{ module_name: '@minecraft/server', version: '2.12.0' }]);
    const parts = json('blocks/relay.json')['minecraft:block'].components;
    assert.deepEqual(parts['minecraft:block_entity'], { dynamic_properties: true, container: { slot_count: 9, title: 'Signal Box' } });
    assert.equal(parts['minecraft:redstone_consumer'].min_power, 0);
    assert.ok(parts['signalbox:route']);
    const recipe = json('recipes/relay.json')['minecraft:recipe_shapeless'];
    assert.deepEqual(recipe.ingredients.map(x => x.item), ['minecraft:chest', 'minecraft:repeater']);
    assert.deepEqual(recipe.result, { item: 'signalbox:relay', count: 1 });
    const gate = name => JSON.parse(readFileSync(join(dir, 'gate/behavior_packs/SignalboxGate/blocks', name + '.json')))
      ['minecraft:block'].components['minecraft:block_entity'].container;
    assert.deepEqual(['hidden', 'visible', 'control'].map(x => gate(x).show_ui_on_interaction), [false, true, undefined]);
    assert.equal(read('../../../src/examples/Signalbox.mdx').trim(), '```js\n' + read('main.js').trim() + '\n```');
  } finally { rmSync(tmp, { recursive: true, force: true }); }
});

test('only a sampled low-to-high transition exchanges two actual slots', () => {
  let update;
  const registry = { registerCustomComponent(id, hooks) {
    assert.equal(id, 'signalbox:route');
    update = hooks.onRedstoneUpdate;
  } };
  const system = { beforeEvents: { startup: { subscribe(fn) { fn({ blockComponentRegistry: registry }); } } } };
  Function('system', read('main.js').replace(/^import .*$/gm, ''))(system);
  const paper = { name: 'Mail', count: 3 }, tool = { durability: 17 };
  const stacks = [paper, 17, 9, null, 'unchanged', 2, 4, 8, tool];
  let calls = 0;
  const container = { size: 9, isValid: true, swapItems(a, b, peer) {
    calls++;
    assert.equal(peer, container);
    assert.deepEqual([a, b], [0, 8]);
    [stacks[a], stacks[b]] = [stacks[b], stacks[a]];
  } };
  const state = new Map();
  const block = { getComponent: id => ({ 'minecraft:dynamic_properties': state, 'minecraft:inventory': { container } })[id] };
  const levels = (...values) => values.forEach(powerLevel => update({ block, powerLevel }));
  levels(15, 15, 2, 0, 0);
  assert.equal(calls, 0);
  levels(1, 2, 15, 0);
  assert.equal(calls, 1);
  assert.equal(stacks[0], tool);
  assert.equal(stacks[8], paper);
  stacks[0] = undefined;
  levels(15, 0);
  assert.equal(calls, 2);
  assert.equal(stacks[8], undefined);
  assert.equal(stacks[0], paper);
  assert.equal(stacks[4], 'unchanged');
  container.isValid = false;
  levels(15, 0);
  container.isValid = true;
  container.size = 8;
  levels(15, 0);
  assert.equal(calls, 2);
});

test('both experiment settings agree on the three display options', () => {
  for (const mode of ['off', 'on']) {
    const hidden = mode + 'Hidden';
    assert.equal(events(hidden, 'interact').length, 1);
    assert.equal(events(hidden, 'opened').length, 0);
    assert.deepEqual(events(hidden, 'read').at(-1)[4], [['apple', 2], [], ['paper', 3]]);
    assert.equal(opens(hidden).length, 0);
    for (const key of [mode + 'Visible', mode + 'Omitted']) {
      assert.equal(events(key, 'interact').length, 0);
      assert.equal(events(key, 'opened').length, 1);
      assert.deepEqual(opens(key).map(r => r[3]), [37]);
    }
  }
});

test('one window survives edits and power changes, with valid pre-change containers', () => {
  for (const key of ['steady', 'lamp', 'relay', 'onOmitted']) {
    const { events: rows, inbound } = cases[key];
    assert.equal(opens(key).length, 1);
    assert.equal(events(key, 'closed').length, 1);
    assert.equal(rows.at(-1)[1], 'closed');
    assert.ok(events(key, 'read').every(r => r[6] === 17 && r[8] === true));
    assert.ok(inbound.every(r => r[2] === inbound[0][2]));
    assert.ok(closes(key).every(r => r[4] === false));
    assert.ok(inbound.filter(r => r[1] === 'InventorySlot').every(r => r[0] < closes(key)[0][0]));
  }
  for (const key of ['steady', 'onOmitted']) {
    const values = events(key, 'read').filter(r => r[2].startsWith('indicator')).map(r => r[4][1]);
    assert.deepEqual(values, [['diamond', 1], ['coal', 1]]);
  }
  assert.deepEqual(events('steady', 'read').at(-1)[4], [[], [], []]);
  assert.deepEqual(events('lamp', 'read').map(r => r[7]), [false, true, false, false]);
  assert.deepEqual(events('relay', 'read').map(r => r[4][0][0]), ['apple', 'paper', 'paper', 'apple', 'apple']);
});

test('server closes when the old block disappears, distance closes without invalidating it', () => {
  for (const key of ['replace', 'rebuild', 'onRebuild']) {
    assert.equal(events(key, 'op')[0][0], events(key, 'closed')[0][0]);
    assert.equal(events(key, 'closed')[0][3], 'minecraft:player');
    assert.deepEqual(closes(key)[0].slice(3), [37, true]);
    assert.deepEqual(events(key, 'read').at(-1).slice(4, 5), [[[], [], []]]);
    assert.equal(events(key, 'read').at(-1)[8], false);
  }
  assert.equal(events('replace', 'closed')[0][2], 'signalbox:relay');
  assert.equal(closes('distance')[0][4], false);
  assert.deepEqual(events('distance', 'read').at(-1).slice(6), [17, false, true]);
});

test('the Survival pack changes only the two ends through three pulses before a manual close and reopen', () => {
  const inbound = [...cases.demo.inbound, ...cases.demoTake.inbound];
  const close = inbound.find(r => r[1] === 'ContainerClose');
  assert.deepEqual(inbound.filter(r => r[1] === 'ContainerOpen').map(r => r.slice(2)),
    [[3, 37, [8, -60, 8]], [4, 37, [8, -60, 8]]]);
  const changed = inbound.filter(r => r[1] === 'InventorySlot');
  assert.ok(changed.every(r => r[2] === 3 && r[0] < close[0] && [0, 8].includes(r[3])));
  const counts = slot => changed.filter(r => r[3] === slot).map(r => r[5]).filter((n, i, a) => !i || n !== a[i - 1]);
  assert.deepEqual(counts(0), [3, 2, 0]);
  assert.deepEqual(counts(8), [2, 3, 0, 2]);
});
