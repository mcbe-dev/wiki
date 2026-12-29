import { BlockPermutation, GameMode, Player, system, world } from '@minecraft/server';
import { onRepair } from './clamp.js';

const cases=['first','pin','thin','body','solid','shell','bare','legacy','heavy','lock','free','keep','lose','gone','cargo'];
const v=(x,y,z)=>({x,y,z});
const vec=p=>[p.x,p.y,p.z].map(n=>Number(n.toFixed(5)));
const wait=t=>new Promise(resolve=>system.runTimeout(()=>resolve(undefined),t));
const suite=['plain','frame','window','mid','edge','sink','slime','sticky','head','direct'];
let d,busy=false,stage='',zero=0,lanes=[];
const log=(...args)=>console.warn('[clamp] '+JSON.stringify([system.currentTick,stage,...args]));
const lane=e=>lanes.find(l=>l.id===e?.id);
const point=l=>l.e?.isValid?[...vec(l.e.location),l.e.getProperty('aw:inside')?1:0]:null;
const line=l=>[1,2].map(x=>d.getBlock(v(x,64,l.z)).typeId.slice(10));
world.afterEvents.dataDrivenEntityTrigger.subscribe(({entity,eventId})=>{
  if(eventId!=='aw:in'&&eventId!=='aw:out')return;
  const l=lane(entity);
  if(l)log('sense',l.k,eventId.slice(3),point(l));
});
world.afterEvents.pistonActivate.subscribe(({block,piston,isExpanding})=>{
  const l=lanes.find(l=>l.z===block.z && block.x===0 && block.y===64);
  if(l)log('event',l.k,isExpanding,piston.state,piston.getAttachedBlocksLocations().map(vec),line(l),point(l));
});
onRepair((actor,delay,status)=>{
  const l=lane(actor);
  if(l)log('repair',l.k,delay,status,point(l));
});
function survey(when){
  log('snapshot',when,system.currentTick-zero,lanes.map(point),line(lanes[0]));
}
function clean(){
  lanes=[];
  for(const e of d.getEntities({families:['aw_marker'],location:v(1,65,0),maxDistance:32}))e.remove();
  d.runCommand('fill -4 64 -24 7 68 24 air');
  d.runCommand('fill -4 63 -24 7 63 24 white_glazed_terracotta');
}
function power(on) {
  for(const l of lanes)d.getBlock(v(-1,64,l.z)).setType(on?'minecraft:redstone_block':'minecraft:air');
}
async function run(test,pull,view=false) {
  stage='setup';
  clean();
  const contact=['head','direct'].includes(test);
  const x=test==='direct'||pull?2:1;
  const h=contact?64:test==='mid'?65.5:test==='sink'?64.99:65;
  const shift=test==='edge'?(pull?-0.49:0.49):0;
  const block=test==='window'?'aw:window':
    ['frame','mid','edge','sink','sticky'].includes(test)?'aw:frame':null;
  const rock=['slime','sticky'].includes(test)?'minecraft:slime':'minecraft:stone';
  const kinds=view?['pin','lock','free','keep','lose']:cases;
  for(const [i,k] of kinds.entries()){
    const z=(i-Math.floor(kinds.length/2))*(view?2:3);
    d.getBlock(v(0,64,z)).setPermutation(BlockPermutation.resolve('minecraft:sticky_piston',{facing_direction:4}));
    if(test!=='head')d.getBlock(v(1,64,z)).setType(rock);
    if(block)d.getBlock(v(x,65,z)).setType(block);
    lanes.push({k,z,start:v(x+0.5+shift,h,z+0.5)});
  }
  await wait(5);
  if(pull){power(true);await wait(14);}
  stage=test+(pull?'-pull':'-push')+(view?'-view':'');
  for(const l of lanes){
    l.e=d.spawnEntity('aw:cl_'+l.k,l.start);
    l.id=l.e.id;
    l.e.setRotation({x:0,y:0});
  }
  log('build',kinds,vec(lanes[0].start),block,line(lanes[0]));
  await wait(8);
  zero=system.currentTick;
  survey('start');
  if(view){log('hold');return;}
  power(!pull);
  for(let i=1;i<=12;i++){await wait(1);survey('step');}
  await wait(8);
  survey('end');
  stage='reset';
}
async function begin(p,op,name){
  if(busy)return;
  busy=true;
  d=p.dimension;
  try{
    if(op==='all'||op==='view'){
      p.setGameMode(GameMode.Creative);
      world.gameRules.doMobSpawning=false;
      world.gameRules.sendCommandFeedback=false;
      for(const cmd of ['time set noon','weather clear','gamerule dodaylightcycle false',
        'gamerule doweathercycle false','hud @s hide all'])p.runCommand(cmd);
      p.teleport(v(-3.5,64,0.5));
      if(op==='view'){
        await run(name??'frame',false,true);
        p.runCommand('camera @s set minecraft:free pos 10.5 70 0.5 facing 1 65 0.5');
      }else{
        for(const k of suite){
          await run(k,false);
          if(!['head','direct','sticky'].includes(k))await run(k,true);
        }
        clean();log('done');
      }
    }
    if(op==='on'||op==='off'){
      stage='view-'+op;
      zero=system.currentTick;
      survey('start');power(op==='on');
      for(let i=1;i<=12;i++){await wait(1);survey('step');}
      await wait(8);survey('end');
    }
    if(op==='look'){
      const l=lanes.find(l=>l.k===name);
      if(l)p.runCommand('camera @s set minecraft:free pos 4.5 67 '+(l.z+4.2)+' facing 1.5 65 '+(l.z+0.5));
    }
    if(op==='clean'){
      p.runCommand('camera @s clear');
      p.runCommand('hud @s reset');
    }
  } catch(e){log('error',String(e));}
  finally{busy=false;}
}
system.afterEvents.scriptEventReceive.subscribe(({id,sourceEntity:p,message})=>{
  if(id!=='aw:clamp'||!(p instanceof Player))return;
  const [op,k]=message.split(' ');
  begin(p,op,k);
});
