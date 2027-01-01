import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { unzipSync } from 'fflate';
import { moveOne, ports, route } from '../trials/addon-runtime/flume/route.js';

const root = fileURLToPath(new URL('../trials/addon-runtime/flume/', import.meta.url));
const read = name => readFileSync(join(root, name), 'utf8');
const report = JSON.parse(read('../results/flume.json'));
class Stack {
  constructor(id, amount = 1, tag = null, maxAmount = 64) {
    Object.assign(this, { id, amount, tag, maxAmount });
  }
  clone() { return new Stack(this.id, this.amount, this.tag, this.maxAmount); }
  isStackableWith(s) { return this.id === s.id && this.tag === s.tag && this.maxAmount > 1; }
}
function box(...slots) {
  return {
    size: slots.length, isValid: true, slots,
    getItem(i) { return slots[i]?.clone(); },
    setItem(i, s) { slots[i] = s?.clone(); },
    count() { return slots.reduce((sum, item) => sum + (item?.amount ?? 0), 0); },
  };
}

test('move a single unit, merge matching items, skip incompatible slots and preserve stack metadata', () => {
  const src = box(new Stack('stick'), new Stack('paper', 3, 'Mail'));
  const dst = box(new Stack('paper', 61), new Stack('paper', 63, 'Mail'));
  assert.equal(moveOne(src, dst), true);
  assert.deepEqual(src.slots, [new Stack('stick'), new Stack('paper', 2, 'Mail')]);
  assert.deepEqual(dst.slots, [new Stack('paper', 61), new Stack('paper', 64, 'Mail')]);
  assert.equal(moveOne(src, dst), false);
  const empty = box(undefined, new Stack('paper', 1, 'Mail'));
  assert.equal(moveOne(src, empty), true);
  assert.equal(moveOne(src, empty), true);
  assert.deepEqual(empty.slots, [new Stack('stick'), new Stack('paper', 2, 'Mail')]);
  const tool = new Stack('pickaxe', 1, 'Mail', 1), tools = box(tool), dest = box(tool, undefined);
  assert.equal(moveOne(tools, dest), true);
  assert.deepEqual(dest.getItem(1), tool);
  assert.equal(tools.count(), 0);
});

test('restore the donor if a receiving slot rejects a write', () => {
  const src = box(new Stack('named', 2, 'A')), dst = box(undefined);
  dst.setItem = () => { throw Error('not writable'); };
  assert.throws(() => moveOne(src, dst), /not writable/);
  assert.deepEqual(src.getItem(0), new Stack('named', 2, 'A'));
  assert.equal(dst.count(), 0);
});

test('only an unlocked hopper facing the crate feeds it, output precedes input', () => {
  const script = read('main.js').replace(/^import .*$/gm, '');
  let tick;
  const registry = { registerCustomComponent(name, handlers) {
    assert.equal(name, 'flume:route');
    tick = handlers.onTick;
  } };
  const system = { beforeEvents: { startup: { subscribe(fn) { fn({ blockComponentRegistry: registry }); } } } };
  Function('system', 'route', script)(system, route);
  const container = box(undefined), out = box(undefined);
  const block = { getComponent: () => ({ container }) };
  const key = (x, y, z) => [x, y, z].join();
  const items = new Map();
  block.offset = ({ x, y, z }) => {
    if (z === -1 && !items.has(key(x, y, z))) throw Error('unloaded');
    return items.get(key(x, y, z));
  };
  function plug(x, y, z, inventory, direction, locked = false) {
    const states = { facing_direction: direction, toggle_bit: locked };
    items.set(key(x, y, z), {
      typeId: 'minecraft:hopper', getComponent: () => ({ container: inventory }),
      permutation: { getState: name => states[name] },
    });
    return states;
  }
  assert.deepEqual(ports, [[0,1,0,0],[-1,0,0,5],[1,0,0,4],[0,0,-1,3],[0,0,1,2]]);
  for (const [x, y, z, facing] of ports) {
    const donor = box(new Stack('apple', 2));
    const states = plug(x, y, z, donor, facing, true);
    const switchOut = plug(0, -1, 0, out, 5);
    tick({ block });
    states.toggle_bit = false;
    states.facing_direction = facing === 0 ? 4 : 0;
    tick({ block });
    assert.equal(donor.count(), 2);
    states.facing_direction = facing;
    tick({ block });
    assert.equal(container.count(), 1);
    assert.equal(donor.count(), 1);
    switchOut.toggle_bit = true;
    tick({ block });
    assert.equal(container.count(), 2);
    switchOut.toggle_bit = false;
    tick({ block });
    tick({ block });
    assert.equal(container.count(), 0);
  }
  assert.equal(out.count(), 10);
});

