import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { unzipSync } from 'fflate';
import { unlockList } from '../trials/addon-runtime/keyring/expand.mjs';

const root = fileURLToPath(new URL('../trials/addon-runtime/keyring/', import.meta.url));
const read = path => readFileSync(join(root, path), 'utf8');
const example = name => JSON.parse(read('../../../src/examples/' + name + '.mdx').trim().split(/\r?\n/).slice(1, -1).join('\n'));
const log = JSON.parse(read('../results/keyring.json'));

test('only top-level matching item and block tags contribute, deduplicated and stable', () => {
  const tag = 'test:blue';
  const item = (identifier, tags) => ({ 'minecraft:item': {
    description: { identifier }, components: { 'minecraft:tags': { tags } },
  } });
  const block = (identifier, components) => ({ 'minecraft:block': {
    description: { identifier }, components, permutations: [{ components: { 'minecraft:tags': [tag] } }],
  } });
  const list = [item('a:z', [tag]), item('a:z', [tag]), item('a:p', ['test:red']),
    block('a:d', { 'minecraft:tags': [tag] }), block('a:c', { ['tag:' + tag]: {} }), block('a:b', {})];
  assert.deepEqual(unlockList(list, tag), ['a:c', 'a:d', 'a:z'].map(item => ({ item })));
  assert.deepEqual(unlockList([...list].reverse(), tag), unlockList(list, tag));
  assert.throws(() => unlockList(list, 'blue'), /namespaced/);
  assert.throws(() => unlockList(list, 'test:missing'), /Empty/);
  assert.throws(() => unlockList([item('missing', [tag])], tag), /identifier/);
});

