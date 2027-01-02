import {EasingType,HudElement,HudVisibility,InputPermissionCategory,ScriptEventSource,system,world} from "@minecraft/server";
import dictionary from "./dictionary.js";
import {deck,key,label,sweep} from "./deck.js";
import {actions,pops,screenTitle} from "./layout.js";
import {aimAt,buy,collect,costOf,fresh,laneLimit,laneX,launch,payout,powerAt,powerGrade,press,read,ringGap,ringReach,skins,step,ticks,upgrades} from "./rules.js";
import {at,decorate,origin,setOrigin,spots} from "./stage.js";
import {waterline} from "./sea-level.js";
import {translator} from "./translate.js";

const saveKey="skipstone:save",stoneType="skipstone:stone",slingType="skipstone:sling",ringType="skipstone:ring",flagType="skipstone:flag";
const homeStep=2.5,eye=1.62,boxHalf=1,morning=1500,locks=["Camera","Movement","Jump","Sneak","Dismount"].map(id=>InputPermissionCategory[id]);
const hidden=Object.values(HudElement).filter(id=>typeof id==="number" && id!==HudElement.TouchControls && id!==HudElement.ToolTips);
let session=null,sling=null;
const resting=new Set();
const report=error=>console.error("Skipstone",String(error),error?.stack);

const save=s=>s.player.isValid && s.player.setDynamicProperty(saveKey,JSON.stringify(s.data));
const play=(s,id,volume=1,pitch=1)=>s.player.playSound(id,{volume,pitch});
const drop=entity=>{ if(entity?.isValid) entity.remove(); };
const spawn=(dimension,type,location)=>dimension.spawnEntity(type,location);
const moveTo=(entity,target)=>{
  const now=entity.location;
  entity.clearVelocity();
  entity.applyImpulse({x:target.x-now.x,y:target.y-now.y,z:target.z-now.z});
};

function lock(player,on) {
  for(const id of locks) player.inputPermissions.setPermissionCategory(id,!on);
  player.onScreenDisplay.setHudVisibility(on ? HudVisibility.Hide : HudVisibility.Reset,on ? hidden : undefined);
}
function slingshot(dimension) {
  if(sling?.isValid) return sling;
  const [found,...extra]=dimension.getEntities({type:slingType});
  extra.forEach(drop);
  return sling=found ?? spawn(dimension,slingType,spots.sling());
}
function pose(s,values) {
  for(const target of [s.sling,s.prop]) if(target?.isValid) for(const [id,value] of Object.entries(values)) target.setProperty("skipstone:"+id,value);
}
const boxSpot=()=>{
  const {x,y,z}=spots.player();
  return {x,y:y+eye-boxHalf,z};
};
const aimCamera=(player,easeOptions)=>player.camera.setCamera("minecraft:free",{location:spots.aimCamera(),facingLocation:spots.aimFocus(),...(easeOptions ? {easeOptions} : {})});

