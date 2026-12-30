import { system, InputButton, world } from '@minecraft/server';
import { register } from './core.js';

let serial=0, trial, actor, started, count, recent;
const now = () => system.currentTick;
const fmt = n => Number(n.toFixed(5));
const xyz = v => [v.x,v.y,v.z].map(fmt);
const log = (op, data={}) => console.warn('[hop] '+JSON.stringify({t:now(),op,n:serial,...data}));
function frame(p) {
  return [...xyz(p.location),...xyz(p.getVelocity()),+p.isOnGround,+p.isJumping,p.inputInfo.getButtonState(InputButton.Jump)];
}
const reset=register((p, mode, force) => {
 if (!trial || actor?.id!==p.id) return;
 const before=frame(p);
 const v=trial.mode==='fixed'?{x:0,y:.42,z:0}:force;
 if(trial.mode!=='watch' && trial.mode!=='legacy')p.applyImpulse(v);
 log('boost',{mode:trial.mode,before,vector:xyz(v),after:frame(p)});
 p.onScreenDisplay.setActionBar(trial.mode+'  |  '+before[4].toFixed(2)+' -> '+frame(p)[4].toFixed(2));
},(p,e,s,ready)=>{
 if(!trial || actor?.id!==p.id)return;
 if(started===undefined){
   if(!e){
     recent.push({t:now(),state:frame(p),air:s.air,start:s.start,count});
     if(recent.length>6)recent.shift();
     return;
   }
   started=now();
   for(const prior of recent)log('frame',prior);
 }
 if(!e && now()-started>72)return;
 if(e){
   const before=frame(p);
   count--;
   const hit=count===1 && !p.isOnGround;
   if(trial.mode==='legacy'&&hit)p.applyImpulse({x:0,y:.42,z:0});
   log('button',{key:e.button,edge:e.newButtonState,typo:typeof e.newbuttonState,device:p.inputInfo.lastInputModeUsed,before,ready,count,hit,after:frame(p)});
 }else{
   if(p.isOnGround)count=3;
   log('frame',{state:frame(p),air:s.air,start:s.start,count});
 }
});
system.afterEvents.scriptEventReceive.subscribe(e=>{
 if(e.id!=='aw:hop'||e.sourceEntity?.typeId!=='minecraft:player')return;
 const [op,mode,label,yaw,height]=e.message.trim().split(/ +/);
 const p=e.sourceEntity;
 if(op==='pad'){for(let i=0;i<32;i++)log('pad',{i,gap:'-'.repeat(139)});return}
 if(op==='check'){log('check',{state:frame(p),rot:p.getRotation(),device:p.inputInfo.lastInputModeUsed,climb:p.isClimbing,flying:p.isFlying,riding:!!p.getComponent('minecraft:riding'),mode:p.getGameMode()});return}
 if(op!=='set'||!['jump','dash','watch','legacy','fixed'].includes(mode))return;
 try {
   serial++;
   const rotation={x:12,y:Number(yaw||0)};
   p.teleport({x:.5,y:-60+Number(height||0),z:.5},{rotation});
   p.clearVelocity();
   reset(p);
   for(const m of ['jump','dash'])p.removeTag('aw:hop_'+m);
   p.addTag('aw:hop_'+(mode==='dash'?'dash':'jump'));
   actor=p;
   count=3;
   recent=[];
   started=undefined;
   trial={mode,label,rotation};
   log('setup',{...trial,gameMode:p.getGameMode()});
 }catch(err){log('fail',{message:String(err)})}
});
log('load');
