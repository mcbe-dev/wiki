import { ItemStack, system, world } from '@minecraft/server';
import { register } from './step.js';

let trial, actor, history=[], serial=0;
const fmt = n => Number(n.toFixed(5));
const xyz = v => [v.x,v.y,v.z].map(fmt);
const xy = v => [v.x,v.y].map(fmt);
const xz = v => v ? [v.x,v.z].map(fmt) : null;
const now = () => system.currentTick;
const log = (op, data={}) => console.warn('[pace] '+JSON.stringify({t:now(),op,n:serial,...data}));
function sample(p) {
  return [...xyz(p.location), ...xyz(p.getVelocity()), ...xy(p.inputInfo.getMovementVector()), p.isOnGround?1:0];
}
system.runInterval(()=>{
 if(!actor?.isValid)return;
 history.push([now(),...sample(actor)]);
 if(history.length>4)history.shift();
},1);
register((p,input,force)=>{
 if(!trial || !actor?.isValid || actor.id!==p.id)return;
 const first=now(),n=serial;
 const {mode}=trial;
 const before=sample(p);
 const rot=xy(p.getRotation());
 const report={before,rot,input:xy(input),zType:typeof input.z,mode,device:p.inputInfo.lastInputModeUsed,force:xz(force),cool:p.getItemCooldown('aw_pace')};
 log('prior',{history});
 try {
   if(mode==='bad')p.applyKnockback({x:input.x*.5,z:input.z*.5},.15);
   if(mode==='simple')p.applyKnockback({x:input.x*.5,z:input.y*.5},.15);
   if(mode==='step'&&force)p.applyKnockback(force,.15);
   if(mode==='kick'&&force)p.applyImpulse({x:force.x,y:.15,z:force.z});
 }catch(e){report.error=String(e).split('\n')[0].slice(0,210)}
 log('cast',{...report,after:sample(p)});
 const str = a => a.map(x=>x.toFixed(2)).join('  ');
 p.onScreenDisplay.setActionBar(mode+'   |   '+str(xy(input))+'    >    '+(force?str(xz(force)):'idle'));
 for(const dt of [1,2,3,4,5,6,8,10,15,20])system.runTimeout(()=>{
   if(n===serial && p.isValid)log('frame',{gap:now()-first,state:sample(p)});
 },dt);
});
system.afterEvents.scriptEventReceive.subscribe(e=>{
 if(e.id!=='aw:pace'||e.sourceEntity?.typeId!=='minecraft:player')return;
 const [op, mode,yaw,pitch,label]=e.message.trim().split(/ +/);
 const p=e.sourceEntity;
 if(op==='pad'){for(let i=0;i<33;i++)log('pad',{i,dash:'-'.repeat(128)});return}
 if(op==='check'){log('check',{state:sample(p),rot:xy(p.getRotation()),device:p.inputInfo.lastInputModeUsed});return}
 if(op!=='set'||!['none','bad','simple','step','kick'].includes(mode))return;
 try {
   serial++;
   const rotation={x:Number(pitch),y:Number(yaw)};
   if(!Number.isFinite(rotation.x+rotation.y))throw Error('angle');
   p.teleport({x:.5,y:-60,z:.5},{rotation});
   p.clearVelocity();
   p.getComponent('minecraft:inventory').container.setItem(0,new ItemStack('aw:pace'));
   p.selectedSlotIndex=0;
   actor=p;
   history=[];
   trial={mode,label,rotation};
   log('setup',trial);
   system.runTimeout(()=>{if(actor?.isValid)log('ready',{state:sample(actor),rot:xy(actor.getRotation()),cool:actor.getItemCooldown('aw_pace')})},7);
 }catch(err){log('fail',{message:String(err)})}
});
log('load');
