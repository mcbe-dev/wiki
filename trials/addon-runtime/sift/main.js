import { CommandPermissionLevel, CustomCommandStatus, ItemStack, Player, system, world } from '@minecraft/server';
import { FormCancelationReason, ModalFormData } from '@minecraft/server-ui';

const property = 'sift:blocked';
const maxTypes = 16;
const cache = new Map();
const editing = new Set();

function rules(player) {
  if (!cache.has(player.id)) {
    const value = player.getDynamicProperty(property);
    const types = typeof value === 'string' ? JSON.parse(value) : [];
    cache.set(player.id, new Set(types));
  }
  return cache.get(player.id);
}

world.afterEvents.playerLeave.subscribe(({ playerId }) => {
  cache.delete(playerId);
  editing.delete(playerId);
});

world.beforeEvents.entityItemPickup.subscribe(event => {
  const player = event.entity;
  if (!(player instanceof Player)) return;
  const types = rules(player);
  if (!types.size) return;
  const stack = event.item.getComponent('minecraft:item')?.itemStack;
  if (stack && types.has(stack.typeId)) event.cancel = true;
});

function choices(player, active) {
  const ids = new Set(active);
  const bag = player.getComponent('minecraft:inventory')?.container;
  if (bag) {
    for (let i = 0; i < bag.size; i++) {
      const stack = bag.getItem(i);
      if (stack) ids.add(stack.typeId);
    }
  }
  const nearby = player.dimension.getEntities({
    type: 'minecraft:item', location: player.location, maxDistance: 5, closest: 8,
  });
  for (const entity of nearby) {
    const stack = entity.getComponent('minecraft:item')?.itemStack;
    if (stack) ids.add(stack.typeId);
  }
  return Array.from(ids);
}

function label(id) {
  try {
    const key = new ItemStack(id).localizationKey;
    if (key) return { translate: key };
  } catch { /* Keep removed custom IDs available for unblocking. */ }
  return id;
}

async function choose(player) {
  const user = player.id;
  if (editing.has(user)) return;
  editing.add(user);
  try {
    const active = rules(player);
    const ids = choices(player, active);
    if (!ids.length) {
      player.sendMessage('Sift | Carry an item or stand near a drop first.');
      return;
    }
    const menu = new ModalFormData().title('Sift  /  Block pickups').submitButton('Save filter');
    for (const id of ids) {
      menu.toggle(label(id), { defaultValue: active.has(id), tooltip: id });
    }
    for (let attempt = 0; attempt < 3; attempt++) {
      if (!player.isValid) return;
      const result = await menu.show(player);
      if (!player.isValid) return;
      if (result.cancelationReason === FormCancelationReason.UserBusy) {
        await system.waitTicks(5);
        continue;
      }
      if (result.canceled || !result.formValues) return;
      const selected = ids.filter((_, i) => result.formValues[i] === true);
      if (selected.length > maxTypes) {
        player.sendMessage('Sift | Select up to ' + maxTypes + ' types. No changes saved.');
        return;
      }
      player.setDynamicProperty(property, selected.length ? JSON.stringify(selected) : undefined);
      cache.set(user, new Set(selected));
      player.sendMessage('Sift | Blocked types: ' + selected.length);
      return;
    }
    player.sendMessage('Sift | Close the other screen and try again.');
  } catch {
    if (player.isValid) player.sendMessage('Sift | Cannot edit this filter right now.');
  } finally {
    editing.delete(user);
  }
}

system.beforeEvents.startup.subscribe(({ customCommandRegistry }) => {
  customCommandRegistry.registerCommand({
    name: 'sift:filter',
    description: 'Choose which item types to leave on the ground',
    permissionLevel: CommandPermissionLevel.Any,
    cheatsRequired: false,
  }, origin => {
    const player = origin.sourceEntity;
    if (!(player instanceof Player)) return { status: CustomCommandStatus.Failure };
    system.run(() => { if (player.isValid) void choose(player); });
    return { status: CustomCommandStatus.Success };
  });
});
