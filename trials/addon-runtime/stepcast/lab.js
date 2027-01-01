// Only load in an expendable flat world. The demo has no setup or measurement code.
import { BlockPermutation, GameMode, ItemStack, Player, system, world } from '@minecraft/server';
import { directions, half, round } from './calibrate.js';
import { watch } from './main.js';

const pos=p=>[system.currentTick,...[p.location.x,p.location.y,p.location.z].map(round),
  +p.isOnGround,p.getComponent('minecraft:health').currentValue];
let run;

function setup(p,scene) {
  run=undefined;
  p.runCommand('fill -8 62 -8 8 62 8 stone');
  p.runCommand('fill -8 63 -8 8 63 8 polished_andesite');
  p.runCommand('fill -8 64 -8 8 74 8 air');
  p.setGameMode(GameMode.Survival);
  p.getComponent('minecraft:health').resetToMaxValue();
  p.removeEffect('slow_falling');
  const n=scene.match(/^[ud][0-3]$/)?+scene[1]:2;
  const descending=scene.startsWith('d') && scene.length===2;
  const v=directions[n];
  const cell=(i,y)=>p.dimension.getBlock({x:i*v.x,z:i*v.z,y});
  const set=(i,y,id,state={})=>cell(i,y).setPermutation(BlockPermutation.resolve('minecraft:'+id,state));
  const lift=(i,y)=>{for(let h=64;h<y;h++) set(i,h,'stone');};
  const slope=/^[ud][0-3]$/.test(scene) || ['spruce','brick','uproof','corner','museum'].includes(scene);
  if(slope) {
    const kind=scene==='spruce'?'spruce_stairs':scene==='brick'?'stone_brick_stairs':'oak_stairs';
    for(let i=2;i<=4;i++) {
      lift(i,62+i);
      set(i,62+i,kind,{weirdo_direction:n,upside_down_bit:false});
    }
    for(let i=5;i<=7;i++) lift(i,67);
  }
  if (scene==='corner') set(3,64,'oak_stairs',{weirdo_direction:0,upside_down_bit:false});
  if (['bottom','top','slabdown'].includes(scene)) {
    set(2,64,'oak_slab',{[half]:scene==='top'?'top':'bottom'});
    for(let i=3;i<=7;i++) lift(i,65);
  }
  if(['reverse','side','flip'].includes(scene)){
    set(2,64,'oak_stairs',{weirdo_direction:scene==='reverse'?3:scene==='side'?0:2,upside_down_bit:scene==='flip'});
    for(let i=3;i<=7;i++)lift(i,65);
  }
  if(scene==='roof')set(3,65,'stone');
  if(scene==='uproof')set(1,66,'stone');
  if(scene==='arch')set(3,66,'oak_slab',{[half]:'bottom'});
  if(scene==='lowarch')set(3,65,'oak_slab',{[half]:'top'});
  if(scene==='wall')for(let y=64;y<68;y++)set(3,y,'orange_concrete');
  if(scene==='block')set(3,64,'orange_concrete');
  if(scene==='gap')set(3,63,'air');
  if(scene==='fence')set(3,64,'oak_fence');
  if(scene==='water')set(3,64,'water');
  if(scene==='bridge')set(3,63,'oak_slab',{[half]:'top'});
  const back=descending || scene==='slabdown';
  const start={x:0.5+(scene==='offset'?0.32:0)+(back?6*v.x:0),
    y:descending?67:scene==='slabdown'?65:64,z:0.5+(back?6*v.z:0)};
  const yaw=[-90,90,0,180][back?n^1:n]+(scene==='angle'?31:scene==='smallangle'?11:0);
  const bag=p.getComponent('minecraft:inventory').container;
  bag.setItem(0,new ItemStack('stair:stride'));
  bag.setItem(1,undefined);
  p.selectedSlotIndex=0;
  p.teleport(start,{rotation:{x:back?32:slope?-5:12,y:yaw}});
  p.clearVelocity();
  run={scene,owner:p.id,n,yaw,rows:[],initial:pos(p)};
}

watch((p,type,...args)=>{
  if(!run || run.owner!==p.id)return;
  if(type==='step'){
    run.rows.push(pos(p));
    if(run.scene==='insert' && args[0]===4) p.runCommand('fill 0 64 4 0 66 4 orange_concrete');
    if(run.scene==='remove' && args[0]===4) p.runCommand('setblock 0 63 4 air');
    if(run.scene==='slot' && args[0]===8) p.selectedSlotIndex=1;
  } else run[type]=[...args,pos(p)];
});
world.afterEvents.entityHurt.subscribe(e=>{
  if(!run || run.owner!==e.hurtEntity.id)return;
  (run.hurt??=[]).push([system.currentTick,e.damageSource.cause,round(e.damage)]);
});
system.afterEvents.scriptEventReceive.subscribe(e=>{
  const p=e.sourceEntity;
  if(e.id!=='stair:test' || !(p instanceof Player))return;
  const send=x=>p.sendMessage('Lane '+JSON.stringify(x));
  try {
    if(e.message==='report'){
      if(!run || run.owner!==p.id)return;
      const {owner,rows,...summary}=run;
      const v=directions[run.n];
      const tile=p.dimension.getBlock({x:2*v.x,z:2*v.z,y:64});
      send({...summary,piece:[tile.typeId,tile.permutation.getAllStates()],count:rows.length,after:pos(p)});
      for(let i=0;i<rows.length;i+=12) send([run.scene,i,rows.slice(i,i+12)]);
    } else setup(p,e.message);
  } catch(err){send({error:String(err)});}
});
