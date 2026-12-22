import { system } from "@minecraft/server";

// Align centers after 0.8 seconds, except for the faster head-on control.
const origins = new Map([
  ["floor", [74.5, 7.5]],
  ["slide", [74.5, 4.3]],
  ["fast", [74.5, 7.5]],
  ["wall", [73.5, 6.5]],
  ["glide", [76.7, 6.5]],
]);
system.afterEvents.scriptEventReceive.subscribe(({ id, message, sourceEntity }) => {
  if (id !== "bwiki:angle" || sourceEntity?.typeId !== "minecraft:player") return;
  if (!origins.has(message)) return;
  const [y, z] = origins.get(message);
  for (let i = 0; i < 6; ++i) {
    sourceEntity.dimension.spawnParticle("bwiki:" + message + i, { x: 5.5 - 2*i, y, z });
  }
});
