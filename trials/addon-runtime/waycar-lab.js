import { EquipmentSlot, GameMode, ItemStack, Player, system, world } from '@minecraft/server';
import { onTrip, landing, parse } from './waycar.js';

const home={x:0.5,y:64,z:0.5}, end={x:10.5,y:64,z:0.5};
let p,car,box,guest,expire=false,busy=false;
const log=(...data)=>console.warn('[way] '+JSON.stringify([system.currentTick,...data]));
const pos=e=>e?.isValid ? [e.location.x,e.location.y,e.location.z].map(x=>+x.toFixed(3)):null;
const alias=e=>!e?'none':e.id===p?.id?'pilot':e.id===car?.id?'car':e.id===box?.id?'box':e.id===guest?.id?'guest':'other';
const mounted=e=>e?.isValid?alias(e.getComponent('minecraft:riding')?.entityRidingOn):null;
const rail=()=>car.getComponent('minecraft:rideable');
const sample=(stage,op,age)=>log(stage,op,age,pos(car),pos(p),pos(box),pos(guest),
  car?.isValid?rail().getRiders().map(alias):[],mounted(p),mounted(box),mounted(guest));
const later=(stage,op)=>{
  sample(stage,op,0);
  for(const age of [1,5,16]) system.runTimeout(()=>sample(stage,op,age),age);
};
onTrip((stage,value)=>{
  log('ui',stage,value??null);
  if(stage==='open'&&expire){
    expire=false;
    system.runTimeout(()=>{
      rail().ejectRider(p);
      log('during',mounted(p));
    },5);
  }
  if(stage==='result'||stage==='cancel')later('form',value);
});

function reset(){
  if (!box?.isValid) return;
  rail().ejectRiders();
  car.teleport(home,{rotation:{x:0,y:0}});
  p.teleport({x:0.5,y:64,z:3.5},{rotation:{x:6,y:180}});
  box.teleport({x:-1.5,y:64,z:0.5});
  p.getComponent('minecraft:equippable').setEquipment(EquipmentSlot.Mainhand,new ItemStack('aw:waypad'));
  system.runTimeout(()=>{
    const ok1=rail().addRider(box),ok2=rail().addRider(p);
    log('board',ok1,ok2);
  },3);
}
function start(){
  if(car?.isValid)return;
  p.setGameMode(GameMode.Creative);
  world.gameRules.doMobSpawning=false;
  world.gameRules.sendCommandFeedback=false;
  for(const cmd of ['time set noon','weather clear','gamerule dodaylightcycle false',
    'gamerule doweathercycle false','fill -10 63 -8 22 63 13 smooth_stone',
    'fill -10 64 -8 22 69 13 air','fill -1 63 -1 1 63 1 cyan_concrete',
    'fill 9 63 -1 11 63 1 orange_concrete','fill 9 63 6 11 63 8 blue_concrete',
    'fill 9 66 6 11 66 8 red_concrete','setblock 10 64 -6 red_concrete',
    'setblock 17 63 1 air','fill -8 63 -1 -6 63 1 white_concrete']) p.runCommand(cmd);
  p.teleport({x:0.5,y:64,z:3.5},{rotation:{x:6,y:180}});
  car=p.dimension.spawnEntity('aw:waycar',home);
  car.setRotation({x:0,y:0});
  guest=p.dimension.spawnEntity('aw:parcel',{x:0.5,y:64,z:7.5});
  system.runTimeout(()=>{
    box=rail().getRiders()[0];
    sample('start','auto',0);
    if(!box?.isValid)return;
    reset();
    system.runTimeout(()=>sample('ready','home',10),10);
  },8);
}
function raw(op){
  const low=op==='low',wall=op==='wall';
  const point=low?{...end,z:7.5}:wall?{...end,z:-5.5}:end;
  sample('before',op,0);
  let result;
  switch(op){
    case 'pilot': result=p.tryTeleport(point,{checkForBlocks:true});break;
    case 'passenger':result=box.tryTeleport(point,{checkForBlocks:true});break;
    case 'plain': car.teleport(point);break;
    case 'command': result=car.runCommand('tp @s 10.5 64 0.5').successCount;break;
    default:result=car.tryTeleport(point,{checkForBlocks:true,keepVelocity:false});
  }
  log('raw',op,result??null);
  later('after',op);
}
function suite(){
  if(busy)return;
  busy=true;
  const ops=['pilot','passenger','plain','command','try','wall','low'];
  const next=()=>{
    reset();
    const op=ops.shift();
    if(!op){busy=false;log('done');return;}
    system.runTimeout(()=>raw(op),12);
    system.runTimeout(next,40);
  };
  next();
}
function checks(){
  for (const input of ['10 64 0','10 64 7','0 64 7','16 64 0','49 64 0','-7 64 0','10 64 0 hello','9.5 64 0','10 318 0','0 64 0']){
    const pt=parse(input);
    log('test',input,pt?landing(car,pt)??'ok':'syntax');
  }
  const loc={x:16000,y:64,z:16000};
  log('far',p.dimension.isChunkLoaded(loc));
}
system.afterEvents.scriptEventReceive.subscribe(({id,message,sourceEntity:player})=>{
  if(id!=='aw:way'||!(player instanceof Player))return;
  p=player;
  const [op,param]=message.split(' ');
  if(op==='start')start();
  if(op==='reset')reset();
  if(op==='suite')suite();
  if(op==='check')checks();
  if(op==='expire')expire=true;
  if(op==='status')sample('status',param??'',0);
  if(op==='raw')raw(param);
  if(op==='view'){
    p.runCommand('hud @s hide all');
    const view={
      all:'5.5 76 15 facing 5.5 64.3 1',
      home:'-3 67 -4 facing 0.5 65 0.5',
      end:'7 67 -4 facing 10.5 65 0.5',
      low:'6 66 4 facing 10.5 65 7.5',
      pilot:'6 69 9 facing 5.5 64.6 0.5',
      spare:'-10.5 67 -4 facing -6.5 65 0.5'
    };
    if(view[param]) p.runCommand('camera @s set minecraft:free pos '+view[param]);
  }
  if(op==='clean'){p.runCommand('camera @s clear');p.runCommand('hud @s reset');}
});
