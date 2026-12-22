import { system } from "@minecraft/server";

system.afterEvents.scriptEventReceive.subscribe(({ id, sourceEntity }) => {
  if (id !== "bwiki:contact" || sourceEntity?.typeId !== "minecraft:player") return;
  for (let i = 0; i < 6; ++i) {
    sourceEntity.dimension.spawnParticle("bwiki:drop" + i, { x: 5.5 - 2*i, y: 74, z: 7.5 });
  }
});