// The invisible box holds the screen. It surrounds the eye, so every click or the touch button reaches it.
function begin(player) {
  const {dimension}=player,data=session?.data ?? read(player.getDynamicProperty(saveKey));
  clear();
  resting.delete(player.id);
  const s=session={player,dimension,data,t:translator(dictionary,player.clientSystemInfo.locale),phase:"aim",since:0,rings:[],lane:0,popSide:"a",pulse:0};
  s.lane=(Math.random()*2-1)*laneLimit*.85;
  lock(player,true);
  player.removeEffect("minecraft:invisibility");
  player.teleport(spots.player(),{rotation:{x:14,y:0}});
  aimCamera(player);
  world.setTimeOfDay(morning);
  s.sling=slingshot(dimension);
  s.prop=spawn(dimension,stoneType,spots.sling());
  s.prop.setProperty("skipstone:held",true);
  s.prop.setProperty("skipstone:shown",true);
  s.box=spawn(dimension,stoneType,boxSpot());
  s.box.nameTag=screenTitle;
  s.box.setProperty("skipstone:sea",origin().y+waterline+.08);
  for(const stone of [s.prop,s.box]) stone.setProperty("skipstone:skin",skins.findIndex(({id})=>id===data.skin));
  pose(s,{aim:0,pull:0});
  s.sling.setProperty("skipstone:phase",1);
  s.deck=deck(s.box);
  paint(s,{view:"wait"});
  s.nextRing=ringGap;
  placeRings(s,0);
  if(data.best>=20) {
    s.flag=null;
    s.flagAt=data.best;
  }
}
function clear() {
  const s=session;
  session=null;
  if(!s) return;
  for(const entity of [s.box,s.prop,s.flag,...s.rings.map(({entity})=>entity)]) drop(entity);
  if(s.sling?.isValid) s.sling.setProperty("skipstone:phase",0);
  if(s.player.isValid) sweep(s.player);
}
function rest(s) {
  const {player}=s;
  clear();
  resting.add(player.id);
  player.camera.clear();
  lock(player,false);
  player.removeEffect("minecraft:invisibility");
  player.teleport(at(0,1,-5),{rotation:{x:8,y:0}});
  player.sendMessage(s.t("again"));
}
// A spot that has not loaded yet is tried again on the next tick, until the stone is almost there.
function placeRings(s,from) {
  for(;s.nextRing<from+64+ringGap/3;s.nextRing+=ringGap) {
    const z=s.nextRing,x=s.lane*(1-Math.exp(-z/34));
    try { s.rings.push({z,x,entity:spawn(s.dimension,ringType,at(x,1.5,z))}); }
    catch { if(z>from+6) return; }
  }
}

const number=value=>String(value).replace(/\B(?=(\d{3})+$)/g,",");
function paint(s,texts) { s.deck.paint(texts); }
function pop(s,id) {
  if(!pops.includes(id)) throw Error("Unknown pop "+id);
  s.popSide=s.popSide==="a" ? "b" : "a";
  paint(s,{pop:id+"_"+s.popSide});
}

