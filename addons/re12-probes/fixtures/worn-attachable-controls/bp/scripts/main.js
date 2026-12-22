import { EquipmentSlot, ItemStack, system, world } from "@minecraft/server";

const say = (...parts) => world.sendMessage(parts.join(" "));
const worn = (player) => player.getComponent("equippable");
const near = (player, type) => player.dimension.getEntities({ type: `wa:${type}`, location: player.location, maxDistance: 32 });

const scenes = {
  clear(player) {
    world.setTimeOfDay(6000);
    player.dimension.setWeather("Clear");
    player.camera.clear();
    for (const type of ["carrier", "mirror", "mannequin", "panel"]) near(player, type).forEach((entity) => entity.remove());
    player.runCommand("clear @s");
    player.runCommand("replaceitem entity @s slot.armor.body 0 air");
  },
  view(player, x, y, z, height = 1.4) {
    const { location } = player;
    player.camera.setCamera("minecraft:free", {
      location: { x: location.x + Number(x), y: location.y + Number(y), z: location.z + Number(z) },
      facingLocation: { x: location.x, y: location.y + Number(height), z: location.z },
    });
  },
  follow(player, x, y, z) {
    system.runInterval(() => scenes.view(player, x, y, z));
  },
  put(player, target, slot, item, index = 0) {
    const [type, order = 0] = target.split("#");
    const entity = type === "player" ? player : near(player, type)[order];
    try {
      say(target, slot, item, entity.runCommand(`replaceitem entity @s ${slot} ${index} ${item}`).successCount);
    } catch (error) {
      say(target, slot, item, error);
    }
  },
  wear(player, slot, item) {
    say(slot, item, worn(player).setEquipment(EquipmentSlot[slot], new ItemStack(item)));
  },
  list(player) {
    for (const slot of Object.values(EquipmentSlot)) say("list",slot, worn(player).getEquipment(slot)?.typeId);
  },
  dye(player, bits) {
    const stack = new ItemStack("wa:outfit");
    stack.getComponent("minecraft:dyeable").color = { red: 0, green: 0, blue: Number(bits) / 255 };
    worn(player).setEquipment(EquipmentSlot.Chest, stack);
  },
  spawn(player, type, x = 0, y = 0, z = 0) {
    const { location } = player;
    player.dimension.spawnEntity(`wa:${type}`, { x: location.x + Number(x), y: location.y + Number(y), z: location.z + Number(z) });
  },
  ride(player, type) {
    for (const entity of near(player, type)) say("ride", player.getComponent("rideable")?.addRider(entity));
  },
  yaw(player) {
    say("yaw", ...[player, ...near(player, "carrier")].map((entity) => entity.getRotation().y.toFixed(0)));
  },
  align(player) {
    system.runInterval(() => near(player, "carrier").forEach((entity) => entity.setRotation(player.getRotation())));
  },
  swap(player, from, to) {
    const { container } = player.getComponent("inventory");
    container.swapItems(Number(from), Number(to), container);
  },
  copy(player, slot, target) {
    const entity = target ? near(player, target)[0] : player;
    try {
      say("copy", slot, worn(entity).setEquipment(EquipmentSlot[slot], worn(player).getEquipment(EquipmentSlot.Mainhand)));
    } catch (error) {
      say("copy", slot, error);
    }
  },
};

system.afterEvents.scriptEventReceive.subscribe(({ id, message }) => {
  const [scope, name] = id.split(":");
  if (scope === "wa") scenes[name](world.getAllPlayers()[0], ...message.split(" ").filter(Boolean));
});