test('the stable pack has one ticking crate, one ordinary recipe and no lab code', () => {
  const tmp = mkdtempSync(join(tmpdir(), 'flume-test-'));
  try {
    for (const mode of ['demo', 'lab']) execFileSync(process.execPath, [join(root, 'build.mjs'), join(tmp, mode), mode]);
    const pack = readFileSync(join(tmp, 'demo/Flume.mcpack'));
    assert.equal(createHash('sha256').update(pack).digest('hex'), report.sha256);
    const files = unzipSync(pack);
    const json = f => JSON.parse(Buffer.from(files[f]).toString());
    assert.deepEqual(Object.keys(files).sort(), ['blocks/crate.json', 'manifest.json', 'recipes/crate.json', 'scripts/main.js', 'scripts/route.js']);
    for (const [name, data] of Object.entries(files)) {
      assert.deepEqual(Buffer.from(data), readFileSync(join(tmp, 'demo/behavior_packs/Flume', name)));
      assert.doesNotMatch(Buffer.from(data).toString(), /scriptEvent|runCommand|flume:plain|lab\.js|spawnItem/);
      if (name !== 'manifest.json' && name !== 'scripts/main.js') {
        assert.deepEqual(Buffer.from(data), readFileSync(join(tmp, 'lab/behavior_packs/FlumeLab', name)));
      }
    }
    const parts = json('blocks/crate.json')['minecraft:block'].components;
    assert.deepEqual(parts['minecraft:tick'], { interval_range: [8, 8], looping: true });
    assert.deepEqual(parts['minecraft:block_entity'], { container: { slot_count: 9, title: 'Flume Crate' } });
    assert.equal(json('manifest.json').dependencies[0].version, '2.12.0');
    assert.deepEqual(json('recipes/crate.json')['minecraft:recipe_shapeless'].result, { item: 'flume:crate', count: 1 });
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});

test('the 13 measured scenarios conserve item counts, including the mixed and powered cases', () => {
  const rows = report.bench;
  const initial = rows.filter(r => r[1] === 'start');
  const at = (event, label) => rows.find(r => r[1] === event && r[2] === label);
  const counts = row => [row[3]?.[1] ?? 0, row[4], row[5].reduce((sum, p) => sum + p[1], 0)];
  const total = row => counts(row).reduce((a, b) => a + b, 0);
  assert.equal(initial.length, 13);
  for (const row of initial) {
    const end = at('end', row[2]);
    assert.equal(end[0] - row[0], 100);
    assert.equal(total(row), total(end));
  }
  for (const suffix of ['', 'Barrel', 'Plain']) {
    const stays = suffix === 'Plain';
    assert.deepEqual(counts(at('end', 'line' + suffix)), stays ? [0,2,3] : [5,0,0]);
    assert.deepEqual(counts(at('end', 'side' + suffix)), stays ? [0,0,10] : [0,10,0]);
  }
  assert.deepEqual(counts(at('end', 'away')), [0,0,3]);
  assert.deepEqual(counts(at('end', 'full')), [0,576,3]);
  assert.deepEqual(counts(at('end', 'inLock')), [0,0,3]);
  assert.deepEqual(counts(at('unlock', 'inLock')), [0,3,0]);
  assert.deepEqual(counts(at('end', 'outLock')), [0,2,0]);
  assert.deepEqual(counts(at('unlock', 'outLock')), [2,0,0]);
  assert.deepEqual(rows.find(r => r[1] === 'mix').slice(2), [['apple',64,null], [[0,'stick',1,null],[1,'apple',2,null]]]);
  assert.deepEqual(rows.find(r => r[1] === 'tag').slice(2), [['diamond_pickaxe',1,'Mail'], ['Room 4A'], 47]);
  assert.deepEqual(rows.find(r => r[1] === 'named').slice(2,4), [['paper',3,'Mail'], ['Room 4A']]);
});

test('the received count changed in one window before its close and later appeared in the barrel', () => {
  const changes = (rows, window) => rows.filter(r => r[2] === window && r[1].startsWith('Inventory'))
    .map(r => r[5]).filter((count, i, all) => !i || count !== all[i - 1]);
  assert.deepEqual(changes(report.packets, 2), [1, 2, 3, 2, 1, 0]);
  assert.deepEqual(changes(report.demo, 3), [4, 3, 2, 1, 0]);
  assert.deepEqual(changes(report.demo, 4), [4]);
  const close = report.demo.find(r => r[1] === 'ContainerClose');
  assert.equal(close[4], false);
  assert.ok(close[0] > report.demo.filter(r => r[1] === 'InventorySlot').at(-1)[0]);
  assert.deepEqual(report.demo.filter(r => r[1] === 'ContainerOpen').map(r => r.slice(2)),
    [[3,37,[8,-59,7]], [4,0,[9,-60,7]]]);
});
