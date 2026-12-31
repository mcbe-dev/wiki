import {system,world,Player} from '@minecraft/server';

// One shared, empty 5x5x5 stage reserved in an isolated flat test world.
const cells=Array.from({length:125},(_,i)=>({x:i%5,y:Math.floor(i/25),z:Math.floor(i/5)%5}));
const at=(a,b)=>({x:a.x+b.x,y:a.y+b.y,z:a.z+b.z});
const stage={x:0,y:280,z:0},air='minecraft:air';
const palette=new Set(['air','stone','gold_block','diamond_block','emerald_block','iron_block','lapis_block','red_concrete','white_concrete','black_concrete'].map(x=>'minecraft:'+x));
let last=cells.map(()=>air);
system.afterEvents.scriptEventReceive.subscribe(e=>{
 const p=e.sourceEntity;
 if(e.id!=='region:show'||!(p instanceof Player)||p.dimension.id!=='minecraft:overworld')return;
 const d=p.dimension;
 const clear=e.message==='clear';
 const args=e.message.trim().split(/\s+/);
 if(!clear&&(args.length!==3||!args.every(v=>/^-?\d{1,8}$/.test(v))))return p.sendMessage('Use x y z or clear');
 const [x,y,z]=args.map(Number);
 if(!clear&&x<=4&&x>=-4&&y<=284&&y>=276&&z<=4&&z>=-4)return p.sendMessage('Source overlaps stage');
 try{
  const targets=cells.map(c=>d.getBlock(at(stage,c)));
  if(targets.some((b,i)=>!b||b.typeId!==last[i]))return p.sendMessage('Stage unavailable or changed');
  const next=cells.map(c=>{
    if(clear)return air;
    const b=d.getBlock(at({x,y,z},c));
    if(!b)throw Error('Source unavailable');
    return palette.has(b.typeId)?b.typeId:air;
  });
  let changes=0;
  for(let i=0;i<125;i++){
   if(next[i]===last[i])continue;
   targets[i].setType(next[i]);
   last[i]=next[i];
   changes++;
  }
  p.sendMessage('Region '+JSON.stringify([e.message,next.filter(v=>v!==air).length,changes]));
 }catch{p.sendMessage('Read or write failed. Check loaded chunks and height.');}
});
