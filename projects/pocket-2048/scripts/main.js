import {ScriptEventSource,system,world} from "@minecraft/server";
import dictionary from "./dictionary.js";
import {frame,open,press,read,readRanks,steer,submit} from "./app.js";
import {label,launcher,stock} from "./deck.js";
import {box,boxHost,bridgeHost,fromBridge,toBridge} from "./hosts.js";
import {actionAt,pack} from "./layout.js";
import {translator} from "./translate.js";

const saveKey="pocket2048:save",rankKey="pocket2048:ranks",extraKey="pocket2048:extra";
const queueLimit=4;
const sessions=new Map(),owed=new Map(),refused=new Set();
let ranks,bridged=false;

const bag=entity=>entity.getComponent("minecraft:inventory")?.container;
const slotsOf=container=>Array.from({length:container.size},(_,i)=>container.getSlot(i));
const consoles=slot=>slot.hasItem() && slot.typeId===launcher ? slot.amount : 0;
const census=player=>slotsOf(bag(player)).map(consoles);
const alive=entity=>entity.isValid && entity.getComponent("minecraft:health")?.currentValue>0;
const usesBridge=player=>bridged && !refused.has(player.id);
function inHand(player) {
  const item=bag(player)?.getItem(player.selectedSlotIndex);
  return item?.typeId===launcher ? item : null;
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
  if(count) owed.set(id,(owed.get(id) ?? 0)+count);
}
function settle(player) {
  const left=take(player,owed.get(player.id) ?? 0);
  if(left) owed.set(player.id,left);
  else owed.delete(player.id);
}
// The server rejects a press that still names the old stack of the hand slot, so the moved consoles stay there while the screen is open.
function setExtra(session,count) {
  session.extra=count;
  session.player.setDynamicProperty(extraKey,count || undefined);
}
function collectExtra(session) {
  if(!session.extra || !session.player.isValid) return;
  owe(session.player.id,take(session.player,session.extra,session.held));
  setExtra(session,0);
}
function purge(player) {
  const container=bag(player),cursor=player.getComponent("minecraft:cursor_inventory");
  slotsOf(container).forEach((slot,i)=>{ if(slot.hasItem() && slot.typeId===label) container.setItem(i); });
  if(cursor?.item?.typeId===label) cursor.clear();
}

