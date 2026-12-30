import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';
import { unzipSync } from 'fflate';
import { build } from '../trials/addon-runtime/heart-desk.mjs';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const script = file => read('trials/addon-runtime/heart-desk/' + file);
const result = JSON.parse(read('trials/addon-runtime/results/heart-desk.json'));
const { balance, tokenId, withdrawal, key } = runInNewContext(
  script('withdraw.js').replace(/^export /gm, '') + '\n({balance, tokenId, withdrawal, key})',
);
const rows = label => result.rows.filter(r => r.label === label);
const after = label => rows(label).at(-1);
const amounts = r => [r.credits, r.stored, r.tokens, r.paper, r.output];

test('HeartDesk.mcpack and the starter world share files and exclude lab commands', t => {
  const temp = mkdtempSync(join(tmpdir(), 'check-heart-desk-'));
  t.after(() => rmSync(temp, { recursive: true, force: true }));
  const dir = join(temp, 'trial');
  build(dir);
  assert.throws(() => build(dir), { code: 'EEXIST' });
  const files = unzipSync(readFileSync(join(dir, 'HeartDesk.mcpack')));
  assert.deepEqual(Object.keys(files).sort(), [
    'items/book.json', 'items/token.json', 'manifest.json', 'recipes/name_tag.json',
    'scripts/desk.js', 'scripts/main.js', 'scripts/withdraw.js',
  ]);
  for (const name of ['desk', 'desklab']) {
    const bp = file => readFileSync(join(dir, name, 'behavior_packs/heartdesk', file));
    for (const [path, bytes] of Object.entries(files)) {
      if (name === 'desklab' && ['scripts/main.js', 'manifest.json'].includes(path)) continue;
      assert.deepEqual(bp(path), Buffer.from(bytes));
    }
    const manifest = JSON.parse(bp('manifest.json'));
    assert.deepEqual(manifest.dependencies, [
      { module_name: '@minecraft/server', version: result.server },
      { module_name: '@minecraft/server-ui', version: result.serverUI },
    ]);
    assert.deepEqual(result.packIds[name], [manifest.header.uuid]);
    assert.deepEqual(JSON.parse(readFileSync(join(dir, name, 'world_behavior_packs.json'))),
      [{ pack_id: manifest.header.uuid, version: manifest.header.version }]);
    assert.deepEqual(JSON.parse(readFileSync(join(dir, name, 'world_resource_packs.json'))), []);
    assert.equal(bp('scripts/main.js').toString().trim(), name === 'desklab' ? script('lab.js').trim()
      : 'import { install } from "./desk.js";\ninstall();');
  }
  const json = file => JSON.parse(Buffer.from(files[file]));
  assert.equal(json('items/book.json')['minecraft:item'].description.menu_category.category, 'items');
  const token = json('items/token.json')['minecraft:item'];
  assert.equal(token.description.identifier, tokenId);
  assert.equal(token.components['minecraft:max_stack_size'], 1);
  const recipe = json('recipes/name_tag.json')['minecraft:recipe_shapeless'];
  assert.deepEqual(recipe.ingredients, [{ item: tokenId }, { item: 'minecraft:paper' }]);
  assert.deepEqual(recipe.result, { item: 'minecraft:name_tag', count: 1 });
  assert.equal(read('src/examples/HeartDesk.mdx').trim().split('\n').slice(1, -1).join('\n').trim(), script('withdraw.js').trim());
});

const token = { typeId: tokenId, amount: 1 };
function player(id = 'a') {
  const slots = [{ typeId: 'aw:heart_book' }, undefined, undefined];
  const bag = { size: slots.length, getItem: i => slots[i], setItem(i, item) { slots[i] = item; } };
  return {
    id, slots, isValid: true, stored: undefined,
    getDynamicProperty(name) { assert.equal(name, key); return this.stored; },
    setDynamicProperty(name, value) { assert.equal(name, key); this.stored = value; },
    getComponent(name) { assert.equal(name, 'minecraft:inventory'); return { container: bag }; },
    sendMessage() {},
  };
}

test('A ticket rechecks the player, balance and slots and never pays twice', () => {
  const p = player();
  const ticket = () => withdrawal(p, balance(p), token, (bag, slot, item) => bag.setItem(slot, item));
  const first = ticket(), outdated = ticket();
  assert.equal(first(), 'paid');
  assert.equal(first(), 'duplicate');
  assert.equal(outdated(), 'stale');
  assert.equal(p.stored, 1);
  assert.equal(p.slots[1], token);
  const full = ticket();
  p.slots[2] = { typeId: 'minecraft:stone' };
  assert.equal(full(), 'full');
  assert.equal(p.stored, 1);
  p.slots[2] = undefined;
  assert.equal(ticket()(), 'paid');
  assert.equal(p.stored, 0);
  assert.equal(ticket()(), 'empty');
  p.isValid = false;
  assert.equal(ticket()(), 'left');
  for (const bad of [NaN, 0.5, -1, '3', 2 ** 53]) {
    p.stored = bad;
    assert.throws(() => balance(p), /Unexpected balance/);
  }
});

