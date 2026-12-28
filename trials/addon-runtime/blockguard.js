import { BlockPermutation, BlockTypes, ItemStack, system, world } from '@minecraft/server';

const log = row => console.warn('[guard] ' + JSON.stringify(row));
const pos = (y, z = 3, x = 0) => ({ x, y, z });
const targets = {
  upper: ['wooden_door', 2], lower: ['wooden_door', 19], copper: ['copper_door', 2],
  oak: ['trapdoor', 9], hatch: ['copper_trapdoor', 9], button: ['stone_button', 10],
  wood: ['wooden_button', 10], lever: ['lever', 7], chest: ['chest', 2],
  trapped: ['trapped_chest', 2], ender: ['ender_chest', 2], metal: ['copper_chest', 2],
  barrel: ['barrel', 2], stone: ['stone', 2], craft: ['crafting_table', 2]
};
const switches = ['pass', 'deny', 'first', 'sneak', 'block', 'wool', 'doors', 'hatches', 'buttons', 'storage', 'power'];
const items = { empty: '', wool: 'red_wool', pick: 'iron_pickaxe', food: 'apple' };
const tick = () => system.currentTick;
const door = id => id === 'minecraft:wooden_door' || id === 'minecraft:copper_door';
let active, serial = 0;

function family(id) {
  if (!id.startsWith('minecraft:')) return;
  if (id.endsWith('_door')) return 'doors';
  if (id === 'minecraft:trapdoor' || id.endsWith('_trapdoor')) return 'hatches';
  if (id.endsWith('_button')) return 'buttons';
  if (id === 'minecraft:barrel' || id === 'minecraft:chest' || id.endsWith('_chest')) return 'storage';
}

function* catalog() {
  const all = BlockTypes.getAll();
  let n = 0, failed = 0;
  const extra = { oneWay: [], hatches: [], storage: [] };
  for (const { id } of all) {
    if (!id.startsWith('minecraft:')) continue;
    n++;
    try {
      const tags = BlockPermutation.resolve(id).getTags();
      if (tags.includes('one_way_collidable') && !/_door$|[:_]trapdoor$/.test(id)) extra.oneWay.push(id);
      if (tags.includes('trapdoors') && !/[:_]trapdoor$/.test(id)) extra.hatches.push(id);
      if (id.includes('chest') || id.includes('barrel')) extra.storage.push(id);
    } catch (e) {
      log({ skipped: id, reason: e.name });
      failed++;
    }
    if (n % 32 === 0) yield;
  }
  for (const [group, hits] of Object.entries(extra)) {
    hits.sort();
    for (let i = 0; i < hits.length; i += 25) log({ extra: group, hits: hits.slice(i, i + 25) });
  }
  log({ checked: n, failed, oneWay: extra.oneWay.length, hatches: extra.hatches.length, storage: extra.storage.length });
}

function survey() {
  const rows = [];
  for (const { id } of BlockTypes.getAll()) {
    if (!id.startsWith('minecraft:')) continue;
    const group = /_door$/.test(id) ? 'door' : /[:_]trapdoor$/.test(id) ? 'hatch'
      : /_button$/.test(id) ? 'button' : /:(chest|trapped_chest|ender_chest|barrel|lever|stone|crafting_table)$/.test(id) ? 'other' : null;
    if (!group) continue;
    const p = BlockPermutation.resolve(id);
    rows.push({ group, id, tags: Array.from(p.getTags()).sort(), states: p.getAllStates() });
  }
  rows.sort((a, b) => a.id.localeCompare(b.id));
  for (const row of rows) log(row);
  log({ surveyed: rows.length });
}

function summary(b) {
  const p = b.permutation.getAllStates();
  return [b.typeId.split(':')[1], p.open_bit ?? p.button_pressed_bit ?? null, p.upper_block_bit ?? null];
}

function read(a) {
  return [pos(64), pos(65), pos(65, 2), pos(66)].map(xyz => summary(a.d.getBlock(xyz)));
}

function stop() {
  if (!active) return;
  const a = active;
  active = undefined;
  system.clearRun(a.watcher);
  log({ ...a.out, final: read(a) });
}

function row(a, e) {
  return [tick() - a.start, e.block.x, e.block.y, e.block.z, ...summary(e.block)];
}

