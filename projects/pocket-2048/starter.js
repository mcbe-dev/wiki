import {ItemStack,system,world} from "@minecraft/server";

world.afterEvents.playerSpawn.subscribe(({player,initialSpawn})=>{
  if(!initialSpawn || player.getDynamicProperty("pocket2048:given")) return;
  system.run(()=>{
    if(!player.isValid) return;
    player.getComponent("minecraft:inventory").container.addItem(new ItemStack("pocket2048:console"));
    player.selectedSlotIndex=0;
    player.setDynamicProperty("pocket2048:given",true);
  });
});
