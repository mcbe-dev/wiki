import {world,WeatherType,GameMode,EntityInitializationCause} from "@minecraft/server";

// This pack is a stand-alone world mode. Never sweep loaded entities from an existing save.
export function installGuard(sessions,consoleId) {
  world.afterEvents.worldLoad.subscribe(()=>{
    const rules=world.gameRules;
    Object.assign(rules,{
      doMobSpawning:false,doInsomnia:false,doWeatherCycle:false,doDayLightCycle:false,
      pvp:false,fallDamage:false,fireDamage:false,freezeDamage:false,drowningDamage:false,
      doFireTick:false,mobGriefing:false,tntExplodes:false,randomTickSpeed:0,
      doImmediateRespawn:true,keepInventory:true,showDeathMessages:false,
      showCoordinates:false,showDaysPlayed:false
    });
    world.setTimeOfDay(5000);
    world.getDimension("overworld").setWeather(WeatherType.Clear);
  });
  world.beforeEvents.weatherChange.subscribe(e=>{
    if(e.newWeather!==WeatherType.Clear) e.cancel=true;
  });
  world.beforeEvents.entityHurt.subscribe(e=>{
    if(e.hurtEntity.typeId==="minecraft:player" || e.hurtEntity.typeId===consoleId) e.cancel=true;
  });
  world.beforeEvents.explosion.subscribe(e=>{ e.cancel=true; });
  world.beforeEvents.playerBreakBlock.subscribe(e=>{ if(sessions.has(e.player.id)) e.cancel=true; });
  world.beforeEvents.playerInteractWithBlock.subscribe(e=>{ if(sessions.has(e.player.id)) e.cancel=true; });
  world.beforeEvents.itemUse.subscribe(e=>{ if(sessions.has(e.source.id)) e.cancel=true; });
  world.afterEvents.entitySpawn.subscribe(({entity,cause})=>{
    if(cause===EntityInitializationCause.Loaded || !entity.isValid ||
       entity.typeId===consoleId || entity.typeId==="minecraft:player") return;
    const family=entity.getComponent("minecraft:type_family");
    if(["mob","monster","animal"].some(k=>family?.hasTypeFamily(k))) entity.remove();
  });
}

export function protect(p) {
  if(p.getGameMode()!==GameMode.Creative) p.setGameMode(GameMode.Creative);
  p.extinguishFire();
  const health=p.getComponent("minecraft:health");
  if(health && health.currentValue<health.effectiveMax) health.resetToMaxValue();
}
