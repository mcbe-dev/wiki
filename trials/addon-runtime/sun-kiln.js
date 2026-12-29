import { EntityComponentTypes, ItemComponentTypes, ItemStack, system } from '@minecraft/server';

/** @typedef {import('@minecraft/server').Entity} Entity */
/** @typedef {import('@minecraft/server').Player} Player */

export const actor = 'aw:kiln_box';
export const block = 'aw:sun_kiln';
export const gauge = 'aw:kiln_dial';
export const title = 'Sun Kiln';
export const slot = 18;
export const valueKey = 'aw:progress';
export const stamp = 'aw:display';
const owner = 'aw:builder';
/** @param {number} percent */
const caption = percent => '§r§f' + percent + '%';
/** @type {Map<string, number>} */
const jobs = new Map();

/** @param {Entity} entity */
export function storage(entity) {
  return entity.getComponent(EntityComponentTypes.Inventory)?.container;
}

/** @param {Player} player */
export function nearby(player) {
  const matches = player.dimension.getEntities({ type: actor, location: player.location, maxDistance: 5 });
  return matches.find(e => e.getDynamicProperty(owner) === player.id);
}

/** @param {Entity} box @param {ItemStack|undefined} item */
export function belongs(box, item) {
  return item?.typeId === gauge && item.getDynamicProperty(stamp) === box.id;
}

/** @param {Entity} box @param {number} percent */
export function display(box, percent) {
  const dial = new ItemStack(gauge, 1);
  const wear = dial.getComponent(ItemComponentTypes.Durability);
  if (!wear || wear.maxDurability !== 3107) throw Error('Check the dial durability');
  wear.damage = wear.maxDurability - (1 + percent);
  dial.nameTag = caption(percent);
  dial.setDynamicProperty(stamp, box.id);
  return dial;
}

/** @param {Entity} box @param {number} percent */
export function publish(box, percent) {
  if (!Number.isInteger(percent) || percent < 0 || percent > 100) return 'range';
  const items = storage(box);
  if (!items || items.size <= slot) return 'inventory';
  const current = items.getItem(slot);
  if (!current || !belongs(box, current)) return 'foreign';
  const wear = current.getComponent(ItemComponentTypes.Durability);
  if (!wear) return 'durability';
  const previous = box.getDynamicProperty(valueKey);
  if (previous === percent && wear.maxDurability - wear.damage === percent + 1 &&
    current.nameTag === caption(percent)) return 'same';
  items.setItem(slot, display(box, percent));
  box.setDynamicProperty(valueKey, percent);
  return 'written';
}

/** @param {Player} player */
function install(player) {
  if (nearby(player)) return 'nearby';
  const { x, y, z } = player.location;
  const dir = player.getViewDirection();
  const alongX = Math.abs(dir.x) > Math.abs(dir.z);
  const pos = {
    x: Math.floor(x) + (alongX ? Math.sign(dir.x) * 3 : 0), y: Math.floor(y),
    z: Math.floor(z) + (alongX ? 0 : Math.sign(dir.z) * 3),
  };
  const dim = player.dimension;
  const base = dim.getBlock(pos);
  const floor = base?.below();
  if (!base?.isAir || !base.above()?.isAir || !floor || floor.isAir || floor.isLiquid) return 'space';
  const center = { x: pos.x + 0.5, y: pos.y, z: pos.z + 0.5 };
  if (dim.getEntities({ location: center, maxDistance: 1.2 }).length) return 'occupied';
  const box = dim.spawnEntity(actor, center);
  try {
    const items = storage(box);
    if (!items || items.size !== slot + 1 || items.getItem(slot)) throw Error('Check the inventory');
    box.nameTag = title;
    box.setDynamicProperty(owner, player.id);
    items.setItem(slot, display(box, 0));
    box.setDynamicProperty(valueKey, 0);
    base.setType(block);
    return 'placed';
  } catch (err) {
    if (box.isValid) box.remove();
    throw err;
  }
}

/** @param {string} id */
function stop(id) {
  const job = jobs.get(id);
  if (job !== undefined) system.clearRun(job);
  jobs.delete(id);
}

/** @param {Entity} box */
function play(box) {
  const id = box.id;
  const sequence = [0, 25, 50, 75, 100, 64, 37, 0];
  let i = 0;
  function next() {
    if (!box.isValid) return stop(id);
    const result = publish(box, sequence[i++]);
    if (!['written', 'same'].includes(result) || i === sequence.length) return stop(id);
    jobs.set(id, system.runTimeout(next, i === 1 ? 100 : 50));
  }
  next();
}

/** @param {Player} player @param {string} command */
export function handle(player, command) {
  if (command === 'place') return install(player);
  const box = nearby(player);
  if (!box) return 'missing';
  if (command === 'read') return String(box.getDynamicProperty(valueKey)) + '%';
  if (command !== 'demo' && !/^(?:100|[1-9]?[0-9])$/.test(command)) return 'range';
  stop(box.id);
  if (command === 'demo') {
    play(box);
    return 'demo';
  }
  return publish(box, Number(command));
}

system.afterEvents.scriptEventReceive.subscribe(({ id, sourceEntity, message }) => {
  if (id !== 'aw:kiln' || sourceEntity?.typeId !== 'minecraft:player') return;
  const player = /** @type {Player} */ (sourceEntity);
  const result = handle(player, message.trim());
  if (result === 'placed' || result === 'demo' || result === 'written' || result === 'same') return;
  player.sendMessage('[Sun Kiln] ' + result);
});
