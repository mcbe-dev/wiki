import {ScriptEventSource,system,world} from "@minecraft/server";
import {giveBack,launcher,presses,stock,write} from "./deck.js";

const toBridge="pocket2048:screen",fromBridge="pocket2048:input";
const patience=40;
const views=new Map();
const tell=(id,token,kind,value=null)=>system.sendScriptEvent(fromBridge,JSON.stringify([id,token,kind,value]));

function collect(view) {
  const emptied=view.player.isValid ? giveBack(view.container,view.buttons,view.player) : [];
  for(const slot of emptied) if(view.shown.has(slot)) write(view.container,slot,view.shown.get(slot));
  const pressed=presses(view.container,view.buttons,view.key);
  if(pressed.length) tell(view.id,view.token,"press",pressed);
}
function end(view,kind) {
  if(views.get(view.id)!==view) return;
  views.delete(view.id);
  try { collect(view); } catch {}
  if(view.open && view.player.isValid) try { view.container.close(view.player); } catch {}
  if(kind) tell(view.id,view.token,kind);
}
function create(id,token,{title,size,base,count}) {
  const player=world.getAllPlayers().find(p=>p.id===id);
  const key=player?.getComponent("minecraft:inventory").container.getItem(player.selectedSlotIndex);
  if(key?.typeId!==launcher) return tell(id,token,"closed");
  key.amount=stock;
  const view={id,token,player,key,buttons:{base,count},shown:new Map(),open:false,deadline:system.currentTick+patience,
    container:world.virtualContainerManager.create({size,title})};
  presses(view.container,view.buttons,key);
  views.set(id,view);
}
function show(view) {
  if(views.get(view.id)!==view || view.open) return;
  if(!view.player.isValid) return end(view,"closed");
  try {
    view.container.open(view.player);
    view.open=true;
    tell(view.id,view.token,"opened");
  } catch(error) {
    if(error.reason==="ContainerScreenOpen") return end(view,"closed");
    if(!["PlayerNotReady","PreviousScreenClosing"].includes(error.reason) || system.currentTick>view.deadline) {
      console.warn("Pocket 2048",String(error));
      return end(view,"failed");
    }
    system.runTimeout(()=>show(view),2);
  }
}

system.afterEvents.scriptEventReceive.subscribe(({id:event,sourceType,message})=>{
  if(event!==toBridge || sourceType!==ScriptEventSource.Server) return;
  const [id,token,action,data]=JSON.parse(message);
  if(action==="hello") return tell(null,null,"here");
  const view=views.get(id);
  try {
    if(action==="open") {
      if(view) end(view,"closed");
      return create(id,token,data);
    }
    if(view?.token!==token) return;
    if(action==="show") return show(view);
    if(action==="close") return end(view,null);
    for(const [slot,value] of data) {
      view.shown.set(slot,value);
      write(view.container,slot,value);
    }
  } catch(error) {
    console.warn("Pocket 2048",String(error),error.stack);
    if(views.has(id)) end(views.get(id),"failed");
    else tell(id,token,"failed");
  }
});
world.afterEvents.virtualContainerClose.subscribe(({player,container,reason})=>{
  const view=views.get(player.id);
  if(view?.container!==container) return;
  view.open=false;
  if(reason==="UserBusy" && system.currentTick<view.deadline) system.runTimeout(()=>show(view),8);
  else end(view,"closed");
});
world.afterEvents.playerLeave.subscribe(({playerId})=>{
  const view=views.get(playerId);
  if(view) end(view,"closed");
});
world.afterEvents.worldLoad.subscribe(()=>{
  tell(null,null,"here");
  system.runInterval(()=>{
    for(const view of views.values()) {
      if(!view.open) continue;
      try { collect(view); } catch(error) {
        console.warn("Pocket 2048",String(error));
        end(view,"failed");
      }
    }
  },1);
});
