// Beta-only pack. Gameplay and saves stay in the stable pack.
import {world,system,ItemStack,ScriptEventSource} from "@minecraft/server";
import {eventIn,eventOut,MARK,TAG,frame,changes,decodeEvent} from "./scripts/layout.js";

const views=new Map();
function reply(v,kind,value=null) {
  system.sendScriptEvent(eventOut,JSON.stringify([v.player.id,v.token,kind,value]));
}
function drop(v,reason) {
  if(views.get(v.player.id)!==v) return;
  views.delete(v.player.id);
  if(v.sent && v.player.isValid) {
    try { v.container.close(v.player); } catch {}
  }
  if(reason && v.player.isValid) reply(v,reason);
}
function write(v,i,value) {
  v.values[i]=value;
  if(value===null) { v.container.setItem(i); return; }
  const item=new ItemStack("minecraft:paper");
  if(typeof value==="number") {
    item.nameTag="SW"+value;
    item.setLore([MARK]);
  } else item.nameTag=value;
  v.container.setItem(i,item);
}
function attempt(v) {
  if(views.get(v.player.id)!==v || v.sent) return;
  if(!v.player.isValid || system.currentTick>v.deadline) return drop(v,"fallback");
  try {
    v.container.open(v.player);
    v.sent=true;
    reply(v,"visible");
  } catch(e) {
    if(!["PlayerNotReady","PreviousScreenClosing","ContainerScreenOpen"].includes(e.reason))
      return drop(v,"fallback");
    system.runTimeout(()=>attempt(v),5);
  }
}
system.afterEvents.scriptEventReceive.subscribe(e=>{
  if(e.id!==eventIn || e.sourceType!==ScriptEventSource.Server) return;
  const [id,token,action,data]=decodeEvent(e.message);
  const current=views.get(id);
  if(action==="open") {
    const player=world.getAllPlayers().find(p=>p.id===id);
    if(!player || !world.virtualContainerManager) return;
    if(current) drop(current,null);
    let container;
    try { container=world.virtualContainerManager.create({size:54,title:TAG}); }
    catch { reply({player,token},"fallback"); return; }
    const v={player,token,container,values:[],sent:false,deadline:system.currentTick+400};
    views.set(id,v);
    try {
      for(const [i,value] of changes(frame([],3,0,data??0))) if(value!==null) write(v,i,value);
      reply(v,"ready");
      attempt(v);
    } catch { drop(v,"fallback"); }
    return;
  }
  if(!current || current.token!==token) return;
  if(action==="close") return drop(current,null);
  if(action==="render") {
    try { for(const [i,value] of data) write(current,i,value); }
    catch { drop(current,"fallback"); }
  }
});
world.afterEvents.virtualContainerClose.subscribe(({player,container,reason})=>{
  const v=views.get(player.id);
  if(!v || v.container!==container) return;
  v.sent=false;
  if(reason==="UserBusy") {
    reply(v,"ready");
    system.runTimeout(()=>attempt(v),8);
  } else drop(v,"closed");
});
world.afterEvents.playerLeave.subscribe(({playerId})=>views.delete(playerId));
system.runInterval(()=>{
  for(const v of views.values()) {
    if(!v.player.isValid) { drop(v,null); continue; }
    if(!v.sent) continue;
    try {
      for(let i=0;i<v.values.length;i++) {
        const value=v.values[i];
        if(typeof value!=="number" || v.container.getSlot(i).hasItem()) continue;
        write(v,i,value);
        reply(v,"press",value);
      }
    } catch { drop(v,"fallback"); }
  }
},1);
