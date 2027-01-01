import {ItemStack,system,world} from "@minecraft/server";
import dictionary from "./dictionary.js";
import {frame,open,press,read,readRanks,submit} from "./app.js";
import {actions,buttonBase,dragBase,dragCells,slots} from "./layout.js";
import {cross,heading,stale,touch} from "./swipe.js";
import {translator} from "./translate.js";

const launcher="pocket2048:console",label="pocket2048:label",drag="pocket2048:drag",box="pocket2048:screen";
const internal=[label,drag],dragStock=32;
const screenTitle="§b§p§2§0§4§8";
const saveKey="pocket2048:save",rankKey="pocket2048:ranks";
const stock=32;
const queueLimit=4;
const sessions=new Map(),owed=new Map();
let ranks;

const bag=entity=>entity.getComponent("minecraft:inventory")?.container;
const slotsOf=container=>Array.from({length:container.size},(_,i)=>container.getSlot(i));
const consoles=slot=>slot.hasItem() && slot.typeId===launcher ? slot.amount : 0;
const census=container=>slotsOf(container).map(consoles);
const alive=entity=>entity.isValid && entity.getComponent("minecraft:health")?.currentValue>0;
function inHand(player) {
  const item=bag(player)?.getItem(player.selectedSlotIndex);
  return item?.typeId===launcher ? item : null;
}
function spot(player) {
  const eye=player.getHeadLocation(),view=player.getViewDirection();
  return {x:eye.x+view.x*1.2,y:eye.y+view.y*1.2-.4,z:eye.z+view.z*1.2};
}
function take(player,count,before=[]) {
  const container=bag(player);
  slotsOf(container).forEach((slot,i)=>{
    const extra=Math.min(count,consoles(slot)-(before[i] ?? 0));
    if(extra<=0) return;
    count-=extra;
    if(slot.amount===extra) container.setItem(i);
    else slot.amount-=extra;
  });
  return count;
}
function owe(id,count) {
  if(count) owed.set(id,count);
  else owed.delete(id);
}
const cursorOf=player=>player.getComponent("minecraft:cursor_inventory");
function purge(player) {
  const container=bag(player),cursor=cursorOf(player);
  slotsOf(container).forEach((slot,i)=>{ if(slot.hasItem() && internal.includes(slot.typeId)) container.setItem(i); });
  if(!sessions.get(player.id)?.opened && internal.includes(cursor?.item?.typeId)) cursor.clear();
}

