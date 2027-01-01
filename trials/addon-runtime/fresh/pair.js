import { spawnSimulatedPlayer } from '@minecraft/server-gametest';
import { GameMode } from '@minecraft/server';
system.afterEvents.scriptEventReceive.subscribe(e=>{
  const p=e.sourceEntity;
  if(e.id!=='aw:fresh'||e.message!=='pair'||!(p instanceof Player))return;
  const d=p.dimension;
  const bot=spawnSimulatedPlayer({dimension:d,...p.location,x:p.location.x+2},'Receiver',GameMode.Survival);
  system.runTimeout(()=>{
    try{
      const c=bag(p),q=bag(bot);
      if(c.getItem(6)||c.getItem(7)||list(q).length)return;
      c.setItem(6,item('fresh:key64',3,731));c.setItem(7,item('fresh:key64',2,732));
      c.transferItem(6,q);c.transferItem(7,q);
      emit(p,'receive',list(q),list(c));
      q.transferItem(0,c);q.transferItem(1,c);
      emit(p,'return',list(q),list(c));
    }finally{bot.disconnect();}
  },15);
});
