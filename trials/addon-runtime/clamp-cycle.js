import { BlockPermutation, GameMode, Player, system, world } from '@minecraft/server';
import { onRepair, supports } from './clamp.js';

const cases=['free1','keep1','pin1','free2','keep2','pin2','chain1','chain2','chain3','head1'];
const heights=[0.02,0.024,0.025,0.029,0.03,0.031,0.0312,0.03125,0.0313,0.032,0.035,0.039,0.04,0.049,0.05];
const axes=[[4,1,0],[5,-1,0],[2,0,1],[3,0,-1]];
const wait=t=>new Promise(resolve=>system.runTimeout(()=>resolve(undefined),t));
const xyz=p=>[p.x,p.y,p.z].map(n=>Number(n.toFixed(5)));
let active=false,rows=[],name='',d,start=0,prepared=false;
const log=(...args)=>console.warn('[cycle] '+JSON.stringify([system.currentTick,name,...args]));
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
  log('piston',row.key,isExpanding,piston.getAttachedBlocksLocations().map(xyz),
    supports(block,piston,isExpanding).map(xyz),pos(row));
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
async function test(axis,high){
  reset();
  const [face,dx,dz]=axis;
  const spec=high?heights:cases;
  for(const [i,key] of spec.entries()){
    const lane=(i-Math.floor(spec.length/2))*3;
    const at=x=>({x:dx?x*dx:lane,y:64,z:dz?x*dz:lane});
    const dist=high?1:Number(String(key).slice(-1));
    const below=at(dist);
    const home={x:below.x+0.5,y:65+(high?Number(key):0),z:below.z+0.5};
    d.getBlock(at(0)).setPermutation(BlockPermutation.resolve('minecraft:sticky_piston',{facing_direction:face}));
    if(key!=='head1')d.getBlock(at(1)).setType('minecraft:stone');
    if(String(key).startsWith('chain'))d.getBlock(at(2)).setType('minecraft:stone');
    d.getBlock(home).setType('aw:frame');
    const type=high||String(key).startsWith('free')?'free':String(key).startsWith('pin')?'pin':'keep';
    rows.push({at,home,key,type:'aw:cl_'+type});
  }
  await wait(5);
  for(const r of rows){
    r.actor=d.spawnEntity(r.type,r.home);
    r.id=r.actor.id;
  }
  await wait(8);
  prepared=true;
  for(let n=0;n<(high?1:4);n++){
    name=(high?'height':'axis')+face+'-'+n;
    start=system.currentTick;
    log('layout',spec,dx,dz);
    sample();
    power(n%2===0);
    for(let i=1;i<=12;i++){await wait(1);sample();}
    await wait(8);
    sample();
  }
  prepared=false;
}
system.afterEvents.scriptEventReceive.subscribe(async ({id,sourceEntity:p})=>{
  if(active||id!=='aw:cycle'||!(p instanceof Player))return;
  active=true;d=p.dimension;
  try{
    p.setGameMode(GameMode.Creative);
    p.teleport({x:5.5,y:64,z:5.5});
    world.gameRules.doMobSpawning=false;
    for(const axis of axes)await test(axis,false);
    await test(axes[0],true);
    reset();log('done');
  }catch(e){log('error',String(e));}
  finally{active=false;}
});
