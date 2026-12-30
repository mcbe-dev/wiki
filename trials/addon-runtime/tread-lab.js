import {system} from '@minecraft/server';

let session=0, cars=[], motion;
const fmt = n => Number(n.toFixed(5));
const xyz = v => [v.x, v.y, v.z].map(fmt);
const log = (op,payload={}) => console.warn('[tread] '+JSON.stringify({op,n:session,t:system.currentTick,...payload}));
const trace = e => [...xyz(e.location), ...xyz(e.getVelocity()), fmt(e.getRotation().y), +e.isOnGround];
const lanes = [[1,0],[-1,0],[0,1],[0,0],[0,-1]];
const names = ['front','back','right','stop','left'];
const unload=()=>{
 for(const c of cars)if(c.e.isValid)c.e.remove();
 cars=[];motion=undefined;
};
const sample=(stage)=>log('frame',{stage,rows:cars.map(c=>trace(c.e))});
const move=(c,i)=>{
 const {e,start,yaw,vx,vz}=c;
 if(motion.mode==='step'){
  e.teleport({x:start.x+vx*i,y:start.y,z:start.z+vz*i},{rotation:{x:0,y:yaw}});
 }else{
  const v=e.getVelocity();
  e.applyImpulse({x:vx-v.x,y:0,z:vz-v.z});
  e.setRotation({x:0,y:yaw});
 }
};
system.runInterval(()=>{
 if(!motion)return;
 const t=system.currentTick-motion.start;
 try{
  if(t===25){
    sample('base');
    for(const c of cars)c.e.setProperty('aw:record',true);
  }
  if(t>=36&&t<36+motion.length){
   if(t===36)sample('before');
   for(const c of cars)move(c,t-35);
   if([36,38,42,49,54,58,62].includes(t))sample(t);
  }
  if(t===36+motion.length)sample('end');
  if(t===56+motion.length)sample('rest');
  if(t===76+motion.length){sample('settled');motion=undefined}
 }catch(err){log('fail',{at:t,error:String(err)});motion=undefined}
},1);
system.afterEvents.scriptEventReceive.subscribe(e=>{
 const p=e.sourceEntity;
 if(e.id!=='aw:tread'||p?.typeId!=='minecraft:player')return;
 const [op,mode,deg,speed,label]=e.message.trim().split(/ +/);
 try{
  if(op==='clear'){unload();return}
  if(op==='pad'){for(let i=0;i<26;i++)log('pad',{i,data:'-'.repeat(156)});return}
  if(op==='check'){sample('manual');return}
  if(op==='seat'){
   unload();
   const a=p.dimension.spawnEntity('aw:tread',{x:0.5,y:-60,z:0.5},{initialRotation:0});
   cars=[{e:a}];
   const ok=a.getComponent('minecraft:rideable').addRider(p);
   a.setProperty('aw:record',true);
   log('seat',{ok});
   return;
  }
  if(op==='record'&&cars.length===1){
   const a=cars[0].e;
   a.setProperty('aw:record',false);
   session++;
   let n=session;
   log('seatSetup',{label:mode});
   for(let dt=1;dt<=115;dt++)system.runTimeout(()=>{
    if(n!==session||!a.isValid)return;
    if(dt===4)a.setProperty('aw:record',true);
    const m=p.inputInfo.getMovementVector();
    log('ridden',{i:dt,keys:[fmt(m.x),fmt(m.y)],state:trace(a),riders:a.getComponent('minecraft:rideable').getRiders().length});
   },dt);
   return;
  }
  if(op!=='set'||!['step','push'].includes(mode))return;
  const yaw=Number(deg),m=Number(speed);
  if(!Number.isFinite(yaw+m)||m<0||m>.16)return;
  unload();
  session++;
  const a=yaw*Math.PI/180;
  for(const [i,[forward,right]] of lanes.entries()){
   const start={x:.5+(2-i)*6,y:-60,z:.5};
   const entity=p.dimension.spawnEntity('aw:tread',start,{initialRotation:yaw});
   entity.setRotation({x:0,y:yaw});
   cars.push({e:entity,start,yaw,vx:(-Math.sin(a)*forward-Math.cos(a)*right)*m,vz:(Math.cos(a)*forward-Math.sin(a)*right)*m});
  }
  motion={mode,yaw,speed:m,label,length:m>.08?12:25,start:system.currentTick};
  log('setup',{...motion,lanes:names});
 }catch(err){log('fail',{operation:op,error:String(err)})}
});
log('load');
