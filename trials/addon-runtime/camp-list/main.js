import {system,world} from '@minecraft/server';
import {ModalFormData} from '@minecraft/server-ui';

const marker='§r§r';
const initial={lantern:true,watch:false,map:false,meals:true,count:2};
const saved=new Map();
const active=new Map();

/** @param {typeof initial} state @param {string} mode */
export function editor(state,mode) {
  const box=mode==='plain'?'':marker;
  return new ModalFormData()
    .title(mode==='other'?'Field Notes':'Camp List')
    .header('Trail supplies')
    .toggle(box+'Lantern',{defaultValue:state.lantern,tooltip:'Pack a light for the cave.'})
    .toggle('Night watch',{defaultValue:state.watch,tooltip:'Wake me before dusk.'})
    .toggle(box+'Map',{defaultValue:state.map,tooltip:'Take the ridge map.'})
    .toggle(box+'Meals',{defaultValue:state.meals})
    .slider('Tents',1,5,{defaultValue:state.count,valueStep:1,tooltip:'Choose how many tents.'})
    .submitButton('Apply');
}

/** @param {unknown} values */
export function decode(values) {
  if(!Array.isArray(values)||values.length!==6)return;
  const [header,lantern,watch,map,meals,count]=values;
  if(header!=null||[lantern,watch,map,meals].some(value=>typeof value!=='boolean'))return;
  if(!Number.isInteger(count)||count<1||count>5)return;
  return {lantern,watch,map,meals,count};
}

/** @param {typeof initial} state */
function receipt(state) {
  const {lantern,watch,map,meals,count}=state;
  const items=[lantern?'Lantern':'',map?'Map':'',meals?'Meals':''].filter(Boolean);
  return (items.join(', ')||'No supplies')+' | Watch '+(watch?'on':'off')+' | Tents '+count;
}

/** @param {import('@minecraft/server').Player} player @param {string} mode */
async function show(player,mode) {
  const id=player.id;
  if(active.has(id))return;
  const before=saved.get(id)??initial;
  const token={};
  active.set(id,token);
  try{
    const result=await editor(before,mode).show(player);
    if(active.get(id)!==token||!player.isValid)return;
    if(result.canceled){
      player.sendMessage('Camp unchanged | '+receipt(before));
      return;
    }
    const next=decode(result.formValues);
    if(!next){
      player.sendMessage('Unexpected response. Camp unchanged.');
      return;
    }
    saved.set(id,next);
    player.sendMessage('Camp saved | '+receipt(next));
  }catch{
    if(player.isValid)player.sendMessage('Camp List could not open.');
  }finally{
    if(active.get(id)===token)active.delete(id);
  }
}
world.afterEvents.playerLeave.subscribe(({playerId})=>{
  active.delete(playerId);
  saved.delete(playerId);
});
system.afterEvents.scriptEventReceive.subscribe(({id,message,sourceEntity})=>{
  if(id!=='aw:camp_list'||sourceEntity?.typeId!=='minecraft:player')return;
  const player=/** @type {import('@minecraft/server').Player} */ (sourceEntity);
  const mode=message.trim()||'open';
  if(!['open','plain','other'].includes(mode))return;
  system.runTimeout(()=>{if(player.isValid)void show(player,mode)},6);
});
