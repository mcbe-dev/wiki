import { EntityComponentTypes, system, world } from '@minecraft/server';

/** @param {import('@minecraft/server').ItemStack | undefined} item */
const summarize = item => item ? [item.typeId.replace('minecraft:', ''), item.amount] : null;

/** @param {import('@minecraft/server').Player} player @param {string} phase */
function sample(player, phase) {
  if (!player.isValid) return;
  const inventory = player.getComponent(EntityComponentTypes.Inventory)?.container;
  const cursor = player.getComponent(EntityComponentTypes.CursorInventory);
  if (!inventory) return;
  const slots = [];
  for (let i = 0; i < inventory.size; i++) {
    const item = summarize(inventory.getItem(i));
    if (item) slots.push([i, ...item]);
  }
  console.warn('AW-PARCEL ' + JSON.stringify({
    tick: system.currentTick, phase, mode: player.getGameMode(), slots,
    cursorAvailable: Boolean(cursor), cursor: summarize(cursor?.item),
  }));
}

world.afterEvents.playerSpawn.subscribe(({ player }) => system.runTimeout(() => sample(player, 'spawn'), 40));
system.afterEvents.scriptEventReceive.subscribe(({ id, sourceEntity, message }) => {
  if (id !== 'aw:parcel' || sourceEntity?.typeId !== 'minecraft:player') return;
  if (!/^[a-z0-9-]{1,25}$/.test(message)) return;
  const p = /** @type {import('@minecraft/server').Player} */ (sourceEntity);
  system.runTimeout(() => sample(p, message), 3);
});
