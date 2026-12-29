import { GameMode, Player, system, world } from '@minecraft/server';

let owner,unit,group,kind,post,started,scan,automatic,firstTick,batch;
const log=(...a)=>console.warn('[dock] '+JSON.stringify([system.currentTick,...a]));
const r=n=>Number(n.toFixed(5));
const xyz=v=>[r(v.x),r(v.y),r(v.z)];
function mark(label) {
  if(!unit?.isValid||!owner?.isValid)return;
  const seats=unit.getComponent('minecraft:rideable')?.getRiders()??[];
  const mv=owner.inputInfo.getMovementVector();
  log(label,kind,post,system.currentTick-started,...xyz(unit.location),...xyz(unit.getVelocity()),
    ...xyz(owner.location),r(mv.y),seats.map(a=>xyz(a.location)),r(unit.getRotation().y));
}
function discard() {
  if(unit?.isValid)unit.getComponent('minecraft:rideable')?.ejectRiders();
  for(const e of group??[])if(e.isValid)e.remove();
  if(unit?.isValid)unit.remove();
  unit=undefined;scan=false;
}
function place(base,pillar,limit=2,yaw=0) {
  discard();
  const p=owner,d=p.dimension;
  p.runCommand('camera @s clear');
  p.teleport({x:0.5,y:64,z:-5.5},{rotation:{x:6,y:0}});
  kind=base; post=pillar;
  unit=d.spawnEntity('aw:fender_'+(base==='solo'?pillar:kind),{x:0.5,y:64,z:0.5});
  unit.setRotation({x:0,y:yaw});
  group=[];
  const rider=unit.getComponent('minecraft:rideable');
  if(rider)for(let i=0;i<limit;i++) {
    const q=d.spawnEntity('aw:fender_'+post,{x:0.5+i*3,y:67,z:5.5});
    group.push(q);
    if(!rider.addRider(q))log('rejected',base,post,i);
  }
  started=system.currentTick;
  mark('placed');
}
const suite=[
  ['close','post',0], ['close','soft'], ['close','post',1],['close','post'],['close','weak'],
  ['close','off'],['close','float'],['close','marker'],['left','post'],['center','post'],
  ['far','post'],['high','post'],['edge','post'],['inset','post'],['clear','post'],
  ['pass','post'],['lazy','post'],['light','post'],['push','post'],['close','repulse'],
  ['block','post'],['blockfar','post'],['screen','post'],['zero','post'],['stacked','post'],
  ['small','post'],['direct','post'],['tight','post'],['bar','post'],['doors','post']
];

const sweep=[
  ['inset','post',0],['inset','post',1],['inset','post'],['inset','off'],['inset','weak'],
  ['inset','float'],['inset','soft'],['inset','marker'],['inset','repulse'],['mirror','post'],
  ['edge','post'],['clear','post'],['narrow','post'],['up','post'],['floor','post'],
  ['blank','post'],['locked','post'],['rock','post'],['driftpush','post'],['damp','post'],['skip','post'],
  ...['d002','d005','d02','d05','d10','d20','d30','d40','d49','d50','d51','d60','d75'].map(k=>[k,'post']),
  ['clear','post',2,45],['narrow','post',2,45],['up','post',2,45],['apart','post',2,45],
  ['doors','post',2,45],['brace','post',2,0],['brace','post',2,15],['brace','post',2,30],
  ['brace','post',2,45],['brace','post',2,90],['drift','post',2,0]
];

system.afterEvents.scriptEventReceive.subscribe(e=>{
  if(e.id!=='aw:dock'||!(e.sourceEntity instanceof Player))return;
  const p=e.sourceEntity;
  const [op,a,b,c,h]=e.message.split(' ');
  if(op==='start') {
    owner=p;
    world.gameRules.doMobSpawning=false;
    world.gameRules.sendCommandFeedback=false;
    for(const cmd of ['fill -40 63 -16 40 63 16 smooth_stone',
      'fill 0 63 -16 0 63 16 cyan_concrete','fill -40 63 0 40 63 0 orange_concrete',
      'setblock 0 63 0 white_concrete','time set noon','gamerule dodaylightcycle false',
      'weather clear','gamerule doweathercycle false','hud @s hide all'])p.runCommand(cmd);
    p.setGameMode(GameMode.Survival);
    p.teleport({x:0.5,y:64,z:-5.5},{rotation:{x:6,y:0}});
    log('ready');return;
  }
  if(p.id!==owner?.id)return;
  if(op==='suite'||op==='sweep') { discard();batch=op==='suite'?suite:sweep;automatic=Number(a||0);return; }
  if(op==='put') { automatic=undefined; place(a,b||'post',Number(c??2),Number(h||0)); }
  else if(op==='turn') {unit.setRotation({x:0,y:Number(a)});started=system.currentTick;mark('turned');}
  else if(op==='check')mark(a||'check');
  else if(op==='lift') { automatic=undefined; discard(); }
  else if(op==='reset')p.runCommand('camera @s clear');
  else if(op==='watch'){
    mark(a||'watch');
    p.runCommand('camera @s set minecraft:free pos 0.5 71 6.5 facing 0.5 64.8 0.5');
  } else if(op==='wide'){
    mark(a||'wide');
    p.runCommand('camera @s set minecraft:free pos 0.5 80 4.5 facing 0.5 64 0.5');
  } else if(op==='lane') {
    p.runCommand('camera @s clear');
    const x=Number(a||2.5);
    p.teleport({x,y:64,z:-3.5},{rotation:{x:0,y:0}});
    firstTick=system.currentTick;
    scan=true;mark('lane');
  } else if(op==='push') {
    unit.applyImpulse({x:Number(a||0),y:0,z:Number(b||0.08)});
    started=system.currentTick;
    mark('pushed');
  } else if(op==='stop') { scan=false; automatic=undefined; mark('stop'); }
});
system.runInterval(()=>{
  if(unit?.isValid&&owner?.isValid) {
    const t=system.currentTick-started;
    if([1,2,4,8,12,20,40,60,100,160,240].includes(t))mark('sample');
    if(t===60&&automatic!==undefined)discard();
    if(scan){
      if(system.currentTick-firstTick>240)scan=false;
      else if(owner.inputInfo.getMovementVector().y!==0)mark('walk');
    }
  }
  if(automatic===undefined)return;
  if(!unit?.isValid) {
    if(automatic>=batch.length) {automatic=undefined; log('done'); return;}
    const [a,b,c,h]=batch[automatic++];
    place(String(a),String(b),Number(c??2),Number(h??0));
  }
},1);
