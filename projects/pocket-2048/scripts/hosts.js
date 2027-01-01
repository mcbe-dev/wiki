import {system} from "@minecraft/server";
import {buttonBase,buttonCount,screenBox,screenTitle,slotCount} from "./layout.js";
import {giveBack,presses,write} from "./deck.js";

export const box="pocket2048:screen";
export const toBridge="pocket2048:screen",fromBridge="pocket2048:input";
const buttons={base:buttonBase,count:buttonCount};
const alive=entity=>entity.isValid && entity.getComponent("minecraft:health")?.currentValue>0;

// The box surrounds the eye, so a touch anywhere on the screen hits it and the Open button stays visible.
function spot(player) {
  const eye=player.getHeadLocation();
  return {x:eye.x,y:eye.y-screenBox/2,z:eye.z};
}
export function boxHost(player,key) {
  const at=spot(player),{min,max}=player.dimension.heightRange;
  if(at.y<min || at.y>=max) return null;
  const entity=player.dimension.spawnEntity(box,at);
  entity.nameTag=screenTitle;
  const container=entity.getComponent("minecraft:inventory").container;
  presses(container,buttons,key);
  return {
    entity,
    usable:()=>alive(entity) && entity.dimension.id===player.dimension.id,
    follow:()=>entity.tryTeleport(spot(player)),
    paint:entries=>entries.forEach(([slot,value])=>write(container,slot,value)),
    strays:()=>giveBack(container,buttons,player),
    presses:()=>presses(container,buttons,key),
    close() {
      if(!alive(entity)) return [];
      try {
        if(player.isValid) giveBack(container,buttons,player);
        return presses(container,buttons,key);
      } finally {
        entity.remove();
      }
    }
  };
}

const messageLimit=1800;
let tokens=0;
export function bridgeHost(player) {
  const token=String(++tokens),inbox=[],id=player.id;
  const tell=(action,data=null)=>system.sendScriptEvent(toBridge,JSON.stringify([id,token,action,data]));
  tell("open",{title:screenTitle,size:slotCount,...buttons});
  return {
    token,inbox,
    usable:()=>true,
    follow() {},
    paint(entries) {
      let part=[],length=0;
      for(const entry of entries) {
        const size=JSON.stringify(entry).length+1;
        if(part.length && length+size>messageLimit) {
          tell("paint",part);
          part=[];
          length=0;
        }
        part.push(entry);
        length+=size;
      }
      if(part.length) tell("paint",part);
    },
    show:()=>tell("show"),
    strays:()=>[],
    presses:()=>inbox.splice(0),
    close() {
      tell("close");
      return inbox.splice(0);
    }
  };
}
