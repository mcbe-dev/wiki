import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { runInNewContext } from 'node:vm';
import { unzipSync } from 'fflate';

const base = 'trials/addon-runtime/vitrine';
const read = path => readFileSync(path, 'utf8').replaceAll('\r', '');
const data = JSON.parse(read('trials/addon-runtime/results/vitrine.json'));
const src = read(base + '/main.js');
const find = (kind, mode, how = 'sword') => data.interactions.find(
  s => s.before.kind === kind && s.before.mode === mode && s.how === how);

test('Vitrine ships only the playable code and its display block', () => {
  const root = mkdtempSync(join(tmpdir(), 'vitrine-'));
  try {
    for (const mode of ['demo', 'lab']) execFileSync(process.execPath, [base + '/build.mjs', join(root, mode), mode]);
    const bytes = readFileSync(join(root, 'demo/Vitrine.mcpack'));
    assert.equal(createHash('sha256').update(bytes).digest('hex'), data.sha256);
    const files = unzipSync(bytes);
    assert.deepEqual(Object.keys(files).sort(), ['blocks/case.json', 'manifest.json', 'recipes/case.json', 'scripts/main.js']);
    for (const [k, v] of Object.entries(files)) {
      assert.deepEqual(Buffer.from(v), readFileSync(join(root, 'demo/behavior_packs/Vitrine', k)));
    }
    assert.equal(Buffer.from(files['scripts/main.js']).toString().replaceAll('\r', ''), src);
    assert.doesNotMatch(src, /scriptEventReceive|clearAll|runCommand|runInterval/);
    const readJSON = k => JSON.parse(Buffer.from(files[k]).toString());
    const block = readJSON('blocks/case.json')['minecraft:block'];
    for (const key of ['mining', 'explosion']) assert.equal(block.components['minecraft:destructible_by_' + key], false);
    const recipe = readJSON('recipes/case.json')['minecraft:recipe_shapeless'];
    assert.equal(recipe.result.item, block.description.identifier);
    assert.deepEqual(recipe.ingredients.map(i => i.item), ['minecraft:glass', 'minecraft:iron_nugget']);
    const lab = join(root, 'lab/behavior_packs/VitrineLab');
    assert.ok(read(join(lab, 'scripts/main.js')).startsWith(src));
    assert.equal(read(join(lab, 'scripts/lab.js')), read(base + '/lab.js'));
    assert.ok(src.includes(read('src/examples/Vitrine.mdx').trim().split('\n').slice(1, -1).join('\n')));
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test('Aimed attacks, a control animal and API calls stay separate', () => {
  assert.equal(data.interactions.length, 41);
  for (const { before: b, after: a } of data.interactions) {
    assert.equal(b.alive.length, 1);
    assert.equal(a.kind, b.kind);
    assert.equal(a.mode, b.mode);
    assert.equal(b.game, b.mode === 'adventure' ? 'Adventure' : 'Survival');
    if (b.mode === 'case') assert.equal(b.block, 'vitrine:case');
    else assert.equal(b.aim, b.kind);
  }
  for (const kind of ['painting', 'armor_stand', 'boat', 'minecart']) {
    for (const mode of ['open', 'cancel', 'deny']) {
      const a = find(kind, mode).after;
      assert.equal(a.alive.length, 0);
      assert.equal(a.drops.length, 1);
      assert.deepEqual(a.drops[0], [kind === 'boat' ? 'oak_boat' : kind, 1]);
      assert.ok(a.events.some(e => e[1] === 'remove'));
      assert.ok(!a.events.some(e => e[1] === 'before'));
    }
    assert.equal(find(kind, 'adventure').after.alive.length, Number(kind === 'armor_stand'));
    assert.equal(find(kind, 'case').after.alive.length, 1);
    const result = find(kind, 'cancel', 'damage').after;
    assert.ok(result.events.some(e => e[1] === 'applied' && e[2] === true));
    assert.equal(result.alive.length, Number(['armor_stand', 'minecart'].includes(kind)));
  }
  assert.equal(find('cow', 'open').after.alive[0][3], 2);
  const cow = find('cow', 'cancel').after;
  assert.equal(cow.alive[0][3], 10);
  assert.ok(cow.events.some(e => e[1] === 'before' && e[5] === true));
  assert.equal(find('armor_stand', 'cancel', 'rapid').after.alive.length, 0);
  assert.equal(data.interactions.find(r => r.before.kind === 'armor_stand' && r.how === 'hit' && r.n === 4).after.alive.length, 1);
});

test('The second press after mining can reach the painting only through broken glass', () => {
  assert.equal(data.panels.length, 3);
  for (const { before, afterHold, next } of data.panels) {
    assert.equal(before.aim, null);
    assert.equal(afterHold.aim, before.mode === 'glass' ? 'painting' : null);
    assert.equal(next.alive.length, Number(before.mode !== 'glass'));
  }
});

test('The explosion controls show that clearing the block list can leave an entity exposed', () => {
  assert.equal(data.blasts.length, 6);
  for (const s of data.blasts) {
    assert.equal(s.before.alive.length, 1);
    assert.equal(s.after.alive.length, Number(s.before.mode === 'cancelblast'));
  }
  for (const [mode, expected] of [['filterblast', [11, false, 0]], ['cancelblast', [11, true, 11]]]) {
    const row = data.blasts.find(s => s.before.mode === mode);
    assert.deepEqual(row.after.events.find(e => e[1] === 'blast').slice(2), expected);
  }
  for (const [name] of data.demo.steps) {
    const jpg = readFileSync('static/img/rendering/vitrine/' + name + '.jpg');
    assert.equal(jpg.readUInt16BE(), 0xffd8);
    assert.equal(jpg.readUInt16BE(jpg.length - 2), 0xffd9);
  }
});

// Script-only boundary checks. The game runs above establish the observed outcomes.
function fixture() {
  const props = new Map(), state = new Map(), hooks = {}, drops = [];
  const signal = key => ({ subscribe: fn => { hooks[key] = fn; } });
  const dimension = { id: 'minecraft:overworld', isChunkLoaded: () => true, getBlock: () => block,
    spawnItem: item => drops.push(item.typeId) };
  const block = { x: 3, y: 7, z: 8, dimension, typeId: 'vitrine:case', location: { x: 3, y: 7, z: 8 },
    center: () => ({}), getComponent: () => state, setType(id) { this.typeId = id; } };
  const world = { getDynamicProperty: key => props.get(key), setDynamicProperty: (k, v) => props.set(k, v),
    afterEvents: { playerPlaceBlock: signal('placed'), playerBreakBlock: signal('broken') },
    beforeEvents: { explosion: signal('blast') }, gameRules: { doTileDrops: true } };
  const system = { beforeEvents: { startup: signal('startup') } };
  runInNewContext(src.replace(/^import .*$/m, ''), { world, system, GameMode: { Survival: 'Survival' },
    ItemStack: class { constructor(id) { this.typeId = id; } } });
  hooks.startup({ blockComponentRegistry: { registerCustomComponent(_, handlers) { hooks.use = handlers.onPlayerInteract; } } });
  const use = (id, tool) => hooks.use({ block, player: { id, getGameMode: () => 'Survival',
    getComponent: () => ({ container: { getItem: () => ({ typeId: 'minecraft:' + tool }) } }), sendMessage() {} } });
  const blast = (impacted, overrides = {}) => {
    const e = { dimension: { ...dimension, ...overrides }, getImpactedBlocks: () => impacted, cancel: false };
    hooks.blast(e);
    return e.cancel;
  };
  return { props, block, hooks, use, blast, drops };
}

test('Vitrine requires an armed, loaded panel and a matching affected coordinate', () => {
  const { block, use, hooks, blast, drops } = fixture();
  const arm = id => use(id, 'amethyst_shard');
  arm('a');
  assert.equal(blast([block]), false);
  hooks.placed({ block, player: { id: 'a' } });
  arm('b');
  assert.equal(blast([block]), false);
  arm('a');
  assert.equal(blast([]), false);
  for (const axis of ['x', 'y', 'z']) for (const d of [-5, -4, 4, 5]) {
    assert.equal(blast([{ ...block.location, [axis]: block[axis] + d }]), Math.abs(d) === 4);
  }
  assert.equal(blast([{ x: 7, y: 11, z: 4 }]), true);
  assert.equal(blast([block], { id: 'minecraft:nether' }), false);
  assert.equal(blast([block], { isChunkLoaded: () => false }), false);
  use('b', 'iron_nugget');
  assert.equal(blast([block]), true);
  arm('a');
  assert.equal(blast([block]), false);
  arm('a');
  use('a', 'iron_nugget');
  assert.equal(blast([block]), false);
  assert.deepEqual(drops, ['vitrine:case']);
});
