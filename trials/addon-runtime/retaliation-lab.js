import { GameMode, Player, system, world } from '@minecraft/server';

let player,trial,next,queue=[],serial=0;
const log=(...a)=>console.warn('[ret] '+JSON.stringify([system.currentTick,...a]));
function safe(fn) { try { return fn(); } catch { return undefined; } }
const xy=e=>e?.isValid?[e.location.x,e.location.y,e.location.z].map(x=>Number(x.toFixed(3))):null;
const hp=e=>e?.isValid?safe(()=>e.getComponent('minecraft:health').currentValue):null;
function tag(e) {
  if(!e)return 'none';
  if(!trial)return 'other';
  const id=safe(()=>e.id);
  if(!id)return 'expired';
  return trial.ids.get(id)??safe(()=>e.typeId)??'other';
}
const own=e=>tag(safe(()=>e.getComponent('minecraft:projectile').owner));
const line=(stage,...args)=>log(trial.n,system.currentTick-trial.born,stage,...args);
function sample(stage) {
  if(!trial)return;
  const {red,blue,green,bolt}=trial;
  line(stage,xy(red),xy(blue),xy(green),xy(bolt),[hp(red),hp(blue),hp(green),hp(bolt)],
    safe(()=>red.getProperty('aw:focus')),own(bolt));
}
function clear() {
  const t=trial; trial=undefined;
  if(t) for(const e of t.created) if(e?.isValid)e.remove();
}
function label(t,e,name) {
  t.created.push(e);
  t.ids.set(e.id,name);
  return e;
}
const arrow=k=>k==='fire'?'minecraft:fireball':k==='small'?'minecraft:small_fireball':'aw:ret_'+k;
function begin(k,mode='blue',park='flow') {
  clear();
  const d=player.dimension;
  const lift=park==='step'?1:park==='high'?2:0;
  for(const i of [0,1]) d.getBlock({x:-4,y:64+i,z:0})?.setType(i<lift?'minecraft:smooth_stone':'minecraft:air');
  const fresh=(type,x,z,y=64)=>d.spawnEntity('aw:ret_'+type,{x,y,z});
  const t=trial={n:++serial,born:system.currentTick,k,mode,park,ids:new Map(),created:[],
    launched:false,red:undefined,blue:undefined,green:undefined,bolt:undefined,touched:false,lastFocus:0};
  line('begin',k,mode,park);
  const blue=trial.blue=label(t,fresh(['ai','gun','swap'].includes(mode)?'gun_'+k:'blue',-3.5,0.5,64+lift),'blue');
  const green=trial.green=label(t,fresh('green',3.5,-5.5),'green');
  const red=trial.red=label(t,fresh('sentry',3.5,0.5),'red');
  blue.setRotation({x:0,y:-90});
  red.setRotation({x:0,y:90});
  green.setRotation({x:0,y:0});
  sample('start');
}
function fire(t) {
  t.launched=true;
  if(t.mode==='wait') return;
  const d=t.blue.dimension;
  const shot=t.bolt=label(t,d.spawnEntity(arrow(t.k),{x:-2.5,y:65.25,z:0.5}),'shot');
  const c=shot.getComponent('minecraft:projectile');
  if(['blue','gun','later'].includes(t.mode))c.owner=t.blue;
  if(t.mode==='green')c.owner=t.green;
  line('manual',tag(c.owner),xy(shot));
  if(t.mode==='gun')t.blue.triggerEvent('aw:rest');
  if(t.mode==='later') {
    system.run(()=>{
      if(trial!==t||!shot.isValid)return;
      c.owner=t.blue;c.shoot({x:0.62,y:0,z:0});
      line('delayed',own(shot));
    });
  }else{
    c.shoot({x:0.62,y:0,z:0});
    if(t.mode==='after') {c.owner=t.blue;line('after',own(shot));}
  }
}
world.afterEvents.entitySpawn.subscribe(e=>{
  const t=trial;
  if(!t||!['ai','swap'].includes(t.mode)||e.entity.typeId!==arrow(t.k))return;
  const shot=label(t,e.entity,'shot');
  if(!t.launched) {
    t.launched=true;
    t.bolt=shot;
    if(t.blue.isValid)t.blue.triggerEvent('aw:rest');
  }
  line('native',own(shot),xy(shot));
  if(t.mode==='swap'){
    shot.getComponent('minecraft:projectile').owner=t.green;
    line('swapped',own(shot));
  }
});
world.afterEvents.projectileHitEntity.subscribe(e=>{
  const t=trial;
  if(!t)return;
  const other=tag(safe(()=>e.getEntityHit().entity));
  line('contact',other,tag(e.source),tag(e.projectile),own(e.projectile),xy(e.projectile));
  if(other!=='red'||t.touched)return;
  t.touched=true;
  if(t.park==='park')system.run(()=>{
    if(trial!==t||!t.bolt?.isValid)return;
    t.bolt.teleport({x:3.5,y:65,z:5.5});
    t.bolt.getComponent('minecraft:projectile').shoot({x:0,y:0,z:0});
    line('parked',xy(t.bolt));
  });
});
world.afterEvents.entityHurt.subscribe(e=>{
  if(!trial||!trial.ids.has(e.hurtEntity.id))return;
  const d=e.damageSource;
  line('hurt',tag(e.hurtEntity),e.damage,d.cause,tag(d.damagingEntity),tag(d.damagingProjectile));
});
world.afterEvents.entityHitEntity.subscribe(e=>{
  if(trial&&tag(e.damagingEntity)==='red')line('melee',tag(e.hitEntity));
});
const matrix=[
 ['plain','wait'],['plain','blue'],['plain','none'],['plain','green'],
 ['plain','blue','park'],['old','blue','park'],['snow','blue','park'],['arrow','blue','park'],
 ['ball','blue','park'],['dart','blue'],['flake','blue'],['tip','blue'],['vanish','blue'],
 ['plain','ai'],['old','ai'],['snow','ai'],['arrow','ai'],['ball','ai'],['fire','ai'],['small','ai'],
 ['plain','none','park'],['plain','green','park'],['snow','none','park'],['snow','green','park'],
 ['arrow','none','park'],['arrow','green','park'],['ball','none','park'],['ball','green','park'],
 ['dart','ai'],['flake','ai'],['tip','ai'],['vanish','ai'],['ember','ai'],['emberless','blue']
];
const routeMatrix=[
  ['plain','ai','park'],['snow','ai','park'],['arrow','ai','park'],
  ['snow','blue'],['snow','gun'],['snow','after'],['snow','later'],['snow','swap'],
  ['plain','swap','park'],['arrow','swap'],['tip','gun'],['tip','blue'],['tip','none'],
  ['fire','ai','step'],['fire','ai','high'],['small','ai','step'],
  ['snow','ai'],['snow','blue'],['snow','ai'],['snow','blue'],
  ['old','gun','park'],['arrow','gun'],['ball','gun'],['plain','gun','park']
];
function tick() {
  if(!player?.isValid)return;
  if(!trial&&queue.length>0) {
    const [k,m,p]=queue.shift();
    begin(k,m,p);return;
  }
  if(!trial)return;
  const t=trial,age=system.currentTick-t.born;
  if(age===7&&!t.launched&&!['ai','swap'].includes(t.mode))fire(t);
  if(t.red?.isValid){
    const f=t.red.getProperty('aw:focus');
    if(f!==t.lastFocus){t.lastFocus=f;sample('acquired');}
  }
  if([8,15,20,25,30,40,60,80].includes(age))sample('at');
  if(age===100) {
    sample('end');
    if(next) {
      clear();
      if(!queue.length){next=false;log('done');}
    }
  }
}
system.runInterval(()=>{
  try{tick();}catch(e){
    log('fault',trial?.n,String(e).split('\n')[0]);clear();
  }
},1);

