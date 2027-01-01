import { Player as TestPlayer, system as clock } from '@minecraft/server';
const probeColor = stack => {
  try {
    if (!stack) return 'empty';
    const x = stack.getComponent('minecraft:dyeable');
    if(!x) return 'no component';
    const val=x.color;
    if(!val) return 'color undefined';
    return [val.red,val.green,val.blue].map(t=>Math.round(t*255)).join(',');
  } catch(e) { return String(e).slice(0,64); }
};
clock.afterEvents.scriptEventReceive.subscribe(e=>{
  if(e.id!=='nm:check'||!(e.sourceEntity instanceof TestPlayer))return;
  const p=e.sourceEntity, bag=p.getComponent('minecraft:inventory').container;
  const item=bag.getItem(0);
  if(!item||!item.getComponent('minecraft:dyeable')){p.sendMessage('No color slot');return;}
  const say=z=>p.sendMessage('T '+clock.currentTick+' '+z);
  const state=tag=>{
    const kept=bag.getItem(0);
    say(tag+' saved '+probeColor(kept)+' tmp '+probeColor(bag.getItem(0)));
  };
  state('read');
  if(e.message==='write'&&item.typeId==='nm:sample'){
    const dye=item.getComponent('minecraft:dyeable');
    dye.color={red:23/255,green:7/255,blue:198/255};
    say('input '+probeColor(item));
    bag.setItem(0,item);
    state('after');
  }
  for (const t of [1,5,20,40]) clock.runTimeout(()=>{if(p.isValid) state('+'+t);},t);
});
