import { GameMode, Player, system, world } from '@minecraft/server';
import './sidecars.js';

const names = ['base','plain','thin','edge','short','auto','auto_short','group','off','patch','renew','fleet'];
const pair = k => k==='plain'?['soft','mellow']:k==='thin'?['narrow','slim']:
  ['short','auto_short','renew'].includes(k)?['pulse','flare']:['pin','cap'];
const type = e => e?.isValid ? e.typeId.slice(6) : null;
const get = id => id ? world.getEntity(id) : undefined;
const riding = e => e?.isValid ? e.getComponent('minecraft:riding')?.entityRidingOn?.id??null : null;
const riders = e => e?.isValid ? e.getComponent('minecraft:rideable')?.getRiders().map(r=>r.id)??null : null;
const pos = e => e?.isValid ? [e.location.x,e.location.y,e.location.z].map(x=>Number(x.toFixed(2))) : null;
const info = e => e?.isValid ? [e.id,type(e),pos(e),riding(e)] : null;
const log = (...args) => console.warn('[car] '+JSON.stringify([system.currentTick,...args]));
const roster = () => JSON.parse(String(world.getDynamicProperty('aw:roster')??'{}'));
function watch(e,stage) {
  if (!e.isValid || !e.typeId.startsWith('aw:sc_')) return;
  const id=e.id;
  try { log(stage, info(e),riders(e)); }
  catch (error) { log('early',stage,id,String(error).split('\n')[0]); }
  if (stage==='load' && names.includes(type(e))) {
    for (const age of [1,5,20,39,41,70]) system.runTimeout(()=>{
      const cart=get(id);
      log('watch',id,age,riders(cart));
    },age);
  }
}
// Deliberately unsafe comparison. Only the lab's one-shot "race" command enables it.
function fillEarly(cart,delay) {
  try {
    const rail=cart.getComponent('minecraft:rideable');
    const found=rail.getRiders();
    const made=[];
    for(const kind of ['pin','cap']){
      if(found.some(e=>type(e)===kind))continue;
      const extra=cart.dimension.spawnEntity('aw:sc_'+kind,cart.location);
      const ok=rail.addRider(extra);
      made.push([extra.id,ok]);
      if(!ok) extra.remove();
    }
    log('race',type(cart),delay,found.map(e=>e.id),made,riders(cart));
  }catch(error){log('blocked',delay,String(error).split('\\n')[0]);}
}
world.afterEvents.entityLoad.subscribe(({entity:cart})=>{
  watch(cart,'load');
  if(!cart.isValid||!cart.typeId.startsWith('aw:sc_'))return;
  const delay=cart.getDynamicProperty('aw:race');
  if(typeof delay!=='number')return;
  cart.setDynamicProperty('aw:race',undefined);
  if (!delay)fillEarly(cart,0);
  else system.runTimeout(()=>fillEarly(cart,delay),delay);
});
world.afterEvents.entitySpawn.subscribe(e=>watch(e.entity,'spawn-'+e.cause));
world.afterEvents.worldLoad.subscribe(()=>{
  const n=Number(world.getDynamicProperty('aw:session')??0)+1;
  world.setDynamicProperty('aw:session',n);
  log('session',n);
});
world.afterEvents.playerSpawn.subscribe(e=>{
  if(e.initialSpawn)log('joined',world.getDynamicProperty('aw:session'));
});

function sample(stage) {
  const books=roster(),all=world.getDimension('overworld').getEntities().filter(e=>e.typeId.startsWith('aw:sc_'));
  const known=new Set();
  for (const k of names) {
    const row=books[k];
    if (!row) continue;
    for (const id of row) known.add(id);
    const [cart,...lamps]=row.map(get);
    const ids=riders(cart);
    log(stage,k,info(cart),ids,lamps.map(info),ids?.map(s=>info(get(s)))??[]);
  }
  log('count',stage,all.length,all.filter(e=>!known.has(e.id)).map(info));
}
function start(p) {
  if(world.getDynamicProperty('aw:roster')) {log('already');return;}
  world.gameRules.doMobSpawning=false;world.gameRules.sendCommandFeedback=false;
  for(const cmd of [
    'time set noon','gamerule dodaylightcycle false','weather clear','gamerule doweathercycle false',
    'hud @s hide all','fill -4 63 -4 23 63 21 smooth_stone','fill 16 63 -3 16 63 19 gray_concrete'
  ])p.runCommand(cmd);
  p.setGameMode(GameMode.Creative);
  p.teleport({x:9.5,y:64,z:14.5},{rotation:{x:8,y:180}});
  const d=p.dimension, book={};
  const add=(k,x,z)=>{
    const e=d.spawnEntity('aw:sc_'+k,{x,y:64,z});e.setRotation({x:0,y:0});return e;
  };
  for(const [i,k] of names.entries()) {
    const x=3+(i%4)*4,z=2+Math.floor(i/4)*4;
    p.runCommand('fill '+[x-1,63,z-1,x+1,63,z+1].join(' ')+' '+['cyan_concrete','orange_concrete','blue_concrete'][Math.floor(i/4)]);
    const car=add(k,x+0.5,z+0.5);
    book[k]=[car.id];
  }
  system.runTimeout(()=>{
    for(const k of names) {
      if (['auto','auto_short','patch','renew'].includes(k))continue;
      const cart=get(book[k][0]),seats=cart.getComponent('minecraft:rideable');
      for(const name of pair(k)) {
        const lamp=add(name,cart.location.x,cart.location.z);
        const ok=seats?.addRider(lamp);
        log('board',k,lamp.id,ok??null);
      }
    }
  },8);
  system.runTimeout(()=>{
    for(const k of names)book[k].push(...(riders(get(book[k][0]))??[]));
    world.setDynamicProperty('aw:roster',JSON.stringify(book));
    sample('built');
  },30);
}
function view(p,k) {
  const i=names.indexOf(k);
  if(i<0){
    p.runCommand('camera @s set minecraft:free pos 9.5 78 19.5 facing 9.5 64.4 6.5');return;
  }
  const x=3.5+(i%4)*4,z=2.5+Math.floor(i/4)*4;
  p.runCommand('camera @s set minecraft:free pos '+x+' 66.8 '+(z+3.3)+' facing '+x+' 64.9 '+z);
}
system.afterEvents.scriptEventReceive.subscribe(e=>{
  if(e.id!=='aw:sc'||!(e.sourceEntity instanceof Player))return;
  const p=e.sourceEntity,[op,k]=e.message.split(' ');
  if(op==='start')start(p);
  if(op==='view') {p.runCommand('hud @s hide all');view(p,k);}
  if(op==='check')sample('check');
  if(op==='race') {
    const book=roster();
    for(const [key,delay] of Object.entries({base:0,edge:1,group:5})) {
      get(book[key][0]).setDynamicProperty('aw:race',delay);
      log('armed',key,delay);
    }
  }
  if(op==='eject') {
    const book=roster();
    for(const key of ['off','patch']){
      const [cart,first,second]=book[key].map(get);
      if(!cart||!first||!second||riding(second)!==cart.id)continue;
      cart.getComponent('minecraft:rideable').ejectRider(second);
      log('eject',key,second.id);
    }
    system.runTimeout(()=>sample('parked'),12);
  }
  if(op==='clean') {p.runCommand('camera @s clear');p.runCommand('hud @s reset');}
});
