import { ItemComponentTypes, ItemLockMode, ItemStack, system, world } from '@minecraft/server';
import { belongs, display, gauge, nearby, slot, storage, title, valueKey } from './kiln.js';

/** @typedef {import('@minecraft/server').Player} Player */
/** @typedef {import('@minecraft/server').Entity} Entity */

/** @param {Player} p @param {string} phase */
function sample(p, phase) {
  if (!p.isValid) return;
  const box = nearby(p);
  if (!box) return;
  const c = storage(box);
  const item = c?.getItem(slot);
  const wear = item?.getComponent(ItemComponentTypes.Durability);
  const carried = storage(p);
  /** @type {string[]} */
  const inPlayer = [];
  let stored = 0;
  let held = 0;
  for (let i = 0; i < (carried?.size ?? 0); i++) {
    const stack = carried?.getItem(i);
    if (stack?.typeId === gauge) inPlayer.push(i + '/' + stack.lockMode);
    if (stack?.typeId === 'minecraft:amethyst_shard') held += stack.amount;
  }
  for (let i = 0; i < slot; i++) {
    const stack = c?.getItem(i);
    if (stack?.typeId === 'minecraft:amethyst_shard') stored += stack.amount;
  }
  console.warn('AW-KILN ' + JSON.stringify({
    tick: system.currentTick, phase, nameMatches: box.nameTag === title, slots: c?.size,
    block: box.dimension.getBlock(box.location)?.typeId, progress: box.getDynamicProperty(valueKey),
    cell: item?.typeId ?? null, own: belongs(box, item), lock: item?.lockMode ?? null,
    total: wear?.maxDurability ?? null, damage: wear?.damage ?? null, inPlayer,
    held, stored,
  }));
}

world.afterEvents.playerSpawn.subscribe(({player}) => system.runTimeout(() => sample(player, 'spawn'), 20));
system.afterEvents.scriptEventReceive.subscribe(({ id, sourceEntity, message }) => {
  if (sourceEntity?.typeId !== 'minecraft:player') return;
  const p = /** @type {Player} */ (sourceEntity);
  if (id === 'aw:kiln' && /^(?:place|demo|read|[0-9]{1,3})$/.test(message)) {
    system.runTimeout(() => sample(p, 'set-' + message), 2);
    if (message === 'demo') {
      for (let i = 0; i < 7; i++) system.runTimeout(() => sample(p, 'frame-' + i), 105 + 50 * i);
    }
    return;
  }
  if (id !== 'aw:probe' || !/^[a-z0-9-]{1,30}$/.test(message)) return;
  const box = nearby(p);
  if (!box) return;
  const c = storage(box);
  if (!c) return;
  const item = c.getItem(slot);
  const value = Number(box.getDynamicProperty(valueKey));
  if (message === 'plain') box.nameTag = 'Workshop';
  if (message === 'title') box.nameTag = title;
  if (message === 'stock' && !c.getItem(1)) c.setItem(1, new ItemStack('minecraft:amethyst_shard', 7));
  if (message === 'off' && belongs(box, item)) c.setItem(slot);
  if (message === 'paper' && !item) c.setItem(slot, new ItemStack('minecraft:paper'));
  if (message === 'pop-paper' && item?.typeId === 'minecraft:paper') c.setItem(slot);
  if (message === 'fake' && !item) c.setItem(slot, new ItemStack(gauge));
  if (message === 'pop-fake' && item?.typeId === gauge && !belongs(box, item)) c.setItem(slot);
  if (['none', 'inventory', 'slot'].includes(message) && (!item || belongs(box, item))) {
    const next = display(box, value);
    next.lockMode = message === 'slot' ? ItemLockMode.slot :
      message === 'inventory' ? ItemLockMode.inventory : ItemLockMode.none;
    c.setItem(slot, next);
  }
  if (message === 'wrong' && item && belongs(box, item)) c.setItem(slot, display(box, 99));
  sample(p, message);
});
