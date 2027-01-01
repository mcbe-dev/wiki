import assert from 'node:assert/strict';
import test from 'node:test';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { unzipSync } from 'fflate';

const root = fileURLToPath(new URL('../trials/addon-runtime/pantry/', import.meta.url));
const read = path => readFileSync(join(root, path), 'utf8');
const { crumb, pantry, powered } = JSON.parse(read('../results/pantry.json'));
const { pulseA } = JSON.parse(read('../results/press.json'));

test('deployed book is read-only, activated by the first book interaction, never packages lab fixtures', () => {
  const temp = mkdtempSync(join(tmpdir(), 'pantry-'));
  try {
    const dir = join(temp, 'demo');
    execFileSync(process.execPath, [join(root, 'build.mjs'), dir]);
    const files = unzipSync(readFileSync(join(dir, 'Pantry.mcpack')));
    assert.deepEqual(Object.keys(files).sort(), ['manifest.json', 'scripts/main.js']);
    const manifest = JSON.parse(Buffer.from(files['manifest.json']).toString());
    assert.deepEqual(manifest.dependencies, [{ module_name: '@minecraft/server', version: '2.12.0' }]);
    const source = Buffer.from(files['scripts/main.js']).toString();
    assert.equal(source, read('main.js'));
    const example = read('../../../src/examples/Pantry.mdx').trim().split(/\r?\n/).slice(1, -1).join('\n');
    assert.ok(source.replaceAll('\r\n', '\n').includes(example));
    assert.doesNotMatch(source, /setInput|runCommand|setType|spawnItem|setPermutation/);
    const queue = [], seen = [];
    let use;
    const system = { run: fn => queue.push(fn) };
    const world = { beforeEvents: { playerInteractWithBlock: { subscribe: fn => { use = fn; } } } };
    const player = { isValid: true, onScreenDisplay: { setActionBar: text => seen.push(text) } };
    const code = source.replace(/^import .*$/m, '').replace('export function', 'function');
    Function('world', 'system', code)(world, system);
    let output = { localizationKey: 'item.cookie.name', amount: 4 };
    const block = { typeId: 'minecraft:crafter', getComponent: () => ({
      inputSlotCount: 9, getInputItem: i => i < 4, getOutputItem: () => output,
    }) };
    const e = { player, block, isFirstEvent: true };
    use(e);
    assert.equal(e.cancel, undefined);
    const book = { ...e, itemStack: { typeId: 'minecraft:book' } };
    use({ ...book, block: { typeId: 'minecraft:barrel' } });
    use({ ...book, isFirstEvent: false });
    assert.equal(queue.length, 0);
    use(book);
    assert.equal(book.cancel, true);
    output = undefined;
    queue.shift()();
    assert.equal(seen[0].rawtext[1].translate, 'item.cookie.name');
    assert.match(seen[0].rawtext[2].text, /×4$/);
    use(book);
    queue.shift()();
    assert.match(seen[1].rawtext[1].text, /–$/);
    use({ ...book, block: { ...block, getComponent() { throw Error('invalid'); } } });
    queue.shift()();
    assert.equal(seen[2], '§c?');
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
});

test('shaped, shapeless and mixed recipes can produce only one preview for each pattern', () => {
  const logs = JSON.parse(read('../results/pantry-priority.json'));
  const temp = mkdtempSync(join(tmpdir(), 'pantry-priority-'));
  try {
    const expected = {};
    assert.deepEqual(logs.b1, logs.bRestart);
    for (const mode of ['a', 'b', 'c', 'd']) {
      const dir = join(temp, mode);
      execFileSync(process.execPath, [join(root, 'build.mjs'), dir, mode]);
      const file = (key, i) => {
        const json = JSON.parse(readFileSync(join(dir, 'behavior_packs', 'PantryLab', 'recipes', key + '_' + i + '.json'), 'utf8'));
        return json['minecraft:recipe_shaped'] ?? json['minecraft:recipe_shapeless'];
      };
      const result = logs[mode + '1'];
      assert.equal(result.length, 9);
      assert.deepEqual(result, logs[mode + '2']);
      assert.deepEqual(result.at(-1), [mode, 'done']);
      if (mode === 'd') {
        for (const [name, pattern] of [['cookie', 'XY'], ['apple', 'YX']]) {
          const text = readFileSync(join(dir, 'behavior_packs', 'PantryLab', 'recipes', name + '.json'), 'utf8');
          const recipe = JSON.parse(text)['minecraft:recipe_shaped'];
          if (name === 'cookie') {
            const example = read('../../../src/examples/PantryMirror.mdx').trim().split(/\r?\n/).slice(1, -1).join('\n');
            assert.deepEqual(JSON.parse(example), JSON.parse(text));
          }
          assert.equal(recipe.assume_symmetry, false);
          assert.deepEqual(recipe.pattern, [pattern]);
          assert.equal(recipe.result.item, 'minecraft:' + name);
        }
      }
      for (const [variant, key, sample, live, stored, free, x, y] of result.slice(0, -1)) {
        assert.equal(variant, mode);
        assert.deepEqual([live, stored, free, x, y], [sample, sample, 26, null, null]);
        if (key.startsWith('single')) {
          assert.deepEqual(sample, ['cookie', 2]);
          continue;
        }
        if (mode === 'd') {
          assert.deepEqual(sample, ['apple', 3]);
          assert.deepEqual(file(key, 1).result, { item: 'minecraft:apple', count: 3 });
          assert.throws(() => file(key, 0), /ENOENT/);
          continue;
        }
        const pair = [file(key, 0), file(key, 1)];
        const inputs = recipe => recipe.ingredients ?? Object.values(recipe.key);
        assert.deepEqual(inputs(pair[0]), inputs(pair[1]));
        const definitions = pair.map(({ priority, result, ...other }) => other);
        if (mode === 'a') expected[key] = definitions;
        else assert.deepEqual(definitions, expected[key]);
        const priorities = key.startsWith('tie') ? [0, 0] : mode === 'a' ? [1, 9] : [9, 1];
        assert.deepEqual(pair.map(r => r.priority), priorities);
        const outputs = pair.map(r => [r.result.item.slice(10), r.result.count]);
        const normal = [['cookie', 2], ['apple', 3]];
        assert.deepEqual(outputs, mode === 'c' ? normal.reverse() : normal);
        // Match the specific measurements. This is not a portable load-order rule.
        assert.deepEqual(sample, outputs[0]);
      }
    }
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
});

test('a private grid is cleared synchronously even on failed computation or input write', async () => {
  const { sample } = await import('data:text/javascript;base64,' + Buffer.from(read('sample.js')).toString('base64'));
  const slots = Array(9).fill(undefined);
  const inputs = slots.slice();
  inputs[1] = { typeId: 'minecraft:paper' };
  inputs[6] = { typeId: 'minecraft:bowl' };
  const grid = {
    inputSlotCount: 9,
    getInputItem: i => slots[i],
    getInputSlotEnabled: () => true,
    setInputItem(i, stack) { slots[i] = stack; },
    getOutputItem() { throw Error('read'); },
  };
  const block = { typeId: 'minecraft:crafter', permutation: { getState: () => false },
    getRedstonePower: () => 0, getComponent: () => grid };
  assert.throws(() => sample(block, inputs), /read/);
  assert.deepEqual(slots, Array(9).fill(undefined));
  grid.setInputItem = (i, stack) => {
    if (stack && i === 6) throw Error('write');
    slots[i] = stack;
  };
  assert.throws(() => sample(block, inputs), /write/);
  assert.deepEqual(slots, Array(9).fill(undefined));
  slots[7] = { typeId: 'minecraft:diamond' };
  assert.throws(() => sample(block, inputs), /occupied/);
  assert.equal(slots[7].typeId, 'minecraft:diamond');
  assert.throws(() => sample(block, []), /grid/);
  block.getRedstonePower = () => undefined;
  assert.throws(() => sample(block, inputs), /active/);
});

test('five stable previews without power and only the first stack from multi-result pulses', () => {
  const probes = crumb.filter(r => r[0] === 'api');
  assert.deepEqual(probes.filter(r => r[2]).map(r => r[1]), ['crafter']);
  assert.deepEqual(probes[0].slice(3), [9, null, false, null]);
  for (const [key, expected] of Object.entries({
    press: ['cookie', 4], twin: ['cookie', 6], planks: ['oak_planks', 4], none: null, vanilla: ['honey_block', 1],
  })) {
    const readings = crumb.filter(r => r[0] === 'preview' && r[1] === key);
    assert.deepEqual(readings.map(r => r[2]), [0, 1, 2, 4, 8]);
    for (const row of readings) {
      assert.deepEqual(row.slice(3), [9, expected, readings[0][5], [27, 0, []], []]);
    }
    if (['press', 'twin'].includes(key)) {
      const items = pulseA.find(r => r[0] === 'end' && r[1] === key + '-room')[5][2];
      assert.ok(items.length > 1);
      assert.deepEqual(items[0].slice(1), expected);
    }
  }
});

test('11 permutations in the same tick, empty between all calls and still empty after 20 ticks', () => {
  const cases = {
    empty: null, planks: ['oak_planks', 4], sticks: ['stick', 4], press: ['cookie', 4], offset: ['cookie', 4],
    folded: null, twin: ['cookie', 6], unknown: null, stamp: ['pantry:ticket', 2], redeem: ['cookie', 3], honey: ['honey_block', 1],
  };
  const empty = [[], [], null, 0];
  const run = Object.entries(cases).map(([k, result]) => ['sample', k, 0, result, ...empty]);
  run.push(['later', 20, ...empty]);
  assert.deepEqual(pantry.slice(1, 25), [...run, ...run]);
  assert.deepEqual(powered, run.map(r => r[0] === 'sample' ? ['sample', r[1], 0, 'error Error: active', ...empty] : r));
  const [blocked, existing, book, disabled, stamp, stampAgain, redeem, redeemAgain] = pantry.slice(25);
  assert.deepEqual(blocked, ['disabled', 'error Error: disabled', [], [8], null, 0]);
  assert.equal(existing[1], 'error Error: occupied');
  assert.deepEqual(existing.slice(2), book.slice(1));
  assert.deepEqual(disabled, ['view', book[1], [8], ['cookie', 4], 0]);
  assert.deepEqual(stamp, stampAgain);
  assert.deepEqual(stamp[3], cases.stamp);
  assert.deepEqual(redeem, redeemAgain);
  assert.deepEqual(redeem[3], cases.redeem);
});