function lockAim(s) {
  if(s.phase!=="aim" || s.since<10) return;
  s.aim=aimAt(s.since);
  pose(s,{aim:s.aim});
  s.sling.setProperty("skipstone:phase",2);
  play(s,"random.click",.8,1.3);
  Object.assign(s,{phase:"power",since:0});
}
function fire(s) {
  s.phase="launch";
  s.since=0;
  s.power ??= powerAt(s.since);
  pose(s,{pull:s.power});
  paint(s,{view:"fly",distance:s.t("metre",0),speed:"",coins:"0",best:s.t("best",number(s.data.best)),combo:"",pop:"none"});
  s.box.triggerEvent("skipstone:fly");
  // The chase camera starts from the way the player looks.
  s.player.teleport(s.player.location,{rotation:{x:14,y:0}});
  s.box.teleport(spots.stone());
  s.player.addEffect("minecraft:invisibility",20000000,{amplifier:0,showParticles:false});
}
function takeOff(s) {
  s.flight=launch(s.data.levels,s.aim,s.power,s.lane);
  drop(s.prop);
  s.box.setProperty("skipstone:shown",true);
  s.sling.setProperty("skipstone:phase",3);
  s.sling.setProperty("skipstone:pull",0);
  s.player.camera.setCamera("skipstone:chase",{easeOptions:{easeTime:.45,easeType:EasingType.OutCubic}});
  play(s,"random.bow",1,.7+.4*s.power);
  pop(s,"launch_"+s.flight.grade);
  if(s.flight.grade==="perfect") play(s,"random.levelup",.5,1.4);
  Object.assign(s,{phase:"fly",since:0});
}
function splash(s,strength) {
  const spot=at(s.flight.x,waterline+.06,s.flight.z);
  try {
    s.dimension.spawnParticle("skipstone:ripple",spot);
    s.dimension.spawnParticle(strength>1 ? "skipstone:burst_gold" : "skipstone:burst",spot);
  } catch {}
}
function fly(s) {
  const {flight}=s;
  if(s.pressed.includes("tap")) {
    const grade=press(flight);
    if(grade==="early") { pop(s,"early"); play(s,"note.bass",.4,.8); }
    else if(grade) play(s,"random.click",.4,1.6);
  }
  for(const event of step(flight)) {
    if(event.type==="skip") {
      splash(s,event.grade==="perfect" ? 2 : 1);
      play(s,"random.splash",.35,1.2);
      if(event.grade!=="plain") {
        pop(s,event.grade);
        play(s,"note.pling",.6,Math.min(2,.9+.1*event.combo));
      }
    } else {
      splash(s,1);
      play(s,"random.splash",.8,.7);
      pop(s,"early");
      paint(s,{pop:"none"});
    }
  }
  moveTo(s.box,at(flight.x,Math.max(flight.y,flight.done ? -3 : 0)+.25,flight.z));
  const reach=ringReach(s.data.levels);
  s.rings=s.rings.filter(item=>{
    if(flight.z<item.z-flight.speed/2) return true;
    if(!flight.done && Math.abs(item.x-flight.x)<=reach) {
      collect(flight);
      pop(s,"ring");
      play(s,"random.orb",.7,1.1+.05*(flight.rings%10));
      try { s.dimension.spawnParticle("skipstone:burst_gold",item.entity.location); } catch {}
    }
    drop(item.entity);
    return false;
  });
  if(!flight.done) placeRings(s,flight.z);
  if(s.flagAt && !s.flag && s.flagAt<flight.z+64 && flight.z<s.flagAt) {
    try { s.flag=spawn(s.dimension,flagType,at(0,waterline,s.flagAt)); } catch {}
  }
  for(const ahead of [32,64,96,128]) decorate(s.dimension,flight.z+ahead);
  if(s.since%4===0) world.setTimeOfDay(Math.min(12700,morning+Math.floor(flight.z*11)));
  if(s.since%2===0) paint(s,{distance:s.t("metre",number(Math.floor(flight.z))),speed:s.t("speed",Math.round(flight.speed*72)),
    coins:number(flight.rings),combo:flight.combo>1 ? s.t("combo",flight.combo) : ""});
  if(flight.sunk>16) finish(s);
}
function finish(s) {
  const won=payout(s.flight,s.data);
  s.won=won;
  save(s);
  const p=won.parts;
  paint(s,{total:s.t("metre",number(won.distance)),record:won.record ? "y" : "n",
    unlock:won.unlocked.length ? s.t("unlocked",s.t("skin."+won.unlocked.at(-1))) : "",
    value_distance:"+"+p.distance,value_skips:"x"+s.flight.skips+"   +"+p.skips,value_rings:"x"+s.flight.rings+"   +"+p.rings,value_combo:"x"+s.flight.bestCombo+"   +"+p.combo,
    earned:"+"+number(won.coins),pop:"none"});
  shop(s);
  if(!s.opened) {
    s.player.sendMessage(s.t("closed",number(won.distance),number(won.coins)));
    return restart(s);
  }
  paint(s,{view:"result"});
  play(s,won.record ? "random.levelup" : "random.orb",.8,won.record ? 1 : .8);
  Object.assign(s,{phase:"result",since:0,home:false});
}
function shop(s) {
  const {data,t}=s,texts={wallet:number(data.coins)};
  for(const [id,{max}] of Object.entries(upgrades)) {
    const level=data.levels[id],cost=costOf(id,level);
    texts["level_"+id]=t("level",level);
    texts["cost_"+id]=cost===null ? t("max") : number(cost);
    texts["can_"+id]=cost===null ? "max" : data.coins>=cost ? "yes" : "no";
    texts["bar_"+id]="p"+Math.round(level/max*100);
  }
  for(const {id,need} of skins) {
    const state=data.best<need ? "lock" : data.skin===id ? "on" : "own";
    texts["skin_"+id]=state;
    texts["skinText_"+id]=t("skin."+state,need);
  }
  paint(s,texts);
}
// The opaque result screen is already up, so the trip home and its chunk loading stay out of sight.
// The box flies back with its rider. The player trails it by one tick, and the game closes the screen when the two are too far apart:
// a teleport or a step of 6 blocks loses the screen, and 4 blocks lost it once. The buttons work on the way.
function goHome(s) {
  if(s.since<10) return;
  if(s.since===10) {
    s.rings.forEach(({entity})=>drop(entity));
    s.rings=[];
    drop(s.flag);
    s.box.setProperty("skipstone:shown",false);
    aimCamera(s.player);
    world.setTimeOfDay(morning);
  }
  // The seat hangs below the box, so the box stops high enough to keep the rider out of the planks.
  const now=s.box.location,home=spots.player(),way={x:home.x-now.x,y:home.y+2-now.y,z:home.z-now.z};
  const far=Math.hypot(way.x,way.y,way.z),part=Math.min(1,homeStep/far);
  if(far<.1) {
    s.box.clearVelocity();
    s.home=true;
  } else moveTo(s.box,{x:now.x+way.x*part,y:now.y+way.y*part,z:now.z+way.z*part});
}
function restart(s) {
  // Cut short on the way home, the rest of the trip is a teleport: the fade then also covers the dock while it loads.
  // A running fade ignores the next one, so its length is set here once.
  const {x,z}=s.player.location,home=spots.player(),far=Math.hypot(x-home.x,z-home.z)>48;
  s.player.camera.fade({fadeColor:{red:.04,green:.16,blue:.24},fadeTime:{fadeInTime:0,holdTime:far ? 2 : .4,fadeOutTime:.5}});
  Object.assign(s,{phase:"leave",since:0});
  s.opened=false;
  drop(s.box);
}
function leave(s) {
  if(s.since===3) s.player.teleport(spots.player(),{rotation:{x:14,y:0}});
  if(s.since<4) return;
  const loaded=s.dimension.getBlock(at(0,0,-5)) && s.dimension.getEntities({type:slingType}).length;
  if(!loaded && s.since<100) return;
  begin(s.player);
}
function result(s) {
  if(!s.home) goHome(s);
  for(const id of s.pressed) {
    if(id==="retry") return restart(s);
    if(id==="rest") return rest(s);
    if(id==="shop" || id==="back") {
      paint(s,{view:id==="shop" ? "shop" : "result"});
      play(s,"random.click",.4,1.2);
    }
    if(id.startsWith("buy_")) {
      if(buy(s.data,id.slice(4))) { save(s); shop(s); play(s,"random.levelup",.4,1.6); }
      else play(s,"note.bass",.5,.8);
    }
    if(id.startsWith("skin_")) {
      const skin=skins.find(item=>item.id===id.slice(5));
      if(s.data.best<skin.need) { play(s,"note.bass",.5,.8); continue; }
      s.data.skin=skin.id;
      save(s);
      shop(s);
      play(s,"random.pop",.6,1.2);
    }
  }
}

