import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { unzipSync } from 'fflate';
const dir = fileURLToPath(new URL('../trials/addon-runtime/splitstone/', import.meta.url));
const read = file => readFileSync(join(dir, file), 'utf8').replaceAll('\r\n', '\n');
const log = JSON.parse(read('../results/splitstone.json'));
const shard = { 'minecraft:amethyst_shard': 1 };
const jewel = { 'splitstone:jewel': 1 };

test('release ships only the played scripts, two shapeless recipes and the tagged tile', () => {
  const temp = mkdtempSync(join(tmpdir(), 'splitstone-'));
  try {
    const seen = new Set();
    for (const mode of ['demo', 'lab', 'survey']) {
      const dest = join(temp, mode);
      const name = { demo: 'Splitstone', lab: 'SplitstoneLab', survey: 'SplitstoneSurvey' }[mode];
      const run = () => execFileSync(process.execPath, [join(dir, 'build.mjs'), dest, mode], { stdio: 'pipe' });
      run();
      assert.throws(run);
      const bp = file => readFileSync(join(dest, 'behavior_packs', name + 'BP', file));
      const doc = name => JSON.parse(bp(name + '.json'));
      const manifest = doc('manifest');
      assert.equal(manifest.dependencies[1].version, '2.12.0');
      for (const pack of ['behavior', 'resource']) {
        const [{ pack_id }] = JSON.parse(readFileSync(join(dest, 'world_' + pack + '_packs.json')));
        assert.ok(!seen.has(pack_id));
        seen.add(pack_id);
        assert.equal(pack_id, pack === 'behavior' ? manifest.header.uuid : manifest.dependencies[0].uuid);
      }
      if (mode === 'survey') {
        assert.deepEqual(doc('loot_tables/blocks/splitstone/empty').pools, []);
        const pools = doc('loot_tables/blocks/splitstone/test').pools;
        assert.deepEqual(pools.map(p => p.conditions[0].enchantments?.[0]?.enchantment),
          [undefined, 'silk_touch', 'fortune']);
        assert.deepEqual(pools.map(p => p.entries[0].name),
          ['minecraft:amethyst_shard', 'minecraft:emerald', 'minecraft:gold_nugget']);
        assert.match(bp('scripts/lab.js').toString(), /SS_SURVEY/);
        continue;
      }
      if (mode === 'lab') {
        assert.equal(bp('scripts/main.js').toString().split("import './lab.js';")[0].trim(), read('main.js').trim());
        assert.match(bp('scripts/lab.js').toString(), /SS_LAB/);
        continue;
      }
      const components = doc('blocks/inlay')['minecraft:block'].components;
      assert.deepEqual(components['minecraft:tags'], ['minecraft:is_pickaxe_item_destructible']);
      const [pool] = JSON.parse(bp(components['minecraft:loot'])).pools;
      assert.equal(pool.entries[0].name, 'minecraft:amethyst_shard');
      assert.equal(pool.conditions[0].count, 1);
      assert.deepEqual(pool.conditions[0]['minecraft:match_tool_filter_all'], ['minecraft:is_pickaxe']);
      for (const id of ['restore', 'gild']) {
        const recipe = doc('recipes/' + id)['minecraft:recipe_shapeless'];
        assert.deepEqual(recipe.result, { item: 'splitstone:inlay', count: 1 });
        assert.deepEqual(recipe.ingredients.map(i => i.item), id === 'restore'
          ? ['minecraft:stone', 'splitstone:jewel']
          : ['minecraft:stone', 'minecraft:amethyst_shard', 'minecraft:gold_nugget']);
      }
      const archive = readFileSync(join(dest, 'Splitstone.mcaddon'));
      assert.equal(createHash('sha256').update(archive).digest('hex'), log.releaseSHA256);
      const entries = unzipSync(archive);
      assert.deepEqual(Object.keys(entries).sort(), ['SplitstoneBP.mcpack', 'SplitstoneRP.mcpack']);
      const files = unzipSync(entries['SplitstoneBP.mcpack']);
      assert.equal(Buffer.from(files['scripts/main.js']).toString(), read('main.js'));
      assert.deepEqual(Object.keys(files).filter(k => k.startsWith('scripts/')), ['scripts/main.js']);
      assert.doesNotMatch(read('main.js'), /runCommand|scriptEventReceive|runInterval|getEntities|\.remove\(/);
      assert.ok(read('../../../src/examples/Splitstone.mdx').includes(read('main.js').trim()));
      const rp = unzipSync(entries['SplitstoneRP.mcpack']);
      assert.ok(rp['textures/blocks/splitstone_inlay.png'] && rp['textures/items/splitstone_jewel.png']);
    }
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
});

function simulate(options = {}) {
  let listener;
  const actions = [], scheduled = [];
  const d = { damage: options.damage ?? 0, maxDurability: 1561, getDamageChance: n => 100 / (n + 1) };
  const enchantments = { hasEnchantment: () => !options.plain, getEnchantment: () => ({ level: options.unbreaking ?? 0 }) };
  const tool = { typeId: 'minecraft:diamond_pickaxe', hasTag: () => !options.axe,
    getComponent: name => name === 'minecraft:durability' ? d : enchantments };
  const dimension = { id: 'overworld', getBlock: () => block, playSound() {},
    spawnItem: item => actions.push(item.typeId) };
  const block = { typeId: 'splitstone:inlay', location: { x: 1, y: -60, z: 2 }, dimension,
    setType(name) { this.typeId = name; actions.push(name); }, center: () => block.location };
  const container = { getItem: () => tool, setItem: (_, value) => actions.push(value ? d.damage : 'broken') };
  const player = { isValid: true, dimension, selectedSlotIndex: 0, getGameMode: () => options.mode ?? 'survival',
    getComponent: () => ({ container }), playSound() {} };
  const world = { gameRules: { doTileDrops: !options.off },
    beforeEvents: { playerBreakBlock: { subscribe: f => { listener = f; } } } };
  const system = { run: fn => scheduled.push(fn) };
  class ItemStack { constructor(id) { this.typeId = id; } }
  const run = new Function('GameMode', 'ItemStack', 'system', 'world', 'Math', read('main.js').replace(/^import .*?;\n/, ''));
  run({ Survival: 'survival' }, ItemStack, system, world, { random: () => options.roll ?? 0 });
  const event = () => {
    const input = { player, block, itemStack: tool, cancel: !!options.cancel };
    listener(input);
    return input.cancel;
  };
  return { event, player, block, scheduled, actions, flush: () => scheduled.splice(0).forEach(fn => fn()) };
}

test('duplicate cancellation queues one write, checks the slot and target, and releases the lock', () => {
  const s = simulate();
  assert.ok(s.event() && s.event());
  assert.equal(s.scheduled.length, 1);
  s.player.selectedSlotIndex = 2;
  s.flush();
  assert.deepEqual(s.actions, []);
  s.event();
  s.block.typeId = 'minecraft:diamond_block';
  s.flush();
  assert.deepEqual(s.actions, []);
  s.block.typeId = 'splitstone:inlay';
  s.event();
  s.flush();
  assert.deepEqual(s.actions, ['minecraft:air', 1, 'splitstone:jewel']);
});

test('simulated checks for opt-outs, tool breakage, the game rule and Unbreaking', () => {
  for (const [options, cancelled] of [[{ plain: true }, false], [{ mode: 'creative' }, false],
    [{ axe: true }, true], [{ cancel: true }, true]]) {
    const s = simulate(options);
    assert.equal(s.event(), cancelled);
    assert.equal(s.scheduled.length, 0);
  }
  for (const [options, result] of [[{ damage: 1561 }, ['broken', 'splitstone:jewel']], [{ off: true }, [1]],
    [{ unbreaking: 3, roll: 0.24 }, [1, 'splitstone:jewel']], [{ unbreaking: 3, roll: 0.25 }, [0, 'splitstone:jewel']]]) {
    const s = simulate(options);
    assert.equal(s.event(), true);
    s.flush();
    assert.deepEqual(s.actions, ['minecraft:air', ...result]);
  }
});

test('every measured item stack on the floor agrees with the actual inventory change', () => {
  assert.equal(Object.keys(log.survey).length, 19);
  assert.equal(Object.keys(log.lab).length, 8);
  for (const trial of [...Object.values(log.survey), ...Object.values(log.lab)]) {
    const { set, floor, bag } = trial;
    assert.equal(set[3], 'Survival');
    assert.deepEqual(set.slice(-2), [100, 25]);
    assert.ok(set[0] < floor[0]);
    assert.deepEqual(floor[5], {});
    if (floor[2] === 'minecraft:air') {
      assert.ok(bag[0] > floor[0]);
      assert.equal(bag[3], floor[3]);
      assert.deepEqual(bag[4], {});
      assert.deepEqual(bag[5], floor[4]);
      assert.deepEqual(bag[6], floor[6]);
    } else {
      assert.ok(!bag);
      assert.equal(floor[2], set[2]);
      assert.deepEqual(floor[4], {});
      assert.equal(floor[3], 0);
    }
  }
});

test('untagged, tagged and conditional tables all yield the original block with Silk Touch', () => {
  const { survey } = log;
  for (const key of ['basic', 'plain', 'empty', 'test', 'fixed']) {
    const silk = survey[key + '-silk'];
    assert.deepEqual(silk.set[4], ['minecraft:diamond_pickaxe', 0, [['silk_touch', 1]]]);
    assert.deepEqual(silk.floor[4], { ['splitstone:' + key]: 1 });
    assert.equal(silk.floor[3], 1);
  }
  assert.deepEqual(survey['basic-normal'].floor[4], { 'splitstone:basic': 1 });
  for (const key of ['plain-normal', 'empty-normal', 'test-axe']) assert.deepEqual(survey[key].floor[4], {});
  assert.deepEqual(survey['test-normal'].floor[4], shard);
  assert.deepEqual(survey['fixed-normal'].floor[4], { 'minecraft:quartz': 1 });
  assert.deepEqual(survey['test-fortune'].floor[4], { ...shard, 'minecraft:gold_nugget': 1 });
  assert.deepEqual(survey['test-silkaxe'].floor[4], { 'splitstone:test': 1 });
});

test('after, component, cancel and replacement controls separate duplicate loot from missing wear', () => {
  const { survey } = log;
  assert.deepEqual(survey['air-silk'].floor[6][1], ['component', 'minecraft:air']);
  assert.deepEqual(survey['air-silk'].floor[4], { 'splitstone:air': 1 });
  assert.deepEqual(survey['late-silk'].floor[4], { ...jewel, 'splitstone:late': 1 });
  assert.deepEqual(survey['stop-silk'].floor[6], [['before', 0], ['before', 0]]);
  assert.deepEqual(survey['swap-silk'].floor.slice(3, 5), [0, jewel]);
});

test('the measured solution preserves the named floor item and handles the last use and tile drops', () => {
  const { lab, survey, tileDrops } = log;
  for (const key of ['normal', 'fortune']) assert.deepEqual(lab['inlay-' + key].floor.slice(3, 5), [1, shard]);
  assert.deepEqual(lab['inlay-axe'].floor.slice(3, 5), [1, {}]);
  assert.deepEqual(lab['inlay-silkaxe'].floor.slice(2, 5), ['splitstone:inlay', 0, {}]);
  assert.deepEqual(lab['inlay-silk'].floor.slice(3, 5), [1, jewel]);
  assert.deepEqual(lab['inlay-silkpair'].floor[4], { ...jewel, 'splitstone:inlay*': 1 });
  for (const row of [survey['test-worn'], survey['test-last'], lab['inlay-last']]) {
    assert.equal(row.set[4][1], 1561);
    assert.equal(row.floor[3], null);
  }
  assert.deepEqual(lab['inlay-last'].floor[4], jewel);
  const off = lab['inlay-silk-off'];
  assert.deepEqual(tileDrops.map(row => row[2]), [false, true]);
  assert.ok(tileDrops[0][0] < off.set[0] && off.bag[0] < tileDrops[1][0]);
  assert.deepEqual(off.floor.slice(3, 5), [1, {}]);
});

test('the played release generated exactly one stack per isolated tile and kept the confounded run', () => {
  const { registry, silk17, normal17, firstHold23, screens } = log.release;
  const stacks = rows => rows.map(([id, n]) => [registry[id], n]);
  assert.deepEqual(stacks(silk17), Object.entries(jewel));
  assert.deepEqual(stacks(normal17), Object.entries(shard));
  assert.deepEqual(stacks(firstHold23).map(row => row[0]), ['splitstone:jewel', 'minecraft:dirt', 'minecraft:grass_block']);
  for (const image of screens) {
    const png = readFileSync(join(dir, '../../../static/img/design/addon-runtime/splitstone/', image + '.png'));
    assert.equal(png.readUInt32BE(0), 0x89504e47);
    assert.ok(png.readUInt32BE(16) >= 960);
  }
});
