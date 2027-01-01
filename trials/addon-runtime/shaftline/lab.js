// Destructive setup only for a disposable flat world. Omitted from the demo.
import { GameMode, ItemStack, Player, system, world } from '@minecraft/server';
import { observe } from './main.js';

let run;
const n = x => +x.toFixed(3);
const vector = v => [n(v.x),n(v.y),n(v.z)];
const health = p => p.getComponent('minecraft:health');
function sample(p) {
  return [system.currentTick,...vector(p.location),...vector(p.getVelocity()),+p.isOnGround,
    p.getEffect('slow_falling')?.duration??0,n(health(p).currentValue)];
}

function setup(p,scene) {
  run=undefined;
  const cmd=line=>p.runCommand(line);
  const block=(x,y,z,id)=>cmd('setblock '+[x,y,z,id].join(' '));
  cmd('fill -12 64 -4 14 78 20 air');
  cmd('fill -12 63 -4 14 63 20 stone');
  cmd('fill -2 63 -1 2 63 1 polished_andesite');
  block(0,63,0,'cyan_concrete');
  const start={x:0.5,y:scene==='down'?70:64,z:0.5};
  let [x,y,z,kind]=[0,69,9,'oak_log'];
  if (scene==='down') {
    block(0,69,0,'cyan_concrete');
    y=63;
  }
  if (scene==='mine' || scene==='quarry') y=68;
  if (scene==='short') [y,z]=[64,3];
  if (scene==='east') [x,y,z,kind]=[10,64,0,'spruce_log'];
  if (scene==='diagonal') [x,y,z,kind]=[-7,68,7,'stripped_dark_oak_log'];
  if (scene==='far') [y,z]=[66,17];
  if (scene==='stone') kind='stone';
  if (['bottom','top','stairs'].includes(scene)) y=64;
  block(x,y,z,kind);
  if (scene==='wall') cmd('fill -1 64 4 1 73 4 stone');
  if (scene==='roof') block(x,y+2,z,'orange_concrete');
  if (scene==='overhang') block(0,69,4,'orange_concrete');
  if (scene==='stairs') block(0,64,4,'oak_stairs');
  if (['bottom','top'].includes(scene)) block(0,64,4,'oak_slab ["minecraft:vertical_half"="'+scene+'"]');
  for (const k of ['slow_falling','jump_boost','speed','regeneration','resistance']) p.removeEffect(k);
  health(p).resetToMaxValue();
  p.setGameMode(GameMode.Survival);
  const bag=p.getComponent('minecraft:inventory').container;
  bag.setItem(0,new ItemStack('shaft:reel'));
  bag.setItem(1,undefined);
  p.selectedSlotIndex=0;
  const targetY=scene==='down'?y+0.995:y+0.5;
  const rotation={x:Math.atan2(start.y+1.62-targetY,Math.hypot(x,z))*180/Math.PI,y:Math.atan2(-x,z)*180/Math.PI};
  p.teleport(start,{rotation});
  p.clearVelocity();
  const piece=p.dimension.getBlock({x:0,y:64,z:4});
  run={scene,owner:p.id,rows:[],setup:[x,y,z,kind,piece.typeId,piece.permutation.getAllStates()]};
}

observe((p,type,...args)=>{
  const r=run;
  if (!r || p.id!==r.owner) return;
  const read=sample(p);
  if (type==='step') {
    r.rows.push(read);
    const i=args[0];
    if (i===12 && r.scene==='newWall') p.runCommand('fill -1 67 6 1 73 6 orange_concrete');
    if (i===14 && r.scene==='lost') p.runCommand('setblock 0 69 9 air');
    if (i===17 && ['drop','unbraked'].includes(r.scene)) p.selectedSlotIndex=1;
  } else {
    r[type]=[...args,read];
    if(type==='stop' && ['mine','quarry'].includes(r.scene)) {
      r.rest=[];
      for(let i=1;i<=8;i++) system.runTimeout(()=>{
        if(run===r && p.isValid) r.rest.push(sample(p));
      },i);
    }
    if (type==='stop' && r.scene==='unbraked') p.removeEffect('slow_falling');
  }
});
world.afterEvents.entityHurt.subscribe(e=>{
  if (!run || run.owner!==e.hurtEntity.id) return;
  (run.hurt??=[]).push([system.currentTick,e.damageSource.cause,n(e.damage)]);
});
// Read immediate samples and independent subsequent ticks without starting the reel.
function control(p,mode,send) {
  setup(p,mode);
  const t=run;
  const body=mode.startsWith('stand_') ? p.dimension.spawnEntity('minecraft:armor_stand',{x:2.5,y:64,z:0.5}) : p;
  system.runTimeout(()=>{
    const first=system.currentTick;
    const rows=[];
    function capture(tag) {
      const {x,y,z}=body.location;
      const support=body.dimension.getBlock({x:Math.floor(x),y:Math.floor(y-0.02),z:Math.floor(z)});
      rows.push([system.currentTick-first,tag,...vector(body.location),...vector(body.getVelocity()),
        +body.isOnGround,+body.isFalling,support.typeId]);
    }
    capture('before');
    const air=mode.startsWith('air');
    if(!air) {
      body.applyImpulse({x:0.3,y:0.2,z:0.1});
      capture('impulse1');
      body.applyImpulse({x:-0.1,y:0.1,z:0.2});
      capture('impulse2');
      if(mode.endsWith('brake')) {
        body.clearVelocity();
        capture('clear');
      }
    }
    let tick=0;
    function measure() {
      if (!body.isValid || run!==t) return;
      if (air && (tick===0 || (mode==='air12' && tick<12))) {
        body.tryTeleport({x:0.5,y:69,z:0.5},{checkForBlocks:true,keepVelocity:false});
        capture('lift');
      } else if (tick<=6 || tick===12 || tick===13 || tick===17 || tick===24 || tick===32) {
        capture('later');
      }
      if(++tick<=32) system.runTimeout(measure,1);
      else {
        if(body!==p) body.remove();
        for(let i=0;i<rows.length;i+=6) send({probe:mode,index:i,rows:rows.slice(i,i+6)});
      }
    }
    measure();
  },12);
}

system.afterEvents.scriptEventReceive.subscribe(e=>{
  const p=e.sourceEntity;
  if (e.id!=='shaft:test' || !(p instanceof Player)) return;
  const out=data=>p.sendMessage('Shaft '+JSON.stringify(data));
  try {
    if (e.message==='report') {
      if(run) {
        const {owner,rows,...summary}=run;
        out({...summary,count:rows.length,after:sample(p)});
        for(let i=0;i<rows.length;i+=8) out([run.scene,i,rows.slice(i,i+8)]);
      }
      return;
    }
    if (['air1','air12','player_pulse','player_brake','stand_pulse','stand_brake'].includes(e.message)){
      control(p,e.message,out);
      return;
    }
    if (e.message==='velocity') {
      const before=sample(p);
      p.applyImpulse({x:0.3,y:0.2,z:0.1});
      const first=sample(p);
      p.applyImpulse({x:-0.1,y:0.1,z:0.2});
      const second=sample(p);
      p.clearVelocity();
      out({velocity:[before,first,second,sample(p)]});
      return;
    }
    setup(p,e.message);
  } catch(err) { out({error:String(err)}); }
});