function paint(session) {
  const image=frame(session.app,Date.now());
  image.texts.pulse=String(session.pulse);
  const changed=pack(image).filter(([slot,value])=>session.shown.get(slot)!==value);
  for(const [slot,value] of changed) session.shown.set(slot,value);
  session.host.paint(changed);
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

const load=(data,player,owner)=>open(data,translator(dictionary,player.clientSystemInfo.locale),ranks,owner,Date.now());
function start(player,host,key) {
  const owner={id:player.id,name:player.name},app=load(read(player.getDynamicProperty(saveKey)),player,owner);
  const session={player,owner,host,key,app,shown:new Map(),pulse:0,painted:0,queue:[],opened:false,held:[],extra:0};
  sessions.set(player.id,session);
  paint(session);
  session.held=census(player);
  return session;
}
function stop(id) {
  const session=sessions.get(id);
  if(!session) return;
  sessions.delete(id);
  if(session.opened) { submit(session.app); save(session); }
  owe(id,session.host.close().length);
  collectExtra(session);
}
function opened(session) {
  session.opened=true;
  session.openedAt=system.currentTick;
  session.app=load(session.app.data,session.player,session.owner);
  paint(session);
}
function closed(session) {
  session.opened=false;
  session.queue=[];
  submit(session.app);
  save(session);
}
function update(player) {
  let session=sessions.get(player.id);
  settle(player);
  const held=inHand(player);
  if(!held || !alive(player)) return stop(player.id);
  const outdated=session?.key && (!held.isStackableWith(session.key) || usesBridge(player) && !session.opened);
  if(session && (outdated || !session.host.usable())) {
    stop(player.id);
    session=null;
  }
  if(!session) {
    if(usesBridge(player)) return;
    const key=held.clone();
    key.amount=stock;
    const host=boxHost(player,key);
    if(!host) return;
    session=start(player,host,key);
  }
  session.host.follow();
  if(session.opened) for(const slot of session.host.strays()) session.shown.delete(slot);
  const pressed=session.host.presses();
  if(pressed.length) setExtra(session,session.extra+pressed.length);
  if(!session.opened || tooMany(held.amount)) collectExtra(session);
  if(!session.extra) session.held=census(player);
  if(!session.opened) return;
  const ids=[...new Set(pressed)].map(index=>actionAt(index,session.app.view)).filter(Boolean);
  const moves=steer(session,ids,system.currentTick);
  session.queue=[...session.queue,...moves].slice(0,queueLimit);
  const id=session.queue.shift(),now=system.currentTick;
  if(id) {
    for(const event of press(session.app,id,Date.now())) if(session.app.data.sound) sound(player,event);
    save(session);
    session.painted=now;
  }
  // Wiki rule COL-51: a factory inside a factory-created control stays empty until a slot of the container changes.
  const pulsing=!id && (now-session.painted===1 || now-session.openedAt<=6 || now%10===0);
  if(pulsing) session.pulse=now%1000;
  if(id || pulsing) paint(session);
}

world.afterEvents.worldLoad.subscribe(()=>{
  ranks=readRanks(world.getDynamicProperty(rankKey));
  system.sendScriptEvent(toBridge,JSON.stringify([null,null,"hello",null]));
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

const tooMany=held=>held>=64-queueLimit;
const refuse=player=>player.sendMessage(translator(dictionary,player.clientSystemInfo.locale)("stack"));
world.afterEvents.itemUse.subscribe(({source:player,itemStack})=>{
  if(itemStack.typeId!==launcher || !usesBridge(player) || sessions.has(player.id)) return;
  if(tooMany(itemStack.amount)) return refuse(player);
  const host=bridgeHost(player);
  start(player,host,null);
  host.show();
});
system.afterEvents.scriptEventReceive.subscribe(({id:event,sourceType,message})=>{
  if(event!==fromBridge || sourceType!==ScriptEventSource.Server) return;
  const [id,token,kind,value]=JSON.parse(message);
  if(kind==="here") { bridged=true; return; }
  const session=sessions.get(id),current=session?.host.token===token;
  if(kind==="press") {
    if(current) session.host.inbox.push(...value);
    else owe(id,value.length);
  } else if(current && kind==="opened") opened(session);
  else if(current) {
    if(kind==="failed") refused.add(id);
    stop(id);
  }
});

world.afterEvents.entityLoad.subscribe(({entity})=>{
  if(entity.isValid && entity.typeId===box && ![...sessions.values()].some(s=>s.host.entity?.id===entity.id)) entity.remove();
});
world.afterEvents.entitySpawn.subscribe(({entity})=>{
  if(!entity.isValid || entity.typeId!=="minecraft:item") return;
  if(entity.getComponent("minecraft:item")?.itemStack.typeId===label) entity.remove();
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
const sessionOf=(entity,player)=>{
  const session=sessions.get(player?.id);
  return session && session.host.entity?.id===entity.id ? session : null;
};
world.beforeEvents.playerInteractWithEntity.subscribe(event=>{
  const {player,target}=event;
  if(target.typeId!==box) return;
  const session=sessionOf(target,player);
  if(session && !tooMany(session.held[player.selectedSlotIndex])) return;
  event.cancel=true;
  if(session) system.run(()=>refuse(player));
});
world.afterEvents.entityContainerOpened.subscribe(({entity,openSource})=>{
  const session=sessionOf(entity,openSource.entity);
  if(session) opened(session);
});
world.afterEvents.entityContainerClosed.subscribe(({entity,closeSource})=>{
  const session=entity.isValid && sessionOf(entity,closeSource.entity);
  if(session) closed(session);
});
world.afterEvents.entityHurt.subscribe(({hurtEntity})=>{
  const session=sessions.get(hurtEntity.id);
  if(!session?.opened) return;
  stop(hurtEntity.id);
  session.player.sendMessage(session.app.t("hurt"));
});
world.afterEvents.playerSpawn.subscribe(({player,initialSpawn})=>{
  if(!initialSpawn) return;
  owe(player.id,player.getDynamicProperty(extraKey));
  player.setDynamicProperty(extraKey);
});
world.afterEvents.playerLeave.subscribe(({playerId})=>{
  stop(playerId);
  refused.delete(playerId);
});