function update() {
  const s=session;
  if(!s) return;
  if(!s.player.isValid) return clear();
  s.since++;
  s.pressed=s.box?.isValid && s.opened ? s.deck.presses() : [];
  if(s.phase==="aim") {
    pose(s,{aim:aimAt(s.since)});
    s.player.onScreenDisplay.setActionBar(s.t("aim"));
  } else if(s.phase==="power") {
    s.now=powerAt(s.since);
    pose(s,{pull:s.now});
    s.player.onScreenDisplay.setActionBar(s.t("power"));
  } else if(s.phase==="opening") {
    if(s.since>20) Object.assign(s,{phase:"power",since:0,power:undefined});
  } else if(s.phase==="launch") {
    if(s.since===2) s.box.getComponent("minecraft:rideable")?.addRider(s.player);
    if(s.since>=5) takeOff(s);
  } else if(s.phase==="fly") fly(s);
  else if(s.phase==="result") result(s);
  else if(s.phase==="leave") leave(s);
  // Wiki rule COL-51: a factory inside a factory-created control stays empty until a slot changes.
  if(s.opened && session===s && s.since%10<2) paint(s,{pulse:String(s.pulse=(s.pulse+1)%100)});
  if(s.phase==="aim" || s.phase==="power") for(const z of [0,32,64,96]) decorate(s.dimension,z);
}