function write(container,slot,value) {
  if(value===null) return container.setItem(slot);
  const item=new ItemStack(label);
  item.nameTag=value;
  container.setItem(slot,item);
}
function paint(session) {
  const container=bag(session.box),next=frame(session.app,Date.now());
  for(const [slot,value] of Object.entries(next)) {
    if(session.shown[slot]===value) continue;
    session.shown[slot]=value;
    write(container,Number(slot),value);
    session.painted=system.currentTick;
  }
}
// Wiki rule COL-51: a factory inside a factory-created control stays empty until a slot of the container changes.
function pulse(session) {
  write(bag(session.box),slots.pulse,String(system.currentTick%1000));
}
// A player without the resource pack sees a plain chest and can put items into it.
function giveBack({box,player,shown}) {
  const container=bag(box);
  slotsOf(container).forEach((slot,i)=>{
    if(!slot.hasItem() || internal.includes(slot.typeId)) return;
    const item=slot.getItem(),own=i>=buttonBase && i<dragBase && item.typeId===launcher ? Math.min(stock,item.amount) : 0;
    if(own===item.amount) return;
    if(own) slot.amount=own;
    else {
      container.setItem(i);
      delete shown[i];
    }
    item.amount-=own;
    const rest=bag(player).addItem(item);
    if(rest) player.dimension.spawnItem(rest,player.location);
  });
}
function clicks(session) {
  const container=bag(session.box),pressed=[];
  actions.forEach((id,i)=>{
    const left=consoles(container.getSlot(buttonBase+i));
    if(left===stock) return;
    for(let n=left;n<stock;n++) pressed.push(id);
    container.setItem(buttonBase+i,session.key);
  });
  return pressed;
}
function collect(session) {
  const {player}=session,pressed=clicks(session);
  if(pressed.length) owe(player.id,(owed.get(player.id) ?? 0)+take(player,pressed.length,session.held));
  return pressed;
}
// A press swaps the cursor stack with a cell only when their names differ, and a drag then leaves one item in every cell it enters.
function deal(session) {
  const container=bag(session.box),item=new ItemStack(drag,dragStock);
  session.tag=cursorOf(session.player)?.item?.nameTag==="a" ? "b" : "a";
  item.nameTag=session.tag;
  for(let i=0;i<dragCells;i++) container.setItem(dragBase+i,item);
  session.amounts=Array(dragCells).fill(dragStock);
  session.trail=null;
}
function swiped(session) {
  const container=bag(session.box),now=system.currentTick,entered=[];
  for(let i=0;i<dragCells;i++) {
    const item=container.getItem(dragBase+i),amount=item?.amount ?? 0;
    if(item && item.nameTag!==session.tag) session.trail??=touch(i,now);
    else if(amount!==session.amounts[i]) {
      session.amounts[i]=amount;
      entered.push(i);
    }
  }
  if(!session.trail) {
    if(!entered.length) return null;
    session.app.hint=false;
    deal(session);
    return null;
  }
  if(entered.length) cross(session.trail,entered,now);
  const dir=heading(session.trail,now);
  if(dir || stale(session.trail,now)) deal(session);
  return dir;
}
function save(session) {
  const {player,app}=session;
  if(player.isValid) player.setDynamicProperty(saveKey,JSON.stringify(app.data));
  if(app.ranked) {
    app.ranked=false;
    world.setDynamicProperty(rankKey,JSON.stringify(ranks));
  }
}

const tune=[0,0,2,4,7,9,12,14,16,19,21,24,26,28,31,33,36,38];
function sound(player,event) {
  const [,merge]=event.match(/^merge(\d+)$/) ?? [];
  if(merge) return player.playSound("note.chime",{volume:.35,pitch:.6*2**(tune[merge]/24)});
  const [id,volume,pitch]={
    slide:["random.click",.12,1.6],blocked:["note.bass",.2,.8],raise:["random.orb",.4,1.2],win:["random.levelup",.6,1],
    over:["note.bass",.5,.6],undo:["random.pop",.4,.8],new:["random.pop",.4,1.2]
  }[event];
  player.playSound(id,{volume,pitch});
}

function start(player,held) {
  const at=spot(player),{min,max}=player.dimension.heightRange;
  if(at.y<min || at.y>=max) return null;
  const entity=player.dimension.spawnEntity(box,at);
  entity.nameTag=screenTitle;
  const t=translator(dictionary,player.clientSystemInfo.locale),owner={id:player.id,name:player.name};
  const app=open(read(player.getDynamicProperty(saveKey)),t,ranks,owner,Date.now());
  const key=held.clone();
  key.amount=stock;
  const session={player,owner,box:entity,key,app,shown:{},queue:[],opened:false,held:[]};
  sessions.set(player.id,session);
  clicks(session);
  paint(session);
  session.held=census(bag(player));
  return session;
}
function stop(id) {
  const session=sessions.get(id);
  if(!session) return;
  sessions.delete(id);
  if(session.opened) { submit(session.app); save(session); }
  if(!alive(session.box)) return;
  try {
    if(session.player.isValid) {
      giveBack(session);
      collect(session);
    } else owe(id,(owed.get(id) ?? 0)+clicks(session).length);
  } finally {
    session.box.remove();
  }
}
function update(player) {
  let session=sessions.get(player.id);
  if(owed.has(player.id)) owe(player.id,take(player,owed.get(player.id)));
  const held=inHand(player);
  if(!held || !alive(player)) return stop(player.id);
  if(session && (!alive(session.box) || session.box.dimension.id!==player.dimension.id || !held.isStackableWith(session.key))) {
    stop(player.id);
    session=null;
  }
  session??=start(player,held);
  if(!session) return;
  session.box.tryTeleport(spot(player));
  if(session.opened) giveBack(session);
  const pressed=collect(session);
  session.held=census(bag(player));
  if(!session.opened) return;
  const dir=swiped(session);
  if(dir && session.app.view==="play") pressed.push(dir);
  session.queue=[...session.queue,...pressed].slice(0,queueLimit);
  const id=session.queue.shift();
  if(id) {
    for(const event of press(session.app,id,Date.now())) if(session.app.data.sound) sound(player,event);
    save(session);
  }
  const now=system.currentTick;
  if(id || now%10===0) paint(session);
  if(session.painted!==now && (now-session.painted===1 || now-session.openedAt<=6 || now%10===0)) pulse(session);
}

