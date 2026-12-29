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
 if(e.id!=='aw:hold'||e.sourceEntity?.typeId!=='minecraft:player')return;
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
  for(const held of ['no','a','b','both']){
   for(const to of ['one','none','both'])for(const gap of [0,1,15])plans.push({held,to,gap});
  }
 }
 function loop(){
  const next=plans.shift();
  if(!next){party={};cmd('clear');say('done');return}
  trial++;
  const {held,to,gap}=next;
  label=[held,to,gap].join('-');
  party={};
  cmd('start');
  const near=k=>user.dimension.getEntities({type:'aw:pact_'+k,location:user.location,maxDistance:18})[0];
  party={a:near('amber'),b:near('blue')};
  if(!active())throw Error('missing actors');
  cmd('both');
  later(30,()=>{
    origin=system.currentTick;
    say('before',status());
    if(held==='a'||held==='b')party[held].addTag('pact_hold');
    if(held==='both')cmd('hold');
    if(to!=='both')cmd(to);
    later(gap,()=>{
      say('input',status());
      cmd('test');
      later(4,()=>say('result',status()));
      later(18,()=>{say('held',status());cmd('resume');cmd('test')});
      later(22,()=>say('resume',status()));
      later(25,loop);
    });
  });
 }
 later(0,loop);
});
say('load');
