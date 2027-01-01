import { GameMode,Player,system,world } from '@minecraft/server';
import { getCar } from './drive.js';

let pilot,cart,plate,velocity,frame,origin,driving;
const round=n=>Math.round(n*1e4)/1e4;
const point=p=>[p.x,p.y,p.z].map(round);
const rows=[];
function log(stage,...data){
  const row=[system.currentTick,stage,...data];
  rows.push(row);
  if(rows.length>375)rows.shift();
  console.warn('[cross] '+JSON.stringify(row));
}
function removePlate(){
  if(plate?.isValid)plate.remove();
  plate=undefined;
  if(pilot?.isValid)pilot.camera.clear();
}
function clean(){
  removePlate();
  if(cart?.isValid){
    cart.getComponent('minecraft:rideable').ejectRiders();
    cart.remove();
  }
  cart=undefined;
  driving=false;
}
function sample(tag){
  if(!pilot?.isValid||!cart?.isValid)return;
  const m=cart.getComponent('minecraft:movement');
  const input=pilot.inputInfo.getMovementVector();
  log(tag,Number(getCar(pilot)?.id===cart.id),cart.getProperty('aw:gear'),round(m.currentValue),
    ...point(cart.location),...point(cart.getVelocity()),round(input.x),round(input.y));
}
system.afterEvents.scriptEventReceive.subscribe(({sourceEntity:p,id,message})=>{
  if(!(p instanceof Player)||id!=='cg:lab')return;
  const [mode,...data]=message.trim().split(/ +/);
  if(mode==='start'){
    clean();
    pilot=p;
    world.gameRules.doMobSpawning=false;
    world.gameRules.sendCommandFeedback=false;
    p.teleport({x:.5,y:-60,z:.5},{rotation:{x:0,y:0}});
    p.setGameMode(GameMode.Survival);
    for(const command of ['time set noon','weather clear','gamerule dodaylightcycle false','gamerule doweathercycle false',
      'give @s aw:ratchet','hud @s reset'])p.runCommand(command);
    log('ready');
    return;
  }
  if(pilot?.id!==p.id)return;
  if(mode==='log'){
    for(let i=0;i<rows.length;i+=6)p.sendMessage('[cross] '+JSON.stringify(rows.slice(i,i+6)));
    rows.length=0;
    return;
  }
  if(mode==='clear'){clean();p.runCommand('hud @s reset');return;}
  if(mode==='plate'){
    const [x,y,z]=data.map(Number);
    if(![x,y,z].every(Number.isFinite)||Math.hypot(x,y,z)>.6)return;
    clean();
    p.runCommand('hud @s hide all');
    velocity={x,y,z};
    origin={x:.5,y:-39,z:.5};
    frame=0;
    plate=p.dimension.spawnEntity('aw:tachplate',origin);
    plate.setRotation({x:0,y:0});
    log('plate',...point(velocity));
    return;
  }
  if(mode==='road'){
    clean();
    p.teleport({x:.5,y:-60,z:.5},{rotation:{x:0,y:0}});
    for(const c of ['hud @s reset','fill -5 -61 -6 5 -61 66 gray_concrete',
      'fill -4 -61 -6 -4 -61 66 yellow_concrete','fill 4 -61 -6 4 -61 66 yellow_concrete',
      'fill -5 -60 62 5 -58 62 red_concrete'])p.runCommand(c);
    for(let z=4;z<62;z+=6)p.runCommand('fill -3 -61 '+z+' -3 -61 '+(z+2)+' white_concrete');
    log('road');
    return;
  }
  if(mode==='drive'){
    clean();
    p.teleport({x:.5,y:-60,z:.5},{rotation:{x:0,y:0}});
    cart=p.dimension.spawnEntity('aw:crossgear',{x:.5,y:-60,z:3.5});
    cart.setRotation({x:0,y:0});
    const m=cart.getComponent('minecraft:movement');
    log('init',...[m.currentValue,m.defaultValue,m.effectiveMin,m.effectiveMax].map(round));
    system.runTimeout(()=>{
      if(!cart?.isValid||!p.isValid)return;
      log('mount',cart.getComponent('minecraft:rideable').addRider(p));
      frame=0;
      driving=true;
    },6);
  }
  if(mode==='rear'&&cart?.isValid){
    const {x,y,z}=cart.location;
    p.camera.setCamera('minecraft:free',{location:{x,y:y+1.48,z:z-3.15},rotation:{x:16,y:0}});
  }
  if(mode==='side'&&cart?.isValid){
    const {x,y,z}=cart.location;
    p.camera.setCamera('minecraft:free',{location:{x:x-3,y:y+1.75,z:z+2.4},rotation:{x:15,y:-128.66}});
  }
  if(mode==='manual')p.camera.clear();
  if(mode==='once')sample('once');
  if(mode==='quit'){sample('end');driving=false;}
});
system.runInterval(()=>{
  if(!pilot?.isValid)return;
  if(driving&&cart?.isValid){
    if(frame++%2===0)sample('drive');
    if(frame>=640){sample('limit');driving=false;}
  }
  if(!plate?.isValid)return;
  if(frame++>=500){removePlate();return;}
  const {x,y,z}=plate.location;
  if(Math.hypot(x-origin.x,y-origin.y,z-origin.z)>15){
    plate.teleport(origin,{rotation:{x:0,y:0}});
  }
  const pos=plate.location;
  const previous=plate.getVelocity();
  plate.clearVelocity();
  if(velocity.x||velocity.y||velocity.z)plate.applyImpulse(velocity);
  pilot.camera.setCamera('minecraft:free',{location:{x:pos.x,y:pos.y,z:pos.z-4.4},rotation:{x:0,y:0}});
  if(frame<=5||frame%10===0)log('vector',frame,...point(pos),...point(previous),...point(plate.getVelocity()));
},1);
world.afterEvents.itemUse.subscribe(({source:p,itemStack:s})=>{
  if(p.id===pilot?.id&&s.typeId==='aw:ratchet')sample('use');
});
