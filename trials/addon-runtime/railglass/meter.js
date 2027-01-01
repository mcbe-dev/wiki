import { GameMode,Player,system,world } from '@minecraft/server';

let pilot,cart,view='normal',recording=0;
const rows=[];
const vec=p=>[p.x,p.y,p.z].map(n=>Math.round(n*1e4)/1e4);
function write(kind,...vals){
  const row=[system.currentTick,kind,...vals];
  console.warn('[railglass] '+JSON.stringify(row));
  rows.push(row);
  if(rows.length>420)rows.shift();
}
function clear(){
  recording=0;
  view='normal';
  if(pilot?.isValid)pilot.camera.clear();
  if(cart?.isValid){
    cart.getComponent('minecraft:rideable')?.ejectRiders();
    cart.remove();
  }
  cart=undefined;
}
function snapshot(label){
  if(!cart?.isValid||!pilot?.isValid)return;
  const riding=pilot.getComponent('minecraft:riding')?.entityRidingOn?.id===cart.id;
  write(label,Number(riding),...vec(cart.location),...vec(cart.getVelocity()));
}
function setup(p){
  clear();
  pilot=p;
  world.gameRules.doMobSpawning=false;
  world.gameRules.sendCommandFeedback=false;
  p.teleport({x:3.5,y:-60,z:.5},{rotation:{x:0,y:0}});
  p.setGameMode(GameMode.Survival);
  for(const cmd of ['time set noon','weather clear','gamerule dodaylightcycle false','gamerule doweathercycle false',
    'fill -4 -61 -8 4 -61 48 gray_concrete','fill -3 -61 -8 -3 -61 48 yellow_concrete',
    'fill 3 -61 -8 3 -61 48 yellow_concrete','fill 0 -61 3 0 -61 37 redstone_block',
    'fill 0 -60 1 0 -60 39 golden_rail','setblock 0 -60 2 rail','setblock 0 -60 38 rail',
    'hud @s hide all'])p.runCommand(cmd);
  for(let z=4;z<=40;z+=4){
    p.runCommand('setblock -2 -61 '+z+' white_concrete');
    p.runCommand('setblock 2 -61 '+z+' white_concrete');
  }
  write('ready');
}
system.afterEvents.scriptEventReceive.subscribe(({sourceEntity:p,id,message})=>{
  if(!(p instanceof Player)||id!=='rg:lab')return;
  const [cmd,value]=message.trim().split(/ +/),n=Number(value);
  if(cmd==='start'){setup(p);return;}
  if(pilot?.id!==p.id)return;
  if(cmd==='clear'){clear();p.runCommand('hud @s reset');return;}
  if(cmd==='log'){
    for(let i=0;i<rows.length;i+=6)p.sendMessage('[railglass] '+JSON.stringify(rows.slice(i,i+6)));
    rows.length=0;
    return;
  }
  if(cmd==='cart'){
    clear();
    const z=Number.isFinite(n)&&n>0&&n<40?n:5.5;
    cart=p.dimension.spawnEntity('minecraft:minecart',{x:.5,y:-59.85,z});
    snapshot('spawn');
    view='rear';
    return;
  }
  if(!cart?.isValid)return;
  if(['rear','front','side','high','normal'].includes(cmd)){
    view=cmd;
    if(view==='normal')system.runTimeout(()=>{if(view==='normal'&&p.isValid)p.camera.clear()},2);
  }
  if(cmd==='ride')write('mount',cart.getComponent('minecraft:rideable').addRider(p));
  if(cmd==='exit')cart.getComponent('minecraft:rideable').ejectRiders();
  if(cmd==='lift')cart.teleport({...cart.location,y:-53.5});
  if(cmd==='go'||cmd==='back')cart.applyImpulse({x:0,y:0,z:cmd==='go'?.27:-.27});
  if(cmd==='jump'&&n>=1&&n<=39)cart.teleport({x:.5,y:-59.85,z:n});
  if(cmd==='record'||cmd==='go'||cmd==='back'||cmd==='lift'||cmd==='jump')recording=220;
  if(cmd==='end')recording=0;
  snapshot(cmd);
});
system.runInterval(()=>{
  if(!pilot?.isValid||!cart?.isValid)return;
  if(view!=='normal'){
    const {x,y,z}=cart.location;
    const [dx,dz,yaw]=view==='side'?[-5.4,0,-90]:view==='front'?[0,5.4,180]:[0,-5.4,0];
    const up=view==='high'?3.6:1.53;
    pilot.camera.setCamera('minecraft:free',{location:{x:x+dx,y:y+up,z:z+dz},rotation:{x:view==='high'?22:5,y:yaw}});
  }
  if(recording>0&&recording--%2===0)snapshot('run');
},1);
