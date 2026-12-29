import {world,system} from '@minecraft/server';
let run=0, label='',trial=0,party={},origin=0;
const say=(op,note={})=>console.warn('[pact] '+JSON.stringify({t:system.currentTick,offset:system.currentTick-origin,trial,label,op,...note}));
const who=e=>Object.keys(party).find(k=>e?.id===party[k]?.id);
const active=()=>Object.values(party).every(e=>e.isValid);
function status(){
 const values={};
 for(const [k,e] of Object.entries(party))values[k]=[e.getComponent('minecraft:health').currentValue,Number(e.getProperty('aw:focus')),e.getProperty('aw:notice')];
 return values;
}
world.afterEvents.dataDrivenEntityTrigger.subscribe(e=>{
 const actor=who(e.entity);
 if(actor&&['aw:hit','aw:block','aw:off','aw:lit'].includes(e.eventId))say('signal',{actor,event:e.eventId.slice(3)});
});
world.afterEvents.entityHurt.subscribe(e=>{
 const actor=who(e.hurtEntity),by=who(e.damageSource.damagingEntity);
 if(actor)say('hurt',{actor,by,damage:e.damage,cause:e.damageSource.cause});
});
system.afterEvents.scriptEventReceive.subscribe(e=>{
 if(e.id!=='aw:timing'||e.sourceEntity?.typeId!=='minecraft:player')return;
 const user=e.sourceEntity;
 const cmd=n=>user.runCommand('function pact/'+n);
 const key=++run;
 const later=(tick,fn)=>{
   const guarded=()=>{if(run!==key)return;try{fn()}catch(err){say('fail',{error:String(err)});run++}};
   if(tick===0)guarded();else system.runTimeout(guarded,tick);
 };
 const [name,extra='1']=e.message.split(' ');
 if(name==='stop'){cmd('clear');say('stop');return}
 if(name!=='measure')return;
 const plans=[];
 for(let r=0;r<Math.min(4,Number(extra));r++){
  for(const [from,to]of [['one','both'],['both','one'],['both','none']]){
   for(const gap of [0,1,2,3,5,7,10,11,15,20])plans.push({from,to,gap});
  }
 }
 function loop(){
  const next=plans.shift();
  if(!next){party={};cmd('clear');say('done');return}
  trial++;
  const {from,to,gap}=next;
  label=[from,to,gap].join('-');
  party={};
  cmd('start');
  const near=k=>user.dimension.getEntities({type:'aw:pact_'+k,location:user.location,maxDistance:18})[0];
  party={a:near('amber'),b:near('blue')};
  if(!active())throw Error('missing actors');
  if(from==='both')cmd('both');
  later(30,()=>{
    origin=system.currentTick;
    say('before',status());
    cmd(to);
    later(gap,()=>{
      say('input',status());
      cmd('test');
      later(4,()=>say('result',status()));
      later(24,()=>say('settle',status()));
      later(26,loop);
    });
  });
 }
 later(0,loop);
});
say('load');