system.afterEvents.scriptEventReceive.subscribe(e=>{
  if(e.id!=='aw:ret'||!(e.sourceEntity instanceof Player))return;
  const p=e.sourceEntity;
  const [op,k,m,b]=e.message.split(' ');
  if(op==='start'){
    player=p;
    world.gameRules.doMobSpawning=false;world.gameRules.sendCommandFeedback=false;
    for(const cmd of [
      'gamerule mobgriefing false','gamerule dofiretick false','time set noon','gamerule dodaylightcycle false',
      'weather clear','gamerule doweathercycle false','hud @s hide all',
      'fill -16 63 -16 16 63 16 smooth_stone','fill -3 63 0 2 63 0 gray_concrete',
      'fill -4 63 -1 -4 63 1 cyan_concrete','fill 3 63 -1 3 63 1 red_concrete',
      'fill 2 63 -6 4 63 -6 lime_concrete','fill 2 63 5 4 63 5 orange_concrete',
      'fill 10 64 -5 10 67 5 stone','fill -16 64 -16 16 67 -16 stone',
      'fill -16 64 16 16 67 16 stone','fill -16 64 -15 -16 67 15 stone','fill 16 64 -15 16 67 15 stone'
    ])p.runCommand(cmd);
    p.setGameMode(GameMode.Creative);
    p.teleport({x:0.5,y:64,z:11.5},{rotation:{x:1,y:180}});
    p.runCommand('camera @s set minecraft:free pos 0 76 9 facing 0 64.9 0');
    log('ready');return;
  }
  if(player?.id!==p.id)return;
  if(op==='suite'||op==='routes') {
    clear();queue=(op==='routes'?routeMatrix:matrix).slice(Number(k??0));next=true;
  }else if(op==='put') {
    next=false;queue=[];begin(k,m,b);
  }else if(op==='stop'){queue=[];next=false;clear();}
  else if(op==='view')p.runCommand('camera @s set minecraft:free pos 0 70 8 facing 0 64.9 0.5');
  else if(op==='wide')p.runCommand('camera @s set minecraft:free pos 0 76 9 facing 0 64.9 0');
  else if(op==='check')sample('check');
});