world.beforeEvents.playerInteractWithBlock.subscribe(e => {
  const a = active;
  if (!a || e.player.id !== a.p.id) return;
  const id = e.block.typeId;
  const policy = a.out.policy;
  const hand = e.itemStack?.typeId;
  const crouch = e.player.isSneaking;
  let block = false;
  if (hand && policy === 'block') block = !!BlockTypes.get(hand);
  const cancel = policy === 'deny' || policy === 'power' || (policy === 'first' && e.isFirstEvent)
    || (policy === 'sneak' && !crouch) || (policy === 'block' && !block)
    || (policy === 'wool' && !(crouch && hand === 'minecraft:red_wool'))
    || policy === family(id);
  if (cancel) e.cancel = true;
  a.out.before.push([...row(a, e), e.isFirstEvent, crouch, hand ?? null, e.blockFace, e.cancel]);
});

world.afterEvents.playerInteractWithBlock.subscribe(e => {
  if (active) active.out.after.push([...row(active, e), e.isFirstEvent]);
});
world.afterEvents.playerPlaceBlock.subscribe(e => {
  if (active) active.out.place.push(row(active, e));
});
world.afterEvents.blockContainerOpened.subscribe(e => {
  if (active) active.out.open.push(row(active, e));
});

function arm(p, target, policy, hand, pitch) {
  const d = p.dimension;
  const [short, angle] = targets[target];
  const id = 'minecraft:' + short;
  d.runCommand('fill -1 64 1 1 67 5 air');
  d.runCommand('fill -2 63 -1 2 63 6 stone');
  if (door(id)) {
    for (const upper of [false, true]) {
      const state = BlockPermutation.resolve(id, {
        'minecraft:cardinal_direction': 'east', upper_block_bit: upper, open_bit: false
      });
      d.getBlock(pos(upper ? 65 : 64)).setPermutation(state);
    }
  } else {
    d.getBlock(pos(64)).setType('minecraft:stone');
    const states = target === 'lever' ? { lever_direction: 'up_east_west' }
      : short.endsWith('_button') ? { facing_direction: 1 } : {};
    d.getBlock(pos(65)).setPermutation(BlockPermutation.resolve(id, states));
  }
  const bag = p.getComponent('minecraft:inventory').container;
  p.selectedSlotIndex = 0;
  bag.setItem(0, hand === 'empty' ? undefined : new ItemStack('minecraft:' + items[hand], hand === 'wool' ? 16 : 1));
  p.teleport({ x: 0.5, y: 64, z: 0.5 }, { rotation: { x: pitch ?? angle, y: 0 } });
  const out = { n: ++serial, target, policy, hand, pitch: pitch ?? angle, before: [], after: [], open: [], place: [], changes: [] };
  const a = { start: tick(), d, p, out, watcher: undefined };
  active = a;
  let prev = '';
  a.watcher = system.runInterval(() => {
    const dt = tick() - a.start;
    if (dt === 5) {
      const hit = p.getBlockFromViewDirection({ maxDistance: 6 });
      out.ray = hit ? [hit.block.typeId, hit.block.y] : null;
    }
    if (policy === 'power' && dt === 10) d.getBlock(pos(65, 3, 1)).setType('minecraft:redstone_block');
    const state = read(a);
    const key = JSON.stringify(state);
    if (key !== prev && out.changes.length < 20) out.changes.push([dt, state]);
    prev = key;
    if (dt >= 85) stop();
  }, 1);
}

system.afterEvents.scriptEventReceive.subscribe(e => {
  if (e.id !== 'aw:guard') return;
  if (e.message === 'catalog') {
    system.runJob(catalog());
    return;
  }
  if (e.message === 'survey') {
    survey();
    return;
  }
  const p = e.sourceEntity;
  if (p?.typeId !== 'minecraft:player') return;
  stop();
  if (e.message === 'start') {
    if (world.getDynamicProperty('aw:guard') || !p.dimension.getBlock(pos(65))?.isAir) return;
    world.gameRules.sendCommandFeedback = false;
    world.setDynamicProperty('aw:guard', true);
    log({ ready: true });
    return;
  }
  if (!world.getDynamicProperty('aw:guard')) return;
  const [target, policy, hand = 'empty', pitch] = e.message.split(' ');
  if (!Object.hasOwn(targets, target) || !switches.includes(policy) || !Object.hasOwn(items, hand)) return;
  try {
    arm(p, target, policy, hand, pitch ? Number(pitch) : undefined);
  } catch (e) {
    log({ failure: String(e), target, policy, hand });
  }
});
