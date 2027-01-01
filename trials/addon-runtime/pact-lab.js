import {world,system,EntityDamageCause} from '@minecraft/server';
let crew={},round=0,token=0,frame=0,mode='',selection='';
const row=(op,body={})=>console.warn('[pact] '+JSON.stringify({t:system.currentTick,round,mode,selection,op,...body}));
const who=entity=>Object.keys(crew).find(n=>crew[n]?.id===entity?.id);
const read=n=>crew[n].getComponent('minecraft:health').currentValue;
const flags=n=>[...['lock','target','other','focus','valid']].map(v=>Number(crew[n].getProperty('aw:'+v))).join('');
const snapshot=()=>Object.fromEntries(['a','b'].map(k=>[k,[read(k),flags(k)]]));
function stop(){token++;for(const e of Object.values(crew))if(e.isValid)e.remove();crew={}}
world.afterEvents.dataDrivenEntityTrigger.subscribe(e=>{
 const actor=who(e.entity);
 if(actor&&['aw:gain','aw:lose','aw:lit','aw:off','aw:on','aw:out','aw:blocked'].includes(e.eventId))row('signal',{actor,event:e.eventId.slice(3)});
});
world.afterEvents.entityHurt.subscribe(e=>{
 const victim=who(e.hurtEntity),from=who(e.damageSource.damagingEntity);
 if(victim)row('hurt',{victim,from,damage:e.damage,cause:e.damageSource.cause});
});
function damage(pair){
 const [src,k]=pair;
 const before=read(k);
 const ok=crew[k].applyDamage(2,{cause:EntityDamageCause.entityAttack,damagingEntity:crew[src]});
 row('ask',{pair,before,ok,after:read(k),flags:flags(k)});
}
function aim(select){
 selection=select;
 for(const name of ['a','b']){
  const mark='pact_for_'+name;
  for(const e of Object.values(crew))if(e.isValid&&e.hasTag(mark))e.removeTag(mark);
  const key=select[name==='a'?0:1];
  if(crew[key]?.isValid)crew[key].addTag(mark);
 }
 row('aim');
}
function place(d,variant,select){
 stop();round++;frame=system.currentTick;mode=variant;
 const spawn=(id,x,z)=>d.spawnEntity('aw:pact_'+id,{x,y:-60,z});
 crew={a:spawn('amber',-2.5,0.5),b:spawn('blue',3.5,0.5),x:spawn('neutral',0.5,4.5),c:spawn('decoy',5.5,4.5)};
 for(const k of ['a','b'])crew[k].triggerEvent('aw:'+variant);
 aim(select);
}
function later(f,t){
 const key=token;
 system.runTimeout(()=>{if(token!==key)return;try{f()}catch(err){row('fail',{error:String(err)});stop()}},t);
}
function run(d,plan){
 const next=plan.shift();
 if(!next){stop();return row('done')}
 const [name,select='ba',pairs='ab,ba,xa,ca']=next.split(':');
 place(d,name,select);
 const order=pairs.split(',');
 later(()=>row('status',{actors:snapshot()}),24);
 order.forEach((pair,i)=>later(()=>damage(pair),30+i*15));
 later(()=>row('end',{actors:snapshot()}),26+15*order.length);
 later(()=>run(d,plan),30+15*order.length);
}
system.afterEvents.scriptEventReceive.subscribe(e=>{
 if(e.id!=='aw:pact'||e.sourceEntity?.typeId!=='minecraft:player')return;
 const [op,what,sel='ba',pairs='ab,ba,xa,ca']=e.message.trim().split(/ +/);
 const d=e.sourceEntity.dimension;
 row('command',{msg:e.message});
 try{
 if(op==='set')place(d,what,sel);
 else if(op==='series'){
 const plan=what.split(',').flatMap(name=>sel.split(',').map(s=>name+':'+s+':'+pairs));
 run(d,plan);
 }
 else if(op==='aim')aim(what);
 else if(op==='hit')damage(what);
 else if(op==='drive')for(const c of what)crew[c].triggerEvent('aw:move');
 else if(op==='read')row('read',{actors:snapshot()});
 else if(op==='stop'){stop();row('done')}
 }catch(err){row('fail',{error:String(err)});stop()}
});
row('load');