world.afterEvents.worldLoad.subscribe(()=>{
  ranks=readRanks(world.getDynamicProperty(rankKey));
  system.runInterval(()=>{
    for(const player of world.getAllPlayers()) {
      try {
        update(player);
        if(system.currentTick%20===0) purge(player);
      } catch(error) {
        console.warn("Pocket 2048",String(error),error.stack);
        stop(player.id);
      }
    }
  },1);
});
world.afterEvents.entityLoad.subscribe(({entity})=>{
  if(entity.isValid && entity.typeId===box && ![...sessions.values()].some(s=>s.box.id===entity.id)) entity.remove();
});
world.afterEvents.entitySpawn.subscribe(({entity})=>{
  if(!entity.isValid || entity.typeId!=="minecraft:item") return;
  if(internal.includes(entity.getComponent("minecraft:item")?.itemStack.typeId)) entity.remove();
});
// Killing the box with a command drops the console stacks of its button slots.
function clearDrops(dimension,location) {
  for(const entity of dimension.getEntities({type:"minecraft:item",location,maxDistance:3})) {
    const item=entity.getComponent("minecraft:item")?.itemStack;
    if(item?.typeId===launcher && item.amount>=stock-queueLimit) entity.remove();
  }
}
world.afterEvents.entityDie.subscribe(({deadEntity})=>{
  const {dimension,location}=deadEntity;
  clearDrops(dimension,location);
  system.run(()=>clearDrops(dimension,location));
},{entityTypes:[box]});
world.beforeEvents.playerInteractWithEntity.subscribe(event=>{
  if(event.target.typeId!==box) return;
  const session=sessions.get(event.player.id);
  if(session?.box.id!==event.target.id) { event.cancel=true; return; }
  if(session.held[event.player.selectedSlotIndex]<64-queueLimit) return;
  event.cancel=true;
  system.run(()=>event.player.sendMessage(session.app.t("stack")));
});
world.afterEvents.entityContainerOpened.subscribe(({entity,openSource})=>{
  const session=sessions.get(openSource.entity?.id);
  if(session?.box.id!==entity.id) return;
  session.opened=true;
  session.openedAt=system.currentTick;
  deal(session);
  session.app=open(session.app.data,translator(dictionary,session.player.clientSystemInfo.locale),ranks,session.owner,Date.now());
  paint(session);
});
world.afterEvents.entityContainerClosed.subscribe(({entity,closeSource})=>{
  const session=sessions.get(closeSource.entity?.id);
  if(!session || !entity.isValid || session.box.id!==entity.id) return;
  session.opened=false;
  session.queue=[];
  submit(session.app);
  save(session);
});
world.afterEvents.entityHurt.subscribe(({hurtEntity})=>{
  const session=sessions.get(hurtEntity.id);
  if(!session?.opened) return;
  stop(hurtEntity.id);
  session.player.sendMessage(session.app.t("hurt"));
});
world.afterEvents.playerLeave.subscribe(({playerId})=>stop(playerId));
