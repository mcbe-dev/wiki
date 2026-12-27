import {system,world} from '@minecraft/server';
import {ActionFormData} from '@minecraft/server-ui';

const PACK_VERSION = "v1.0.0";
const key='bwiki:trail_journal';
const goal=3;
const pending=new Set();
const count=p=>p.getDynamicProperty(key);
function showProgress(p) {
  const n=count(p);
  const text=n===undefined?'Open journal to start':n===goal?'Trail complete!':'Mine blocks  '+n+' / '+goal;
  p.onScreenDisplay.setTitle('trail_journal:'+text,{fadeInDuration:0,stayDuration:60,fadeOutDuration:10});
}
function start(p){
  if(count(p)===undefined)p.setDynamicProperty(key,0);
  showProgress(p);
}
async function journal(p) {
  const id=p.id;
  if(pending.has(id))return;
  pending.add(id);
  try{
    const n=count(p);
    const menu=new ActionFormData().title('Trail Journal '+PACK_VERSION)
      .body(n===undefined?'Break three blocks after starting.':'Blocks mined: '+n+' / '+goal)
      .button(n===undefined?'Start':'Show progress');
    if(n!==undefined)menu.button('Reset my task');
    const r=await menu.show(p);
    if(!p.isValid||r.canceled)return;
    if(r.selection===0)start(p);
    else if(r.selection===1 && n!==undefined && count(p)===n){
      p.setDynamicProperty(key,undefined);
      showProgress(p);
    }
  }catch(error){console.warn('[Trail Journal] '+String(error));}
  finally{pending.delete(id);}
}
world.afterEvents.itemUse.subscribe(({source,itemStack})=>{
  if(itemStack.typeId===key)void journal(source);
});
world.afterEvents.playerBreakBlock.subscribe(({player})=>{
  const n=count(player);
  if(n===undefined||n>=goal)return;
  player.setDynamicProperty(key,n+1);
  showProgress(player);
});
system.afterEvents.scriptEventReceive.subscribe(({id,sourceEntity:p,message})=>{
  if(id!==key||p?.typeId!=='minecraft:player')return;
  if(message.trim()==='start')start(p);
  else if(message.trim()==='status')showProgress(p);
  else void journal(p);
});