world.beforeEvents.playerInteractWithEntity.subscribe(event=>{
  const {player,target}=event,s=session;
  if(target.typeId===slingType) {
    event.cancel=true;
    if(!s && resting.has(player.id)) system.run(()=>begin(player));
    return;
  }
  if(target.typeId!==stoneType) return;
  if(s?.player.id===player.id && s.box.id===target.id) {
    if(s.phase==="power" && s.since>=8) {
      // The screen may open: this press is the launch.
      s.power=powerAt(s.since);
      s.phase="opening";
      s.since=0;
      return;
    }
    if(s.phase==="opening") return;
    event.cancel=true;
    system.run(()=>lockAim(s));
  } else event.cancel=true;
});
world.afterEvents.entityHitEntity.subscribe(({damagingEntity,hitEntity})=>{
  if(session?.player.id===damagingEntity.id && session.box?.id===hitEntity.id) lockAim(session);
});
world.afterEvents.entityContainerOpened.subscribe(({entity})=>{
  const s=session;
  if(s?.box?.id!==entity.id) return;
  s.opened=true;
  if(s.phase==="opening" || s.phase==="power") fire(s);
});
world.afterEvents.entityContainerClosed.subscribe(({entity})=>{
  const s=session;
  if(!s || !s.opened || s.box?.id!==entity.id) return;
  s.opened=false;
  console.warn("Skipstone: screen closed during",s.phase);
  if(s.phase==="result") system.run(()=>session===s && restart(s));
});
world.afterEvents.playerLeave.subscribe(({playerId})=>{
  resting.delete(playerId);
  if(session?.player.id===playerId) clear();
});
world.afterEvents.playerSpawn.subscribe(({player,initialSpawn})=>{
  if(!initialSpawn) return;
  sweep(player);
  lock(player,false);
  player.camera.clear();
  player.removeEffect("minecraft:invisibility");
  if(origin()) system.runTimeout(()=>arrive(player),20);
});
function arrive(player,tries=0) {
  if(!player.isValid || !origin()) return;
  if(session) { resting.add(player.id); return player.sendMessage(translator(dictionary,player.clientSystemInfo.locale)("busy")); }
  const {dimension}=player;
  if(tries===0) player.teleport(at(0,2,-5));
  decorate(dimension,0);
  if(!dimension.getBlock(at(0,0,-5))?.typeId?.includes("planks")) {
    if(tries<60) system.runTimeout(()=>arrive(player,tries+1),5);
    return;
  }
  try { begin(player); } catch(error) { report(error); rest(session ?? {player,t:translator(dictionary,player.clientSystemInfo.locale)}); }
}
// Entities left over from a closed game.
world.afterEvents.entityLoad.subscribe(({entity})=>system.run(()=>{
  if(!entity.isValid || ![stoneType,ringType,flagType].includes(entity.typeId)) return;
  const mine=[session?.box,session?.prop,session?.flag,...(session?.rings ?? []).map(item=>item.entity)];
  if(!mine.some(other=>other?.id===entity.id)) entity.remove();
}));
world.afterEvents.entitySpawn.subscribe(({entity})=>{
  if(!entity.isValid || entity.typeId!=="minecraft:item") return;
  if([key,label].includes(entity.getComponent("minecraft:item")?.itemStack.typeId)) entity.remove();
});
system.afterEvents.scriptEventReceive.subscribe(({id,sourceEntity:player,sourceType,message})=>{
  if(id==="skipstone:world" && sourceType===ScriptEventSource.Server && !origin()) return setOrigin(JSON.parse(message));
  if(!player) return;
  if(id==="skipstone:here") {
    const {x,y,z}=player.location;
    setOrigin({x:Math.floor(x),y:Math.floor(y),z:Math.floor(z)});
    arrive(player);
  } else if(id==="skipstone:reset") {
    player.setDynamicProperty(saveKey,JSON.stringify(fresh()));
    if(session?.player.id===player.id) { session.data=fresh(); begin(player); }
  }
});
system.runInterval(()=>{
  try { update(); } catch(error) {
    report(error);
    const s=session;
    if(s?.player.isValid) rest(s);
    else clear();
  }
},1);