test('the two installable packs only differ in grant support and identity, with no lab setup', () => {
  const temp = mkdtempSync(join(tmpdir(), 'keyring-pack-'));
  try {
    const recipes = [];
    for (const [mode, pack] of [['demo', 'Keyring'], ['grants', 'KeyringLimited'], ['lab', 'KeyringLab']]) {
      const out = join(temp, mode);
      execFileSync(process.execPath, [join(root, 'build.mjs'), out, mode]);
      const dir = join(out, 'behavior_packs', pack);
      const doc = file => JSON.parse(readFileSync(join(dir, file), 'utf8'));
      const man = doc('manifest.json');
      assert.deepEqual(man.header.min_engine_version, [1, 26, 70]);
      assert.deepEqual(doc('../../world_behavior_packs.json'), [{ pack_id: man.header.uuid, version: man.header.version }]);
      const list = readdirSync(join(dir, 'recipes')).map(f => doc('recipes/' + f));
      const recipe = id => list.find(r => r['minecraft:recipe_shapeless'].description.identifier === 'keyring:' + id);
      const unlock = id => recipe(id)['minecraft:recipe_shapeless'].unlock;
      const group = JSON.parse(execFileSync(process.execPath, [join(root, 'expand.mjs'), dir, 'keyring:trail'], { encoding: 'utf8' }));
      assert.deepEqual(group, example('KeyringIds'));
      assert.deepEqual(unlock('label'), group.unlock);
      if (mode === 'lab') {
        assert.equal(recipe('old').format_version, '1.20.10');
        assert.equal(recipe('tag').format_version, '1.26.70');
        assert.deepEqual(unlock('tag'), unlock('old'));
        assert.deepEqual(unlock('tag'), [{ tag: 'keyring:trail' }]);
        assert.ok(!readdirSync(out).some(n => n.endsWith('.mcpack')));
        continue;
      }
      assert.equal(list.length, 5);
      recipes.push(list);
      assert.deepEqual(recipe('journal'), example('Keyring'));
      const artifact = readFileSync(join(out, pack + '.mcpack'));
      assert.equal(createHash('sha256').update(artifact).digest('hex'), log.sha256[pack]);
      const files = unzipSync(artifact);
      const scripts = Object.keys(files).filter(k => k.startsWith('scripts/'));
      const shared = ['blocks/post.json', 'items/amber.json', 'items/blue.json', 'manifest.json',
        ...['post', 'label', 'journal', 'amber', 'blue'].map(id => 'recipes/' + id + '.json')];
      assert.deepEqual(Object.keys(files).sort(), [...shared, ...scripts].sort());
      for (const [path, data] of Object.entries(files)) assert.deepEqual(Buffer.from(data), readFileSync(join(dir, path)));
      if (mode === 'demo') {
        assert.deepEqual(scripts, []);
        assert.equal(man.dependencies, undefined);
      } else {
        assert.deepEqual(scripts, ['scripts/grant.js']);
        assert.deepEqual(man.dependencies, [{ module_name: '@minecraft/server', version: '2.12.0' }]);
        const js = Buffer.from(files[scripts[0]]).toString('utf8');
        assert.doesNotMatch(js, /clearAll|recipe take|scriptevent|setItem|setGameMode|@a/);
      }
    }
    assert.deepEqual(recipes[0], recipes[1]);
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
});

test('restricted crafting only grants known results to the event owner', () => {
  const events = {}, queue = [], commands = [];
  const world = {
    gameRules: { recipesUnlock: true, doLimitedCrafting: false },
    afterEvents: Object.fromEntries(['playerSpawn', 'playerInventoryItemChange'].map(name =>
      [name, { subscribe: fn => { events[name] = fn; } }])),
  };
  const stack = typeId => ({ typeId, hasTag: tag => tag === 'keyring:trail' && typeId === 'keyring:blue' });
  const block = { hasTag: tag => tag === 'keyring:trail' };
  const source = read('grant.js').replace(/^import .*$/m, '').replace('export function', 'function');
  const inventory = [stack('minecraft:brick'), stack('keyring:post'), undefined,
    stack('minecraft:brick'), stack('minecraft:lapis_lazuli')];
  const player = {
    isValid: true, runCommand: cmd => commands.push(cmd),
    getComponent: () => ({ container: { size: inventory.length, getItem: i => inventory[i] } }),
  };
  const system = { run: fn => queue.push(fn) };
  Function('BlockPermutation', 'BlockTypes', 'system', 'world', source)(
    { resolve: () => block }, { get: id => id === 'keyring:post' }, system, world);
  const item = id => events.playerInventoryItemChange({ player, itemStack: id && stack(id) });
  const readCommands = () => commands.splice(0).sort();
  const give = (...names) => names.map(name => 'recipe give @s keyring:' + name).sort();
  item('keyring:blue');
  world.gameRules.doLimitedCrafting = true;
  world.gameRules.recipesUnlock = false;
  item('keyring:blue');
  world.gameRules.recipesUnlock = true;
  item('minecraft:apple');
  item();
  assert.deepEqual(readCommands(), []);
  item('keyring:blue');
  assert.deepEqual(readCommands(), give('journal', 'label'));
  item('keyring:post');
  assert.deepEqual(readCommands(), give('label'));
  item('minecraft:gold_nugget');
  assert.deepEqual(readCommands(), give('amber'));
  const spawn = initialSpawn => events.playerSpawn({ player, initialSpawn });
  spawn(false);
  assert.equal(queue.length, 0);
  spawn(true);
  queue.shift()();
  assert.deepEqual(readCommands(), give('blue', 'post', 'label'));
  spawn(true);
  player.isValid = false;
  queue.shift()();
  assert.deepEqual(readCommands(), []);
});

test('tag acquisition accounts for every conditional success and the matching unlock update', () => {
  const always = ['always', 'boards', 'material'];
  const amber = ['label', 'tag', 'old', 'specific'];
  const take = rows => rows.filter(([kind]) => kind === 'take').map(([, results]) =>
    results.filter(([, count]) => count === 1).map(([id]) => id).sort());
  const cases = [
    ['fresh', 'amber', [true, false], null, amber],
    ['base', 'post', [false, false], [true, false], ['label', 'block']],
    ['oak', 'oak', [false, true], [false, false], ['oak', 'planks']],
    ['blue', 'blue', [true, false], null, ['label', 'tag', 'old']],
  ];
  for (const [key, item, itemTags, blockTags, expected] of cases) {
    const { rows, packets } = log[key];
    assert.deepEqual(rows.find(r => r[0] === 'put'), ['put', item, itemTags, blockTags, false]);
    assert.deepEqual(take(rows)[key === 'base' ? 1 : 0], [...always, ...expected].sort());
    assert.deepEqual(packets.find(p => p[1] === 2)[2].toSorted(), expected.toSorted());
  }
  assert.deepEqual(take(log.base.rows)[0], always);
  assert.deepEqual(take(log.fresh.rows)[1], always);
  for (const [name, enabled, limited] of [
    ['vanilla', true, false], ['limit', true, true], ['both', false, true], ['off', false, false],
  ]) {
    const { rows, packets } = log[name];
    assert.deepEqual(rows[1], ['list', 'Survival', enabled, limited, []]);
    assert.deepEqual(rows[2], ['put', 'amber', [true, false], null, false]);
    assert.deepEqual(take(rows)[0], [...always, ...(limited ? [] : amber)].sort());
    assert.deepEqual(rows.slice(-2), [['give', [['tag', 1]]], ['take', [['tag', 1]]]]);
    const updates = packets.filter(p => p[1] === 2).map(p => p[2].toSorted());
    assert.deepEqual(updates, limited ? [['tag']] : [amber.toSorted(), ['tag']]);
  }
});

test('inventory, permissions and unlock receipts are separate measurements', () => {
  const output = [[0, 'minecraft:cookie', 1]];
  assert.deepEqual(log.unknown.rows.at(-1), ['take', [['tag', 0]]]);
  assert.deepEqual(log.manualMade.rows[0], ['list', 'Survival', true, false, output]);
  assert.deepEqual(log.manualMade.rows[1], ['take', [['tag', 1]]]);
  assert.deepEqual(log.manualMade.rows.at(-1), ['take', [['tag', 0]]]);
  assert.deepEqual(log.grantOpen.rows[0], ['give', [['tag', 1]]]);
  assert.deepEqual(log.limitedMade.rows[0], ['list', 'Survival', true, true, output]);
  const grants = key => log[key].packets.filter(p => p[1] === 2).flatMap(p => p[2]).sort();
  assert.deepEqual(grants('firstGrant'), ['blue']);
  assert.deepEqual(grants('craftedGrant'), ['journal', 'label']);
  assert.deepEqual(log.beforeRejoin.packets[0].slice(1), [3, ['journal']]);
  assert.deepEqual(log.rejoinedGrant.packets[0][2].toSorted(), ['blue', 'label']);
  assert.deepEqual(grants('rejoinedGrant'), ['journal']);
  assert.deepEqual(grants('firstDemo'), ['post']);
  assert.deepEqual(grants('craftedDemo'), ['label']);
  assert.deepEqual(grants('nextDemo'), ['amber']);
  assert.deepEqual(grants('amberDemo'), ['journal']);
});
