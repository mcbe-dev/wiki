import { GameMode, ItemStack, Player, system, world } from '@minecraft/server';
import './quiver.js';

const plan = ['plain','list','fallback','swap','fire','gate','meter'];
let player, trial, queue = [], auto = false, serial = 0;
const print = (...a) => console.warn('[mag] '+JSON.stringify([system.currentTick,...a]));
const line = (event,...a) => print(trial.n,system.currentTick-trial.born,event,...a);
const box = e => e.getComponent('minecraft:inventory')?.container;
function count(e) {
  const b = box(e);
  if (!b) return null;
  const slots = [];
  for (let i=0;i<b.size;i++) {
    const item = b.getItem(i);
    if (item) slots.push([i,item.typeId.slice(10),item.amount]);
  }
  return slots;
}
function poke(e,i,k,n) {
  const b=box(e);
  if (b) b.setItem(i,n ? new ItemStack('minecraft:'+k,n) : undefined);
}
function health(e) {
  return e?.isValid ? e.getComponent('minecraft:health').currentValue : null;
}
const xyz=e=>e?.isValid?[e.location.x,e.location.y,e.location.z].map(x=>Number(x.toFixed(2))):null;
function sample(event) {
  const {gun,mark}=trial;
  line(event,count(gun),health(mark),xyz(gun),xyz(mark),gun.getComponent('minecraft:variant')?.value??null);
}
function clear() {
  const t=trial;
  trial=undefined;
  if (t) for (const e of t.entities) if (e.isValid) e.remove();
}
function wall(up) {
  player.runCommand('fill 0 64 -1 0 67 1 '+(up?'stone':'air'));
  if (trial) line('wall',up);
}
function begin(k,mode='sweep') {
  clear();
  const d=player.dimension;
  const t=trial={n:++serial,k,mode,born:system.currentTick,entities:[],gun:undefined,gun2:undefined,mark:undefined,shots:0,hits:0};
  line('begin',k,mode);
  wall(mode==='block');
  const spawn=(key,x,z,r)=>{
    const e=d.spawnEntity('aw:q_'+key,{x,y:64,z});
    t.entities.push(e);
    e.setRotation({x:0,y:r});
    return e;
  };
  t.gun=spawn(k,-3.5,0.5,-90);
  if (mode!=='alone') t.mark=spawn('mark',3.5,0.5,90);
  if (mode==='double') {
    t.gun2=spawn(k,-3.5,-3.5,-90);
    poke(t.gun2,26,'arrow',1);
  }
  if (mode==='sweep') poke(t.gun,12,'stick',7);
  if (mode==='last') poke(t.gun,26,'arrow',1);
  if (['full','block','alone','double','pull'].includes(mode)) {
    poke(t.gun,0,'stick',7);poke(t.gun,5,'arrow',2);poke(t.gun,26,'arrow',1);
  }
  sample('start');
}
function edit(i,n) {
  poke(trial.gun,i,'arrow',n);sample('edit');
}
function role(e) {
  if (!e) return 'none';
  if (e.id===trial.gun?.id) return 'gun';
  if (e.id===trial.gun2?.id) return 'gun2';
  if (e.id===trial.mark?.id) return 'mark';
  return 'other';
}
world.afterEvents.entitySpawn.subscribe(({entity:e,cause})=>{
  if (!trial||!e.isValid||!['minecraft:arrow','minecraft:snowball'].includes(e.typeId))return;
  trial.entities.push(e);
  const who=e.getComponent('minecraft:projectile')?.owner;
  line('spawn',++trial.shots,e.typeId.slice(10),role(who),who?.isValid?count(who):null,cause,xyz(e));
});
world.afterEvents.projectileHitEntity.subscribe(e=>{
  if (!trial)return;
  line('hit',++trial.hits,role(e.source),role(e.getEntityHit().entity));
});
world.afterEvents.entityHurt.subscribe(e=>{
  if (!trial || role(e.hurtEntity)!=='mark')return;
  line('hurt',role(e.damageSource.damagingEntity),e.damage,e.damageSource.cause,health(e.hurtEntity));
});

function tick() {
  if (!player?.isValid)return;
  if (!trial && queue.length) {begin(...queue.shift());return;}
  const t=trial;
  if (!t)return;
  const age=system.currentTick-t.born;
  if (t.mode==='sweep') {
    if (age===56)edit(26,1);
    if (age===138)edit(26,0);
    if (age===198)edit(0,2);
    if (age===285)edit(5,1);
    if ([25,55,57,60,104,137,139,142,197,199,202,255,284,310,355].includes(age))sample('at');
  } else {
    if (age===60 && t.mode==='block')wall(false);
    if (age===16 && t.mode==='pull'){edit(5,0);edit(26,0);}
    if ([7,15,17,25,40,59,70,101,138].includes(age))sample('at');
  }
  if (age===(t.mode==='sweep'?360:150)) {
    sample('end');
    line('doneCase',t.shots,t.hits,t.gun2?count(t.gun2):null);
    if(auto){clear();if(!queue.length){print('done');auto=false;}}
  }
}
system.runInterval(()=>{
  try { tick(); }
  catch (e) {print('fault',trial?.n,String(e).split('\n')[0]);clear();}
},1);
system.afterEvents.scriptEventReceive.subscribe(e=>{
  if (e.id!=='aw:mag'||!(e.sourceEntity instanceof Player))return;
  const p=e.sourceEntity;
  const [op,k,m]=e.message.split(' ');
  if (op==='start'){
    player=p;
    world.gameRules.doMobSpawning=false;
    world.gameRules.sendCommandFeedback=false;
    for(const cmd of [
      'time set noon','gamerule dodaylightcycle false','weather clear','gamerule doweathercycle false',
      'hud @s hide all','fill -16 63 -16 16 63 16 smooth_stone',
      'fill -3 63 0 2 63 0 gray_concrete','fill -4 63 -1 -4 63 1 cyan_concrete','fill 3 63 -1 3 63 1 red_concrete',
      'fill 8 64 -5 8 68 5 stone','fill -8 64 -7 8 68 -7 stone'
    ])p.runCommand(cmd);
    p.setGameMode(GameMode.Creative);
    p.teleport({x:0.5,y:64,z:11.5},{rotation:{x:1,y:180}});
    p.runCommand('camera @s set minecraft:free pos 0 68 8 facing 0 65 0.5');
    print('ready');return;
  }
  if(player?.id!==p.id)return;
  if (op==='suite'||op==='edges'){
    clear();auto=true;
    queue=op==='suite'?plan.slice(Number(k??0)).map(v=>[v,'sweep']):[
      ...['full','last','alone','block','pull','double','manual'].map(a=>['meter',a]),
      ['fire','pull'],['gate','pull'],['list','pull'],['plain','last'],['list','manual'],['plain','manual'],['fire','last']
    ];
  }
  if (op==='put'){auto=false;queue=[];begin(k,m??'manual');}
  if (op==='load')edit(Number(k),Number(m));
  if (op==='check')sample('check');
  if (op==='stop'){clear();auto=false;queue=[];}
});
