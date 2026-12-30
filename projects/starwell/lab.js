// This script is bundled only in the fresh, disposable Touch Lab worlds.
import {world,system,ItemStack,HudElement,HudVisibility,InputPermissionCategory} from "@minecraft/server";
import {controls,spot} from "./controls.js";

const lock=controls(InputPermissionCategory,HudElement,HudVisibility);
const labels={
  en:["Entity","Chest block","Bundle","Boat","Hide tooltips","Hide touch","STARWELL","Lock only","Clear"],
  ko:["상자 엔티티","상자 블록","꾸러미","보트","툴팁 숨김","터치 숨김","STARWELL","입력만 잠금","초기화"]
};
const cases=new Map();
const markers=["paper","coal","bundle","copper_ingot","book","feather","amethyst_shard","iron_ingot","barrier"];
function reset(s) {
  if(s.entity?.isValid) s.entity.remove();
  s.entity=undefined;
  lock.restore(s.p);
  s.until=0;
}
function select(s,index) {
  reset(s);
  const {p,x,y,z}=s,d=p.dimension;
  s.index=index;
  p.sendMessage("§b"+(index+1)+"  §f"+s.names[index]+(index>=4 && index<8?"  §e10s":""));
  const block=index===1;
  p.teleport({x:block?x+5:x,y,z},{rotation:{x:block?27:index===3?24:0,y:0}});
  if(index===8 || index===2 || block) return;
  if(index===3) {
    s.entity=d.spawnEntity("minecraft:boat",{x,y,z:z+2});
    s.entity.addTag("sw_lab");
    return;
  }
  s.entity=d.spawnEntity("starwell:console",spot(p));
  s.entity.nameTag="LAB";
  if(index<4) return;
  const saved=lock.acquire(p);
  if(index===4 || index===5) {
    p.onScreenDisplay.setHudVisibility(HudVisibility.Hide,[index===4?HudElement.ToolTips:HudElement.TouchControls]);
  } else {
    lock.sync({player:p,open:true,saved});
    if(index===7) p.onScreenDisplay.setHudVisibility(HudVisibility.Reset,
      [HudElement.TouchControls,HudElement.ToolTips,HudElement.Crosshair,HudElement.Hotbar]);
  }
  s.until=system.currentTick+200;
}
function enter(p) {
  if(!p.isValid) return;
  lock.restore(p);
  const d=p.dimension;
  for(const e of d.getEntities({tags:["sw_lab"]})) e.remove();
  for(const e of d.getEntities({type:"starwell:console"})) e.remove();
  const x=Math.floor(p.location.x)+.5,z=Math.floor(p.location.z)+.5;
  const y=d.getTopmostBlock({x:Math.floor(x),z:Math.floor(z)})?.location.y+1;
  if(!Number.isFinite(y)) return;
  const names=/^ko/i.test(p.clientSystemInfo.locale)?labels.ko:labels.en;
  const inv=p.getComponent("minecraft:inventory").container;
  const s={p,x,y,z,names,index:-1,until:0,entity:undefined};
  for(const [i,item] of markers.entries()) {
    const stack=new ItemStack("minecraft:"+item);
    if(i===2) stack.getComponent("minecraft:inventory")?.container.addItem(new ItemStack("minecraft:apple",3));
    stack.nameTag=(i+1)+"  "+names[i];
    inv.setItem(i,stack);
  }
  d.getBlock({x:Math.floor(x)+5,y,z:Math.floor(z)+2}).setType("minecraft:chest");
  p.selectedSlotIndex=0;
  cases.set(p.id,s);
  select(s,0);
}
world.afterEvents.playerSpawn.subscribe(({player})=>system.runTimeout(()=>enter(player),20));
world.afterEvents.playerLeave.subscribe(({playerId})=>cases.delete(playerId));
world.afterEvents.entityContainerOpened.subscribe(({entity,openSource})=>{
  const s=cases.get(openSource.entity?.id);
  if(s && s.entity?.id===entity.id) s.p.sendMessage("§aLAB "+(s.index+1)+"  OPEN");
});
system.runInterval(()=>{
  for(const s of cases.values()) {
    if(!s.p.isValid) continue;
    const index=s.p.selectedSlotIndex;
    if(s.index!==index) select(s,index);
    if(s.until && system.currentTick>=s.until) {
      lock.restore(s.p);
      s.until=0;
      s.p.sendMessage("§aLAB  RESET");
    }
  }
},2);
