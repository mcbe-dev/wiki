import { BlockTypes, ButtonState, EquipmentSlot, InputButton, system, world } from '@minecraft/server';
import { destination, face, floorPoint, pad } from './route.js';

const stood = new Map(), cooldown = new Map();
const center = p => ({ x: p.x + 0.5, y: p.y, z: p.z + 0.5 });
const status = (player, text) => player.onScreenDisplay.setActionBar(text);
function at(dimension, point) {
  const range = dimension.heightRange;
  if (point.y < range.min || point.y >= range.max) return;
  return dimension.getBlock(point)?.typeId;
}

function displays(dimension, point) {
  return dimension.getEntities({ type: face, location: center(point), maxDistance: 0.24 });
}
function erase(dimension, point) {
  for (const actor of displays(dimension, point)) actor.remove();
}

function clothe(dimension, point, id) {
  // Only copy the block's item identifier. Do not copy a stack's contents or history.
  if (!/^[a-z0-9_.-]+:[a-z0-9_.-]+$/.test(id)) return false;
  const [first, ...extras] = displays(dimension, point);
  let actor = first;
  try {
    actor ??= dimension.spawnEntity(face, center(point));
    const result = actor.runCommand('replaceitem entity @s slot.weapon.mainhand 0 ' + id + ' 1');
    if (!result.successCount) {
      if (!first) actor.remove();
      return false;
    }
    actor.setDynamicProperty('bellhop:sample', id);
  } catch {
    if (!first && actor?.isValid) actor.remove();
    return false;
  }
  for (const extra of extras) extra.remove();
  return true;
}

system.beforeEvents.startup.subscribe(({ blockComponentRegistry }) => {
  blockComponentRegistry.registerCustomComponent('bellhop:landing', {
    onBreak({ dimension, block }) { erase(dimension, block.location); },
  });
});

world.beforeEvents.playerInteractWithBlock.subscribe(e => {
  const { player, itemStack, block, isFirstEvent } = e;
  if (block.typeId !== pad || player.isSneaking || !itemStack) return;
  const id = itemStack.typeId;
  if (id === pad || (id !== 'minecraft:shears' && !BlockTypes.get(id))) return;
  e.cancel = true;
  if (!isFirstEvent) return;
  const { dimension, location } = block;
  system.run(() => {
    if (!player.isValid || player.dimension.id !== dimension.id ||
        at(dimension, location) !== pad || player.getComponent('minecraft:equippable')?.getEquipment(EquipmentSlot.Mainhand)?.typeId !== id) return;
    if (id === 'minecraft:shears') {
      erase(dimension, location);
      status(player, 'Bellhop  ◇');
    } else if (clothe(dimension, location, id)) {
      status(player, 'Bellhop  ' + id);
    } else status(player, 'Bellhop  ?');
  });
});

// An entity can outlive a block replaced by an editing tool or unloaded during a replacement.
system.runInterval(() => {
  for (const name of ['overworld', 'nether', 'the_end']) {
    const dim = world.getDimension(name);
    for (const actor of dim.getEntities({ type: face })) {
      if (!actor.isValid) continue;
      const p = actor.location;
      const type = at(dim, { x: Math.floor(p.x), y: Math.round(p.y), z: Math.floor(p.z) });
      if (type && type !== pad) actor.remove();
    }
  }
}, 100);

function reset(id) {
  stood.delete(id);
  cooldown.delete(id);
}
world.afterEvents.playerLeave.subscribe(({ playerId }) => reset(playerId));
world.afterEvents.playerSpawn.subscribe(({ player }) => reset(player.id));
world.afterEvents.playerDimensionChange.subscribe(({ player }) => reset(player.id));

// Preserve a short contact sample because Jump may arrive after the feet have left the floor.
system.runInterval(() => {
  for (const p of world.getAllPlayers()) {
    if (!p.isOnGround) continue;
    const point = floorPoint(p.location);
    if (point && at(p.dimension, point) === pad) {
      stood.set(p.id, { point, tick: system.currentTick, dimension: p.dimension.id });
    } else stood.delete(p.id);
  }
}, 1);

world.afterEvents.playerButtonInput.subscribe(({ player, button, newButtonState }) => {
  if (newButtonState !== ButtonState.Pressed || !player.isValid) return;
  const direction = button === InputButton.Jump ? 1 : button === InputButton.Sneak ? -1 : 0;
  if (!direction || (cooldown.get(player.id) ?? 0) > system.currentTick) return;
  const sample = stood.get(player.id);
  if (!sample || system.currentTick - sample.tick > 3 || sample.dimension !== player.dimension.id) return;
  system.run(() => {
    if (!player.isValid || player.dimension.id !== sample.dimension || player.isFlying ||
        player.isGliding || player.isSwimming || player.hasComponent('minecraft:riding')) return;
    const now = player.location, point = sample.point;
    if (Math.floor(now.x) !== point.x || Math.floor(now.z) !== point.z ||
        now.y < point.y + 0.94 || now.y > point.y + (direction === 1 ? 2.28 : 1.06)) return;
    const hop = destination(p => at(player.dimension, p), point, direction);
    if (!hop.to) {
      status(player, 'Bellhop  ' + (hop.status === 'blocked' ? '×' : '—'));
      return;
    }
    if (!player.tryTeleport(hop.to, { checkForBlocks: true, keepVelocity: false })) {
      status(player, 'Bellhop  ×');
      return;
    }
    cooldown.set(player.id, system.currentTick + 10);
    stood.delete(player.id);
    status(player, 'Bellhop  ' + (direction === 1 ? '↑ ' : '↓ ') + Math.abs(hop.distance));
  });
});
