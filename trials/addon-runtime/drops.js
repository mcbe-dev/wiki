import { GameMode, system, world } from '@minecraft/server';

const { role } = /*CONFIG*/{};
const target = { x: 0, y: 65, z: 3 };
const here = b => b.x === target.x && b.y === target.y && b.z === target.z;
const blockStore = b => b.getComponent('minecraft:dynamic_properties');
const itemStore = s => s.getComponent('minecraft:block_dynamic_properties');
const hand = p => p.getComponent('minecraft:inventory').container.getSlot(p.selectedSlotIndex);
const loc = { x: 0.5, y: 64, z: 0.5 };
const aim = { rotation: { x: 0, y: 0 } };
let trial, saved;
let after = 0;
function log(op, data = {}) {
  const line = 'AW ' + JSON.stringify({ pack: 'drops', role, tick: system.currentTick, op, ...trial, ...data });
  console.warn(line);
  world.sendMessage(line);
}
function expected() {
  const value = role + '-' + trial.run;
  return trial.mode === 'full' ? value.padEnd(987, role) : value;
}
function state(c) {
  const value = c?.get('key') ?? null;
  return { available: !!c, bytes: c?.totalByteCount() ?? null,
    value: value?.length > 20 ? value.length : value, matches: value === expected() };
}
function blockInfo(b) {
  return { type: b.typeId, on: b.permutation.getState('aw:on') ?? null, ...state(blockStore(b)) };
}
function info(s) {
  if (!s) return null;
  return { type: s.typeId, count: s.amount, ...state(itemStore(s)),
    keys: s.getDynamicPropertyIds(), lore: s.getLore() };
}
function ground(dim) {
  return dim.getEntities({ type: 'minecraft:item', location: target, maxDistance: 5 })
    .map(e => ({ entity: e, item: e.getComponent('minecraft:item')?.itemStack }))
    .filter(v => v.item?.typeId.startsWith('aw:'));
}
world.afterEvents.playerSpawn.subscribe(({ initialSpawn }) => {
  if (initialSpawn) log('ready');
});
world.beforeEvents.playerBreakBlock.subscribe(e => {
  if (!trial || !here(e.block) || e.block.typeId !== trial.type) return;
  if (role === 'B' && trial.mode === 'deny') e.cancel = true;
  saved = blockStore(e.block).get('key');
  try {
    log('before', { ...blockInfo(e.block), cancel: e.cancel,
      plain: info(e.block.getItemStack(1, false)), data: info(e.block.getItemStack(1, true)) });
  } catch (err) { log('error', { where: 'before', error: String(err) }); }
});
world.afterEvents.playerBreakBlock.subscribe(({ block, brokenBlockPermutation }) => {
  if (trial && here(block) && brokenBlockPermutation.type.id === trial.type) {
    after++;
    log('after', { ...blockInfo(block), old: brokenBlockPermutation.getState('aw:on'), after });
  }
});
world.afterEvents.playerPlaceBlock.subscribe(({ block }) => {
  if (trial && here(block)) log('placed', blockInfo(block));
});
system.afterEvents.scriptEventReceive.subscribe(({ id, message, sourceEntity: p }) => {
  if (id !== 'aw:drops' || p?.typeId !== 'minecraft:player') return;
  const [op, mode, run] = message.split(' ');
  const dim = p.dimension;
  const b = dim.getBlock(target);
  try {
    if (op === 'setup' || op === 'resume') {
      if (!['plain', 'disabled', 'enabled', 'full', 'deny', 'copy'].includes(mode)) return;
      const loot = ['full', 'deny'].includes(mode) ? 'enabled' : mode === 'copy' ? 'plain' : mode;
      trial = { mode, run, type: 'aw:' + loot };
      saved = undefined;
      after = 0;
      if (role === 'A' && op === 'setup') {
        if (ground(dim).length || hand(p).hasItem()) throw Error('Use an empty trial area and slot');
        dim.runCommand('difficulty peaceful');
        dim.runCommand('gamerule doTileDrops true');
        dim.runCommand('fill -2 63 -1 2 63 5 stone');
        dim.getBlock({ x: 0, y: 65, z: 4 }).setType('minecraft:stone');
        p.setGameMode(GameMode.Survival);
        p.teleport(loc, aim);
        b.setType('minecraft:air');
        b.setType(trial.type);
        b.setPermutation(b.permutation.withState('aw:on', true));
      }
      log(op, { held: info(hand(p).getItem()) });
    } else if (trial && op === 'write') {
      blockStore(b).set('key', expected());
      log(op, { ...blockInfo(b), gameMode: p.getGameMode() });
    } else if (trial && op === 'collect' && role === 'A') {
      const entries = ground(dim);
      if (entries.length === 1) {
        const { x, z } = entries[0].entity.location;
        p.teleport({ x, y: 64, z });
      }
      log(op, { count: entries.length });
    } else if (trial && op === 'return' && role === 'A') {
      p.teleport(loc, aim);
      const bag = p.getComponent('minecraft:inventory').container;
      const items = [];
      for (let i = 0; i < bag.size; i++) {
        if (bag.getItem(i)?.typeId === trial.type) items.push(i);
      }
      if (items.length === 1 && !hand(p).hasItem()) bag.moveItem(items[0], p.selectedSlotIndex, bag);
      log(op, { slots: items.length, held: info(hand(p).getItem()) });
    } else if (trial && op === 'edit' && mode === role && trial.mode === 'copy' && after === 1) {
      const slot = hand(p);
      const s = slot.getItem();
      if (s?.typeId !== trial.type || s.amount !== 1 || saved !== expected()) throw Error('Unexpected copy input');
      const c = itemStore(s);
      if (!c) throw Error('Missing block property component');
      c.set('key', saved);
      slot.setItem(s);
      log(op, { held: info(slot.getItem()) });
    } else if (trial && ['ground', 'held', 'finish'].includes(op)) {
      log(op, { ...blockInfo(b), held: info(hand(p).getItem()), after,
        ground: ground(dim).map(v => info(v.item)), gameMode: p.getGameMode() });
      if (op === 'finish') { trial = undefined; saved = undefined; }
    }
  } catch (e) { log('error', { where: message, error: String(e) }); }
});
