import { describe,send } from './main.js';
import { Player,system } from '@minecraft/server';

system.afterEvents.scriptEventReceive.subscribe(({id,sourceEntity:p,message})=>{
  if(id!=='glass:read'||!(p instanceof Player))return;
  const inv=p.getComponent('minecraft:inventory').container;
  const slot=p.selectedSlotIndex;
  const stack=inv.getItem(slot);
  if (stack?.typeId==='minecraft:potion' && ['moon','plain'].includes(message)) {
    stack.nameTag=message==='moon'?'Moon tonic':'Tonic';
    inv.setItem(slot,stack);
  }
  if(/^force (\d{1,2})$/.test(message))send(p,Number(message.slice(6)));
  if (/^probe [0-9]+ [0-9] [0-9]$/.test(message)) {
    const [,code,route,stop]=message.split(' ').map(Number);
    const ending=['0.0','1.0','q.any_animation_finished','q.anim_time > 0.05','q.state_time > 0.1'][stop]??'1.0';
    p.playAnimation('animation.aw_glasswork.signal',{
      controller:route===0?'aw_steady':route===1?'aw_value_'+code:'aw_glasswork',
      blendOutTime:0, stopExpression:'v.aw_glass_code = '+code+'.0; return '+ending+';'
    });
    return;
  }
  const list=Array.from({length:9},(_,i)=>{
    const s=inv.getItem(i);
    if(!s)return null;
    const d=describe(s);
    return [s.typeId,d?.id,d?.ticks,d?.code,s.nameTag??null];
  });
  p.sendMessage('[glass] '+JSON.stringify([message,slot,list]));
});
