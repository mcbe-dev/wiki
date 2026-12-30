import {ItemStack,system,world} from '@minecraft/server';
import {cast,register} from './pull.js';
let token=0, round=0, crew=[], trial,wall=false;
const fmt=v=>+v.toFixed(5);
const vec=({x,y,z})=>[x,y,z].map(fmt);
const tick=()=>system.currentTick;
const log=(op,o={})=>console.warn('[lasso] '+JSON.stringify({t:tick(),op,round,...o}));
const valid=()=>crew.filter(e=>e.isValid);
const sample=e=>[...vec(e.location),...vec(e.getVelocity()),e.isOnGround?1:0];
const snapshot=()=>valid().map(sample);
const stance=p=>[...vec(p.location),...vec(p.getViewDirection())];
const late=(dt,fn)=>{
 const key=token;
 const go=()=>{if(key===token)try{fn()}catch(err){log('fail',{error:String(err)});token++}};
 if(dt===0)go();else system.runTimeout(go,dt);
};
function cleanup(p){
 for(const e of valid())e.remove();
 crew=[];
 if(wall){
   for(let y=-60;y<=-58;y++){const b=p.dimension.getBlock({x:0,y,z:3});if(b.typeId==='minecraft:glass')b.setType('minecraft:air')}
   wall=false;
 }
}
function place(p,a){
 cleanup(p);
 trial=a;
 round++;
 const {d=5,yaw=0,type='bobbin',pitch=5}=a;
 const rad=yaw*Math.PI/180;
 const start={x:.5,y:-60,z:.5};
 p.teleport(start,{rotation:{x:pitch,y:yaw}});
 const spawn=(z,k)=>p.dimension.spawnEntity(k.includes(':')?k:'aw:'+k,{x:.5-Math.sin(rad)*z,y:-60,z:.5+Math.cos(rad)*z});
 if(a.mode!=='empty')crew.push(spawn(d,type));
 if(a.near)crew.push(spawn(a.near,'spool'));
 if(a.wall){
  for(let y=-60;y<=-58;y++){
    const b=p.dimension.getBlock({x:0,y,z:3});
    if(b.typeId!=='minecraft:air')throw Error('test column occupied');
  }
  for(let y=-60;y<=-58;y++)p.dimension.getBlock({x:0,y,z:3}).setType('minecraft:glass');
  wall=true;
 }
 log('place',{trial:a});
}
function rays(p){
 const f=options=>p.getEntitiesFromViewDirection({maxDistance:6,...options}).map(r=>[crew.findIndex(e=>e.id===r.entity.id),r.entity.typeId,fmt(r.distance)]);
 return [f({}),f({ignoreBlockCollision:true}),f({families:['mob']})];
}
function perform(p,a){
 const e=crew[0];
 const cmd=a.force||[0,-.8,.2];
 const [x,z,y]=cmd;
 const n=()=>e.applyKnockback({x,z},y);
 const i=()=>e.applyImpulse({x,y,z});
 if(a.mode==='raw')n();
 else if(a.mode==='twice'){n();n()}
 else if(a.mode==='opposite'){n();e.applyKnockback({x:-x,z:-z},y)}
 else if(a.mode==='impulse')i();
 else if(a.mode==='add'){i();i()}
 else if(a.mode==='next'){n();late(1,()=>{log('repeat',{before:snapshot()});n()})}
 else if(a.mode==='observe')return 'skip';
 else return cast(p);
 return a.mode;
}
function track(start){
 for(const dt of [1,2,4,8,12,20])late(dt,()=>log('sample',{gap:tick()-start,crew:snapshot()}));
}
function plan(p,rows){
 if(!rows.length){cleanup(p);log('done');return}
 const a=rows.shift();
 place(p,a);
 late(12,()=>{
  const t=tick();
  log('before',{stance:stance(p),crew:snapshot(),rays:rays(p)});
  const result=perform(p,a);
  log('input',{result,crew:snapshot()});
  track(t);
  late(23,()=>plan(p,rows));
 });
}
register((p,result,path)=>{
 log('use',{result,path,crew:snapshot(),stance:stance(p),rays:rays(p),cool:p.getItemCooldown('aw_lasso')});
 track(tick());
});
world.beforeEvents.itemUse.subscribe(e=>{if(e.itemStack.typeId==='aw:lasso')log('beforeUse',{cool:e.source.getItemCooldown('aw_lasso')})});
for(const [type,set]of [['interactBefore',world.beforeEvents],['interactAfter',world.afterEvents]]){
 set.playerInteractWithEntity.subscribe(e=>{
 if(e.itemStack?.typeId==='aw:lasso'||who(e.target)!==-1)log(type,{index:who(e.target),kind:e.target.typeId,item:e.itemStack?.typeId,cancel:e.cancel,cool:e.player.getItemCooldown('aw_lasso')});
 });
}
function who(e){return crew.findIndex(c=>c.id===e.id)}
world.afterEvents.itemUse.subscribe(e=>{if(e.itemStack.typeId==='aw:lasso')log('after',{cool:e.source.getItemCooldown('aw_lasso')})});
const plans={
 ray:[{mode:'empty'},{mode:'cast',d:1.3},{mode:'cast',d:2.2},{mode:'cast',d:3.5},{mode:'cast'},{mode:'cast',d:6},{mode:'cast',d:6.25},{mode:'cast',d:6.5},{mode:'cast',d:7},{mode:'cast',pitch:42},{mode:'cast',wall:true},{mode:'cast',near:2.75},{mode:'cast',type:'spool'},{mode:'cast',type:'bollard'},...[45,90,135,180,-90].map(yaw=>({mode:'cast',yaw}))],
 force:[[0,0,0],[0,0,.2],[0,-.4,0],[0,-.4,.2],[0,-.8,.2],[0,-1.6,.2],[.48,-.64,.2],[-.8,0,.2],[0,.8,.2],[0,-.8,.4],[0,-.8,.8]].map(force=>({mode:'raw',force})).concat(['twice','opposite','next','impulse','add'].map(mode=>({mode})),['spool','bollard'].flatMap(type=>['raw','impulse'].map(mode=>({type,mode})))),
 stock:['minecraft:pig','minecraft:cow','minecraft:sheep'].map(type=>({type,mode:'cast',pitch:12})),
};
system.afterEvents.scriptEventReceive.subscribe(e=>{
 if(e.id!=='aw:lasso'||e.sourceEntity?.typeId!=='minecraft:player')return;
 token++;
 const p=e.sourceEntity;
 const [op,s,n]=e.message.split(' ');
 try{
 if(op==='run'&&plans[s]){plan(p,Array.from({length:Math.min(4,Number(n)||1)},()=>plans[s]).flat());return}
 if(op==='set'&&plans[s]&&plans[s][Number(n)]){
 p.getComponent('minecraft:inventory').container.setItem(0,new ItemStack('aw:lasso'));
 p.selectedSlotIndex=0;
 place(p,plans[s][Number(n)]);
 late(15,()=>log('ready',{stance:stance(p),rays:rays(p),crew:snapshot()}));return;
 }
 if(op==='check'){log('check',{stance:stance(p),rays:rays(p),crew:snapshot()});return}
 if(op==='clean'){cleanup(p);log('clean');return}
 if(op==='pad'){for(let i=0;i<50;i++)log('pad',{i,blank:'-'.repeat(96)})}
 }catch(error){log('fail',{error:String(error)})}
});
log('load');
