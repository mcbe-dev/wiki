import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';
import { unzipSync } from 'fflate';

const root = fileURLToPath(new URL('../trials/addon-runtime/sift/', import.meta.url));
const source = readFileSync(join(root, 'main.js'), 'utf8');
const data = JSON.parse(readFileSync(join(root, '../results/sift.json'), 'utf8'));
const diamond = 'minecraft:diamond';
const emerald = 'minecraft:emerald';

function fixture() {
  class ItemStack {
    constructor(id) { this.typeId = id; this.localizationKey = id; }
  }
  class Player {
    constructor(id) { this.id = id; }
    isValid = true;
    ids = [diamond, emerald];
    messages = [];
    props = new Map();
    getDynamicProperty(key) { return this.props.get(key); }
    setDynamicProperty(key, value) { this.props.set(key, value); }
    sendMessage(text) { this.messages.push(text); }
    getComponent() {
      return { container: { size: this.ids.length, getItem: i => new ItemStack(this.ids[i]) } };
    }
    dimension = { getEntities: () => [] };
  }
  const hooks = {};
  const answers = [];
  const forms = [];
  class ModalFormData {
    toggles = [];
    title() { return this; }
    submitButton() { return this; }
    toggle(label, options) { this.toggles.push({ label, ...options }); return this; }
    async show() { forms.push(this.toggles); return answers.shift(); }
  }
  const system = {
    beforeEvents: { startup: { subscribe(fn) {
      fn({ customCommandRegistry: { registerCommand(spec, handler) {
        hooks.spec = spec;
        hooks.command = handler;
      } } });
    } } },
    run(fn) { fn(); },
    waitTicks: async () => {},
  };
  const world = {
    beforeEvents: { entityItemPickup: { subscribe(fn) { hooks.before = fn; } } },
    afterEvents: { playerLeave: { subscribe(fn) { hooks.leave = fn; } } },
  };
  runInNewContext(source.replace(/^import .*$/gm, ''), {
    system, world, Player, ModalFormData, ItemStack, FormCancelationReason: { UserBusy: 'busy' },
    CustomCommandStatus: { Success: 1, Failure: 0 }, CommandPermissionLevel: { Any: 0 },
  });
  const drop = id => ({
    typeId: 'minecraft:item',
    getComponent(name) {
      assert.equal(name, 'minecraft:item');
      return { itemStack: new ItemStack(id) };
    },
  });
  function blocked(entity, typeId, cancel = false) {
    const event = { entity, item: drop(typeId), cancel };
    hooks.before(event);
    return event.cancel;
  }
  async function edit(player, ...results) {
    answers.push(...results);
    hooks.command({ sourceEntity: player });
    await new Promise(resolve => setImmediate(resolve));
    return forms.at(-1);
  }
  return { Player, hooks, blocked, edit, drop };
}

test('pickup policy is per player, preserves other cancellations and reloads saved choices', async () => {
  const { Player, hooks, blocked, edit } = fixture();
  const a = new Player('a'), b = new Player('b');
  assert.equal(hooks.spec.cheatsRequired, false);
  await edit(a, { formValues: [true, false] });
  assert.equal(blocked(a, diamond), true);
  assert.equal(blocked(a, emerald), false);
  assert.equal(blocked(a, emerald, true), true);
  assert.equal(blocked(b, diamond), false);
  assert.equal(blocked({}, diamond), false);
  hooks.leave({ playerId: a.id });
  a.ids = [];
  const toggles = await edit(a, { canceled: true });
  assert.equal(toggles.length, 1);
  assert.equal(toggles[0].defaultValue, true);
  assert.equal(blocked(a, diamond), true);
  await edit(a, { formValues: [false] });
  assert.equal(blocked(a, diamond), false);
});

test('nearby IDs are deduplicated, a busy form retries, too many choices leave old state intact', async () => {
  const { Player, edit, blocked, drop } = fixture();
  const player = new Player('a');
  player.ids = [];
  player.dimension.getEntities = () => [drop(diamond), drop(diamond)];
  const offered = await edit(player, { cancelationReason: 'busy' }, { formValues: [true] });
  assert.equal(offered.length, 1);
  assert.equal(offered[0].tooltip, diamond);
  player.ids = Array.from({ length: 17 }, (_, i) => 'lab:id_' + i);
  await edit(player, { formValues: Array(18).fill(true) });
  assert.equal(blocked(player, diamond), true);
  assert.equal(blocked(player, player.ids[0]), false);
});

test('two measured batches conserve all seven items and count only the accepted quantity', () => {
  assert.deepEqual(data.batchB, data.batchA);
  const rows = data.batchA.slice(0, -1);
  assert.equal(rows.length, 11);
  const cases = Object.fromEntries(rows.map(row => [row[0], row]));
  for (const [tag, type, start, end, remaining, entityId, attempts, , calls, after, iterator] of rows) {
    assert.equal(end + remaining, start + 7, tag);
    assert.equal(after.reduce((sum, [, amount]) => sum + amount, 0), end - start, tag);
    assert.equal(entityId, attempts ? 'minecraft:item' : '', tag);
    assert.equal(calls, type === 'diamond' ? attempts : 0, tag);
    assert.equal(iterator, after.length ? 'undefined' : '', tag);
  }
  assert.equal(cases.blocked[6], 64);
  assert.equal(cases.full[6], 0);
  assert.equal(cases.fullBlock[6], 0);
  assert.deepEqual(cases.partial[9], [[1, 2]]);
  assert.deepEqual(cases.twoSlots[9], [[1, 5]]);
  assert.deepEqual(cases.lateSpace[9], [[25, 7]]);
  assert.deepEqual(cases.cancelOnce[9], [[2, 7]]);
  const [, , thrown, first, rejoined, collected] = data.dropRestartAndUnblock;
  assert.equal(thrown[6], 133);
  assert.equal(thrown[11], true);
  assert.deepEqual(first, rejoined);
  assert.deepEqual(collected.slice(2, 5), [2, 3, 0]);
  assert.deepEqual(data.cancelThenSave.at(-1), ['state', [], 7, 0, []]);
});

test('the playable archive has only the verified script and stable manifest', () => {
  const temp = mkdtempSync(join(tmpdir(), 'sift-test-'));
  try {
    const out = join(temp, 'pack');
    execFileSync(process.execPath, [join(root, 'build.mjs'), out, 'demo']);
    const files = unzipSync(readFileSync(join(out, 'Sift.mcpack')));
    assert.deepEqual(Object.keys(files).sort(), ['manifest.json', 'scripts/main.js']);
    assert.equal(Buffer.from(files['scripts/main.js']).toString(), source);
    assert.doesNotMatch(source, /siftlab|clearAll\(|\.remove\(|\.setItem\(|spawnItem\(/);
    const manifest = JSON.parse(Buffer.from(files['manifest.json']).toString());
    assert.deepEqual(manifest.dependencies.map(dep => dep.version), [data.environment.server, data.environment.serverUI]);
    assert.deepEqual(manifest.header.min_engine_version, data.environment.minEngine);
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
});