test('Readback distinguishes rejection, a throw after delivery and unexpected content', () => {
  for (const previous of [undefined, 4]) {
    const p = player();
    p.stored = previous;
    const before = balance(p);
    const reject = () => { throw Error('rejected'); };
    assert.equal(withdrawal(p, before, token, reject)(), 'refunded');
    assert.equal(p.stored, previous);
    assert.equal(withdrawal(p, before, token, () => {})(), 'refunded');
    assert.equal(p.stored, previous);
    const write = (bag, slot, item) => { bag.setItem(slot, item); reject(); };
    assert.equal(withdrawal(p, before, token, write)(), 'paid');
    assert.equal(p.stored, before - 1);
    const other = (bag, slot) => bag.setItem(slot, { typeId: 'minecraft:paper', amount: 1 });
    assert.equal(withdrawal(p, before - 1, token, other)(), 'check');
    assert.equal(p.stored, before - 2);
  }
});

test('A simulated late confirmation after leaving cannot invalidate a new open session', async () => {
  const events = {}, waiting = [];
  const world = { afterEvents: Object.fromEntries(['playerSpawn', 'playerLeave', 'itemUse']
    .map(name => [name, { subscribe(fn) { events[name] = fn; } }])) };
  class ActionFormData {
    title() { return this; }
    body() { return this; }
    button() { return this; }
    show(p) { return new Promise(resolve => waiting.push({ id: p.id, resolve })); }
  }
  class ItemStack { constructor(typeId, amount) { Object.assign(this, { typeId, amount }); } }
  const open = runInNewContext(script('desk.js').replace(/^import .*$/gm, '').replace('export function', 'function')
    + '\ninstall()', { world, ActionFormData, ItemStack, balance, tokenId, withdrawal });
  const a = player(), b = player('b');
  const oldSession = open(a);
  await open(a);
  const otherSession = open(b);
  assert.deepEqual(waiting.map(f => f.id), ['a', 'b']);
  waiting[0].resolve({ selection: 0 });
  waiting[1].resolve({ canceled: true, selection: 1 });
  await otherSession;
  events.playerLeave({ playerId: a.id });
  const newSession = open(a);
  waiting[2].resolve({ selection: 1 });
  await oldSession;
  assert.equal(a.stored, undefined);
  await open(a);
  assert.equal(waiting.length, 4);
  waiting[3].resolve({ selection: 0 });
  await new Promise(resolve => setImmediate(resolve));
  waiting[4].resolve({ selection: 1 });
  await newSession;
  assert.equal(a.stored, 1);
  assert.equal(b.stored, undefined);
});

test('Recorded menu choices, failure cases, duplicate calls, crafting and re-entry agree', () => {
  assert.equal(result.rows.length, 109);
  for (const name of ['recipe', 'zerorecipe', 'back', 'close-home', 'close-recipe', 'close-confirm', 'pending']) {
    for (const row of rows(name)) assert.deepEqual(amounts(row), amounts(rows(name)[0]));
    if (name.startsWith('close') || name === 'pending') assert.equal(rows(name).filter(r => r.detail === 'UserClosed').length, 1);
  }
  const trace = event => result.rows.filter(r => r.event === event).map(r => [r.label, r.detail]);
  assert.deepEqual(trace('result'), [['blocked', 'full'], ['badslot', 'refunded'], ['stale', 'stale'],
    ['issue', 'paid'], ['postwrite', 'paid'], ['empty', 'empty']]);
  assert.deepEqual(trace('busy'), [['issue', null]]);
  assert.deepEqual(trace('secondCall'), [['issue', 'duplicate']]);
  assert.deepEqual(trace('caught'), [['badslot', 'Error'], ['postwrite', 'Error']]);
  assert.equal(rows('blocked').find(r => r.event === 'confirm').free, 0);
  for (const name of ['blocked', 'badslot']) assert.deepEqual(amounts(after(name)), [2, null, 0, 1, 0]);
  assert.deepEqual(amounts(rows('stale').find(r => r.event === 'read')), [1, 1, 0, 1, 0]);
  assert.deepEqual(amounts(after('issue')), [1, 1, 1, 1, 0]);
  assert.deepEqual(amounts(after('craft')), [1, 1, 0, 0, 1]);
  assert.deepEqual(amounts(after('entry')), amounts(after('craft')));
  for (const name of ['postwrite', 'empty', 'zerorecipe']) assert.deepEqual(amounts(after(name)), [0, 0, 1, 0, 1]);
});

test('The observed health probe and inventory transaction measure separate quantities', () => {
  assert.deepEqual(rows('health').slice(2).map(r => [r.event, r.detail, r.hp, r.max]), [
    ['current18', true, 18, 20], ['rejected', 'ArgumentOutOfBoundsError', 18, 20],
    ['effect', 5, 20, 24], ['effect', 100, 20, 20],
  ]);
  assert.ok(result.rows.filter(r => r.label !== 'health').every(r => r.hp === 20 && r.max === 20));
});
