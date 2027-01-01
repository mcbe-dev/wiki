import { system, world } from '@minecraft/server';

const pigments={
  water:1,fire_resistance:2,healing:3,poison:4,harming:5,swiftness:6,nightvision:7,night_vision:7,
  regeneration:8,water_breathing:9,strength:11,slow_falling:12,leaping:4,invisibility:12,
  slowness:10,weakness:13,turtle_master:15,wind_charged:12,weaving:14,oozing:15,
  infested:13,wither:10,freezing:6
};
export function describe(stack) {
  if (stack?.typeId!=='minecraft:potion') return;
  const effect=stack.getComponent('minecraft:potion')?.potionEffectType;
  const id=effect?.id.replace(/^minecraft:/,'')??'';
  const color=pigments[id.replace(/^(long|strong)_/,'')]??0;
  const level=id.startsWith('long_')?16:id.startsWith('strong_')?32:0;
  const named=/moon|달빛/i.test(stack.nameTag??'')?64:0;
  return {id,code:color+level+named,ticks:effect?.durationTicks};
}
export function send(player,code) {
  player.playAnimation('animation.aw_glasswork.signal',{
    controller:'aw_glasswork_'+code,blendOutTime:0,
    stopExpression:'v.aw_glass_code = '+code+'.0; return 1.0;'
  });
}
// Keep the controller name and its stop expression paired. This build reused
// the first expression when different codes shared one controller name.
const sent=new Map();
function update(player) {
  if (!player?.isValid) return;
  const inventory=player.getComponent('minecraft:inventory')?.container;
  const state=describe(inventory?.getItem(player.selectedSlotIndex));
  if (!state) {
    sent.delete(player.id);
    return;
  }
  if (sent.get(player.id)===state.code) return;
  send(player,state.code);
  sent.set(player.id,state.code);
}
world.afterEvents.playerHotbarSelectedSlotChange.subscribe(({player})=>update(player));
world.afterEvents.playerInventoryItemChange.subscribe(({player,slot})=>{
  if(player.selectedSlotIndex===slot)update(player);
});
function refresh(player){
  // An early signal can arrive while the local client is still loading.
  // Repeat only during initial load or a dimension switch, reading the current slot.
  for (const delay of [20,60,140]) system.runTimeout(()=>{
    if(!player.isValid)return;
    sent.delete(player.id);
    update(player);
  },delay);
}
world.afterEvents.playerSpawn.subscribe(({player})=>refresh(player));
world.afterEvents.playerDimensionChange.subscribe(({player})=>refresh(player));
world.afterEvents.playerLeave.subscribe(({playerId})=>sent.delete(playerId));
