import {system,world} from '@minecraft/server';

export function decide(from,to){
 const dx=from.x-to.x,dz=from.z-to.z;
 const distance=Math.hypot(dx,dz);
 if(!Number.isFinite(distance)||distance<=1.6)return;
 const strength=Math.min(1.5,(distance-1.6)*.5);
 return {x:dx*strength/distance,z:dz*strength/distance};
}

export function cast(player,expectedId){
 const hits=player.getEntitiesFromViewDirection({maxDistance:6});
 const first=hits.sort((a,b)=>a.distance-b.distance)[0];
 if(!first)return 'Miss';
 const mob=first.entity;
 if(expectedId!==undefined&&mob.id!==expectedId)return 'Aim changed';
 if(!mob.isValid||mob.typeId==='minecraft:player'||!mob.matches({families:['mob']}))return 'Not a mob';
 const pull=decide(player.location,mob.location);
 if(!pull)return 'Too close';
 mob.applyKnockback(pull,.2);
 return 'Cast';
}

export function register(observe=()=>{}){
 const fire=(player,targetId)=>{
   let result;
   try{result=cast(player,targetId)}
   catch(err){console.warn('Could not pull this entity: '+String(err));result='Unavailable'}
   observe(player,result,targetId===undefined?'item':'entity');
   player.onScreenDisplay.setActionBar('Ridge Lasso  |  '+result);
 };
 system.beforeEvents.startup.subscribe(({itemComponentRegistry})=>{
  itemComponentRegistry.registerCustomComponent('aw:cast',{
   onUse({source}){fire(source)}
  });
 });
 world.beforeEvents.playerInteractWithEntity.subscribe(e=>{
  if(e.cancel||e.itemStack?.typeId!=='aw:lasso'||e.target.typeId==='minecraft:player')return;
  const {player,target}=e;
  if(!target.matches({families:['mob']}))return;
  e.cancel=true;
  if(player.getItemCooldown('aw_lasso')>0)return;
  const id=target.id;
  system.run(()=>{
   if(!player.isValid||!target.isValid||player.getItemCooldown('aw_lasso')>0)return;
   const bag=player.getComponent('minecraft:inventory')?.container;
   if(bag?.getItem(player.selectedSlotIndex)?.typeId!=='aw:lasso')return;
   player.startItemCooldown('aw_lasso',20);
   fire(player,id);
  });
 });
}
