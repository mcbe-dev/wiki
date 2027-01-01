import { BlockPermutation, GameMode, Player, system, world } from '@minecraft/server';
import { onRepair } from './clamp.js';

const cases=['none','first','pin','gone','now','next','two','six','keep','missing','far','dead'];
const heights=[0,0.001,0.005,0.009,0.01,0.011,0.02,0.05,0.1,0.125,0.2,0.25,0.375,0.49,0.5];
const axes=[[4,1,0],[5,-1,0],[2,0,1],[3,0,-1]];
const wait=t=>new Promise(resolve=>system.runTimeout(()=>resolve(undefined),t));
const xyz=p=>[p.x,p.y,p.z].map(n=>Number(n.toFixed(5)));
let active=false,rows=[],name='',d,start=0,prepared=false;
const log=(...args)=>console.warn('[clock] '+JSON.stringify([system.currentTick,name,...args]));
function pos(row){
  const a=row.actor;
  if(!a?.isValid)return null;
  return [...xyz(a.location),a.getProperty('aw:inside')?1:0];
}
function sample(){
  const first=rows[0];
  log('snapshot',system.currentTick-start,rows.map(pos),[1,2].map(x=>d.getBlock(first.at(x)).typeId.slice(10)));
}
onRepair((entity,delay,status)=>{
  const row=rows.find(r=>r.id===entity.id);
  if(row)log('guard',row.key,delay,status,pos(row));
});
world.afterEvents.pistonActivate.subscribe(({block,piston,isExpanding})=>{
  if(!prepared)return;
  const row=rows.find(r=>r.at(0).x===block.x&&r.at(0).z===block.z&&block.y===64);
  if(!row)return;
  const k=row.key;
  const attached=piston.getAttachedBlocksLocations().map(xyz);
  log('piston',k,isExpanding,attached,pos(row));
  if(k==='missing')d.getBlock(row.home).setType('minecraft:air');
  if(k==='far')row.actor.teleport({...row.home,y:69});
  if(k==='dead')row.actor.remove();
  const delay=({now:0,next:1,two:2,six:6})[k];
  if(typeof delay!=='number')return;
  const put=()=>{
    const before=pos(row);
    row.actor.teleport(row.home,{keepVelocity:false});
    log('single',k,delay,before,pos(row));
  };
  if(delay===0)put();
  else system.runTimeout(put,delay);
});

function reset(){
  prepared=false;
  for(const r of rows)if(r.actor?.isValid)r.actor.remove();
  rows=[];
  d.runCommand('fill -24 64 -24 24 70 24 air');
  d.runCommand('fill -24 63 -24 24 63 24 smooth_stone');
}
function power(on){
  for(const r of rows)d.getBlock(r.at(-1)).setType(on?'minecraft:redstone_block':'minecraft:air');
}
async function test(axis,pull,rise){
  reset();
  const [face,dx,dz]=axis;
  name=(rise?'height':'axis')+face+(pull?'-pull':'-push');
  const spec=rise?heights:cases;
  const dist=pull?2:1;
  for(const [i,key] of spec.entries()){
    const lane=(i-Math.floor(spec.length/2))*3;
    const at=x=>({x:dx?x*dx:lane,y:64,z:dz?x*dz:lane});
    const below=at(dist);
    const home={x:below.x+0.5,y:65+(rise?Number(key):0),z:below.z+0.5};
    d.getBlock(at(0)).setPermutation(BlockPermutation.resolve('minecraft:sticky_piston',{facing_direction:face}));
    d.getBlock(at(1)).setType('minecraft:stone');
    d.getBlock(home).setType('aw:frame');
    const actor=['first','pin','gone'].includes(String(key))?key:
      ['keep','missing','far','dead'].includes(String(key))?'keep':'free';
    rows.push({at,home,key,type:'aw:cl_'+actor});
  }
  await wait(5);
  if(pull){power(true);await wait(14);}
  for(const r of rows){
    r.actor=d.spawnEntity(r.type,r.home);
    r.id=r.actor.id;
  }
  await wait(8);
  prepared=true;
  start=system.currentTick;
  log('layout',spec,dx,dz);
  sample();
  power(!pull);
  for(let i=1;i<=12;i++){await wait(1);sample();}
  await wait(8);
  sample();
  prepared=false;
}
system.afterEvents.scriptEventReceive.subscribe(async ({id,sourceEntity:p})=>{
  if(active||id!=='aw:timing'||!(p instanceof Player))return;
  active=true;d=p.dimension;
  try{
    p.setGameMode(GameMode.Creative);
    p.teleport({x:5.5,y:64,z:5.5});
    world.gameRules.doMobSpawning=false;
    for(const axis of axes)for(const pull of [false,true])await test(axis,pull,false);
    for(const pull of [false,true])await test(axes[0],pull,true);
    reset();log('done');
  }catch(e){log('error',String(e));}
  finally{active=false;}
});
