// Fills an empty bucket from a source, and gives the empty one back after pouring, which the game does (minecraft:block_placer).
import { EntityComponentTypes, EquipmentSlot, GameMode, ItemStack, system, world } from "@minecraft/server";
import { FLUIDS } from "./fluids.js";
import { SOURCE, readPlacement, readRole } from "./look.js";

const REACH = 5, STEP = 0.1;
const filledAt = new Map();
function fill(player) {
  if (!player.isValid || filledAt.get(player.id) === system.currentTick) return;
  const held = player.getComponent(EntityComponentTypes.Equippable).getEquipment(EquipmentSlot.Mainhand);
  if (held?.typeId !== "minecraft:bucket") return;
  const start = player.getHeadLocation(), view = player.getViewDirection();
  for (let far = 0; far <= REACH; far += STEP) {
    const block = player.dimension.getBlock({ x: start.x + view.x * far, y: start.y + view.y * far, z: start.z + view.z * far });
    if (!block) return;
    const fluid = FLUIDS.findIndex(({ id }) => id === block.typeId);
    if (fluid < 0) { if (!block.isAir && !block.isLiquid) return; continue; }
    if (readRole(fluid, readPlacement(fluid, block.permutation)) !== SOURCE) continue;
    filledAt.set(player.id, system.currentTick);
    block.setType("minecraft:air");
    if (player.getGameMode() === GameMode.Creative) return;
    const hand = player.getComponent(EntityComponentTypes.Equippable).getEquipmentSlot(EquipmentSlot.Mainhand);
    const full = new ItemStack(`${FLUIDS[fluid].id}_bucket`);
    if (hand.amount > 1) {
      hand.amount--;
      const rest = player.getComponent(EntityComponentTypes.Inventory).container.addItem(full);
      if (rest) player.dimension.spawnItem(rest, player.location);
    } else hand.setItem(full);
    return;
  }
}
// With a block in reach behind the fluid the game reports a click on that block, otherwise a use in the air
world.afterEvents.itemUse.subscribe(({ source, itemStack }) => { if (itemStack.typeId === "minecraft:bucket") system.run(() => fill(source)); });
world.beforeEvents.playerInteractWithBlock.subscribe(({ player, itemStack, isFirstEvent }) => { if (isFirstEvent && itemStack?.typeId === "minecraft:bucket") system.run(() => fill(player)); });
world.afterEvents.playerLeave.subscribe(({ playerId }) => filledAt.delete(playerId));
world.afterEvents.playerPlaceBlock.subscribe(({ player, block }) => {
  if (player.getGameMode() === GameMode.Creative || !FLUIDS.some(({ id }) => id === block.typeId)) return;
  const hand = player.getComponent(EntityComponentTypes.Equippable).getEquipmentSlot(EquipmentSlot.Mainhand);
  if (!hand.hasItem()) hand.setItem(new ItemStack("minecraft:bucket"));
});
