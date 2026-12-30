import {world,system,ItemStack,HudElement,HudVisibility,InputPermissionCategory,ScriptEventSource} from "@minecraft/server";
import {MARK,TAG,eventIn,eventOut,frame,changes,startID,decodeEvent,slotReaders,refreshTicks,refreshMark} from "./layout.js";
import {controls,spot} from "./controls.js";
import dictionary from "./dictionary.js";
import {translator} from "./translate.js";
import {installGuard,protect} from "./guard.js";
import {budget,challenges,digChips,duration,implants,mirror,moduleMax,modulePrice,relics,tips,trialChips,trialGoal} from "./exploration.js";
import {awayHours,burstMs,bursting,cargoSeconds,chargeFull,cometMs,comboMs,depthMax,doubleStar,earnedSeals,goalState,learnable,mastered,nextNature,nextStars,routed,sealed,starPoints,talentMax,talentPrice,talents,totalDepth,turnPrice,vowChoices,vowed} from "./progress.js";
import {act,automate,bulkModes,clearEffects,combo,comet,cometChance,complete,crystal,finished,fmt,hold,impactFields,levelText,maxLevel,maxStars,message,nearMilestone,order,power,preview,price,prismAt,prismValue,rateText,read,sectors,settle,start,tick,tools,vowRate} from "./game.js";

const ID="starwell:console", KEY="starwell:save";
const sessions=new Map();
let serial=0;
const lock=controls(InputPermissionCategory,HudElement,HudVisibility);
installGuard(sessions,ID);
const bag=e=>e.getComponent("minecraft:inventory")?.container;
function marker(i) {
  const button=new ItemStack("minecraft:paper");
  button.nameTag="SW"+i;
  button.setLore([MARK]);
  return button;
}
function showTitle(s,title=s.title) {
  s.title=title;
  lock.sync(s);
  s.player.onScreenDisplay.setTitle("SW:"+(title==="cover" ? title : title+s.g.zone),{fadeInDuration:0,fadeOutDuration:0,stayDuration:1728000});
}
function save(s) {
  if (s.player.isValid) s.player.setDynamicProperty(KEY,JSON.stringify(s.g));
}
function send(s,action,data=null) {
  system.sendScriptEvent(eventIn,JSON.stringify([s.player.id,s.token,action,data]));
}
function requestScreen(s) {
  s.token=++serial;
  s.mode="pending";
  s.queue=[];
  s.open=false;
  s.deadline=s.age+12;
  s.u.menu=3;
  s.last=frame([],3,0,s.g.zone);
  showTitle(s,"ready");
  send(s,"open",s.g.zone);
}
function entityTitle(s,title="launch") {
  if(s.mode!=="entity") send(s,"close");
  const old=s.box,p=s.player;
  s.mode="entity";
  s.queue=[];
  s.open=false;
  s.u.menu=0;
  s.box=p.dimension.spawnEntity(ID,spot(p));
  s.box.nameTag=TAG;
  s.last=[];
  render(s,Date.now());
  showTitle(s,title);
  if(old?.isValid) old.remove();
}
function pauseVirtual(s) {
  clearEffects(s.u);
  s.mode="paused";
  s.open=false;
  s.u.menu=0;
  s.queue=[];
  save(s);
  showTitle(s,"pause");
  send(s,"close");
}
function paint(c,i,value) {
  if(value===null) return c.setItem(i);
  if(typeof value==="number") return c.setItem(i,marker(value));
  const item=new ItemStack("minecraft:paper");
  item.nameTag=value;
  c.setItem(i,item);
}
function taken(c,last) {
  const pressed=[];
  last.forEach((value,i)=>{
    if(typeof value!=="number" || c.getSlot(i).hasItem()) return;
    c.setItem(i,marker(value));
    pressed.push(value);
  });
  return pressed;
}
function render(s,now) {
  const {g,u,box,cache}=s,t=u.t;
  const set=(i,t)=>{
    const text=String(t);
    if(cache[i]===text) return;
    cache[i]=text;
    if(slotReaders.includes(i)) s.refresh=refreshTicks;
  };
  settle(g,u,now);
  const n=combo(u,now), last=g.zone===sectors.length-1;
  set(15,fmt(g.dust)+refreshMark(s.refresh));
  set(16,t("rate",rateText(g))); set(17,t("power",fmt(power(g))));
  const boosted=!u.trial && bursting(u,now),goal=goalState(g);
  set(18,goal.done ? t("goalready",goal.chips) : t(goal.key)+"   "+goal.value+"/"+goal.need);
  set(92,100-Math.floor(goal.value/goal.need*100));
  set(98,"+"+goal.chips);
  set(94,boosted ? 100-Math.ceil((u.burst-now)/burstMs(g)*100) : chargeFull-g.charge);
  set(19,message(g,u,now));
  const funded=g.dust>=price(g),relic=g.records[g.zone]>0,ended=last && complete(g);
  set(20,ended ? 0 : funded && !relic ? 100 : Math.max(0,100-Math.floor(g.dust/price(g)*100)));
  set(21,ended ? fmt(g.dust) : funded && !relic ? t("needrelic") : fmt(g.dust)+" / "+fmt(price(g)));
  set(22,!relic ? t("find") : last ? t(ended?"done":"newstar") : t("travel",t(sectors[g.zone+1].name)));
  set(23,g.offer ? t("chooseroute") : u.trial ? t("progress",t(mirror(g,u)?"opposite":"gold"),u.trial.count,u.trial.goal,Math.ceil((u.trial.end-now)/1000)) :
    boosted ? t("bursting",Math.ceil((u.burst-now)/1000)) :
    prismAt(u,now)>=0 ? t(routed(g,"violet") ? "prismkeep" : "prism",fmt(prismValue(g,n))) :
    n ? t("streak",n,5-n%5) : "0"+(g.zone+1)+"   "+t(sectors[g.zone].name));
  set(24,t("stars",g.stars,g.stars+1));
  set(25,u.trial ? 100-Math.ceil((u.trial.end-now)/(budget(g)*10)) : n ? 100-Math.ceil((u.end-now)/comboMs(g)*100) : 100);
  let affordable=funded && relic && !ended ? 8 : 0;
  for(let j=0;j<3;j++) {
    const max=g.levels[j]===maxLevel;
    set(27+j,t(tools[j])+"  "+levelText(g,j));
    const {count,total}=order(g,j,bulkModes[u.bulk]);
    set(44+j,vowed(g,j) ? t("vowedline") : preview(g,j,t,count));
    set(30+j,vowed(g,j)?t("vowed"):max?"MAX":fmt(total));
    if(!max && !vowed(g,j) && g.dust>=total) affordable+=1<<j;
  }
  set(33,affordable);
  set(97,t("bulk."+u.bulk));
  const counts={36:g.hits,124:g.best,37:g.total,117:g.comets,119:g.bursts,128:g.missions};
  for(const id of Object.keys(counts)) set(Number(id),fmt(counts[id]));
  const born=nextStars(g,maxStars),earned=earnedSeals(g),closed=finished(g) || (g.stars<maxStars && vowChoices(g,maxStars).length===1);
  const nature=k=>t("nature",t("nature."+k),t("gift."+k)),natureLine=g.stars ? nature(g.nature) : "";
  set(38,g.stars===maxStars ? t(finished(g) ? "goalrun" : "sealrun") : t(mastered(g) ? "boost" : "boostpoint",g.stars+1,born+1,born-g.stars));
  const swap=u.turn ? t("turnpaid",turnPrice*u.turn) : g.chips<turnPrice ? t("turnshort",g.chips,turnPrice) : t("turnask",turnPrice);
  set(130,t("nextnature",nature(nextNature(g,u.turn)))+"   "+swap);
  set(116,closed ? t("keeplist") : !u.pick ? t(g.stars===maxStars ? "vowlast" : "vowfree") :
    t("vowcost",Math.round((1-vowRate(earned,u.pick))*100),t(tools[u.pick-1]))+" · "+
    t(doubleStar(earned,u.pick) && born+2<=maxStars ? "vowdouble" : earned>>(u.pick-1)&1 ? "vowowned" : "vowgain"));
  set(118,(natureLine && natureLine+"   ·   ")+(g.vow ? t("vow."+g.vow) : complete(g) ? t("done") : t("seals",[0,1,2].filter(k=>sealed(g,k)).length)));
  const [keys,amounts]=impactFields(u,now);
  set(41,amounts);
  set(40,keys);
  const direction=s.open && !g.offer ? comet(u,now,Math.random,cometMs(g),cometChance(g)) : -1;
  set(63,u.flightHeight);
  set(47,direction<0 ? 0 : direction+(u.rare ? 5 : 1));
  set(48,now<u.accentUntil ? u.accent : "idle");
  const flight=g.flight,z=g.zone;
  set(60,t(challenges[z]));
  set(61,t(tips[z]));
  set(62,u.trial?t("stop"):t("trial",budget(g),trialGoal(g)));
  set(64,flight ? (now>=flight.end ? 2 : 1) : 0);
  set(65,t("excavate",duration(g,0)));
  set(66,t("ship",duration(g,1)));
  set(67,flight ? t(flight.kind?"freighter":"excavator",t(sectors[flight.zone].name)) : t("idle"));
  set(68,flight ? (now>=flight.end?t("home"):t("remaining",Math.ceil((flight.end-now)/1000))) : t("idle"));
  set(69,flight ? Math.min(100,Math.max(0,Math.ceil((flight.end-now)/flight.duration*100))) : 100);
  set(70,t("chips",g.chips));
  const cut=(n,of)=>100-Math.round(n/of*100);
  for(let i=0;i<4;i++) set(71+i,cut(g.records[i],3));
  for(let j=0;j<3;j++) {
    set(75+j,t(implants[j])+"  +"+g.modules[j]*25+"%");
    set(78+j,g.modules[j]===moduleMax?"MAX":t("cost",modulePrice(g,j)));
  }
  set(81,g.records[z]<3 ? t("goal",t(relics[z]),g.records[z]) :
    t(g.depth[z]<depthMax ? "depthup" : "depth",g.depth[z],trialChips(g),totalDepth(g),g.depth[z]+1));
  set(86,g.records[z]===3 ? t("scan",digChips(g,z)) : t("dig"));
  set(87,t("cargo",cargoSeconds(g)));
  set(82,t(flight && now>=flight.end ? "return" : "explore"));
  set(83,now<u.askUntil ? t("weareffect",t(relics[u.askWear]),t("wear."+u.askWear)) : g.worn<0 && g.records.includes(3) ? t("wearhint") :
    natureLine || t("summary",g.records.reduce((a,b)=>a+b,0),g.missions));
  set(84,flight?.kind ? t("dustreward",fmt(flight.reward)) :
    flight && g.records[flight.zone]===3 ? t("fullreward",digChips(g,flight.zone)) : t("relicreward"));
  for(let k=0;k<talents.length;k++) set(106+k,cut(g.talents[k],talentMax));
  set(112,mastered(g) ? t("mastered") : t("points",starPoints(g)));
  set(113,t("stars",g.stars,g.stars+1));
  const pips=n ? (n-1)%5+1 : 0,research=g.modules.map((v,j)=>v<moduleMax && g.chips>=modulePrice(g,j));
  const lit={o1:boosted,c1:!boosted && g.charge===chargeFull,r1:goal.done,r2:affordable>7,r3:affordable>7 || (g.stars<3 && u.tab>0 && !u.trial && affordable>0),u1:g.levels[1]>=9,
    t1:learnable(g),y0:closed,y1:!closed,x1:!!u.trial,f1:!!flight && now>=flight.end,
    m9:research.some(Boolean) || (g.worn<0 && g.records.includes(3))};
  // The sun in the sky and on the confirmation screen shows the nature of the star.
  const shown=u.menu===2 ? nextNature(g,u.turn) : g.stars ? g.nature : -1;
  if(shown>=0) lit["j"+shown]=true;
  [1,9,19,30].forEach((level,k)=>{ lit["d"+(k+1)]=g.levels[0]>=level; });
  g.talents.forEach((level,k)=>{
    lit["q"+k]=level<talentMax && talentPrice(level)>1;
    lit["a"+k]=lit["q"+k] && starPoints(g)>=talentPrice(level);
  });
  for(const j of [0,1,2]) {
    lit["m"+j]=research[j]; lit["h"+j]=nearMilestone(g,j) && !vowed(g,j);
    lit["w"+j]=vowed(g,j); lit["z"+j]=!vowed(g,j) && g.levels[j]===maxLevel;
    lit["z"+(3+j)]=g.modules[j]===moduleMax;
  }
  for(const j of [0,1,2,3]) { lit["k"+j]=g.records[j]>0; lit["e"+j]=g.worn===j; lit["i"+j]=g.records[j]===3 && g.worn!==j; lit["v"+j]=u.pick===j; lit["s"+j]=j>0 && (earned>>(j-1)&1)===1; }
  for(let j=1;j<=5;j++) lit["n"+j]=pips>=j;
  // Routes count from 2 in the offer cards (o left, c right) and from 3 in the badge.
  if(g.offer) lit.u2=lit["o"+(g.offer[0]+2)]=lit["c"+(g.offer[1]+2)]=true;
  if(g.site>=0 && !routed(g,"chips")) lit["u"+(g.site+3)]=true;
  set(85,(g.offer ? "" : [0,1,2,3,4].map(i=>crystal(u,i,now)[0]+i).join(""))+Object.keys(lit).filter(k=>lit[k]).join(""));
  set(13,g.zone); set(59,u.tab); set(12,u.menu);
  const next=frame(cache,u.menu,u.tab,g.zone),diff=changes(next,s.last);
  if(s.mode==="virtual") {
    if(diff.length) send(s,"render",diff);
  } else {
    const c=bag(box);
    for(const [i,value] of diff) paint(c,i,value);
  }
  s.last=next;
}
function finish(id,message="") {
  const s=sessions.get(id);
  if(!s) return;
  sessions.delete(id);
  if(s.box?.isValid) s.box.remove();
  if(s.mode!=="entity") send(s,"close");
  if(s.player.isValid) {
    lock.restore(s.player);
    s.player.onScreenDisplay.setTitle("");
    save(s);
    if(message) s.player.sendMessage(message);
  }
}
function begin(p) {
  if(!p.isValid || sessions.has(p.id)) return;
  try { connect(p); }
  catch(e) {
    console.warn("Starwell",String(e));
    if(sessions.has(p.id)) finish(p.id);
    else if(p.isValid) lock.restore(p);
  }
}
function connect(p) {
  protect(p);
  const t=translator(dictionary,p.clientSystemInfo.locale);
  if(!bag(p)?.emptySlotsCount) {
    lock.restore(p);
    p.sendMessage(t("space"));
    return;
  }
  const now=Date.now();
  let g;
  try { g=read(p.getDynamicProperty(KEY),now); }
  catch { lock.restore(p); p.sendMessage(t("invalid")); return; }
  // The economy starts with the first press, not with the first visit to the title.
  if(g.total===0 && !g.stars) g.time=now;
  const u=start(g,t);
  for(const old of p.dimension.getEntities({type:ID})) {
    if(![...sessions.values()].some(s=>s.box?.id===old.id)) old.remove();
  }
  const saved=lock.acquire(p);
  const s={box:null,player:p,g,u,cache:[],open:false,age:0,anchor:p.location,saved,title:"ready",refresh:0,queue:[],heard:null,dimension:p.dimension.id};
  sessions.set(p.id,s);
  save(s);
  requestScreen(s);
}

const sound={mine:"random.orb",perfect:"random.orb",chain:"note.chime",bank:"note.bell",surge:"random.levelup",buy:"random.pop",
  travel:"beacon.activate",born:"random.totem",deny:"note.bass",menu:"random.click"};
const pitches={chain:1.2,buy:1.2};
// Vanilla scales random.click by .2 in sound_definitions.json.
const volumes={menu:1};
// Report the dust earned while the clock ran without the play screen.
function welcomeBack(s,now) {
  settle(s.g,s.u,now);
  const {g,u}=s,gone=now-g.time,income=Math.floor(tick(g,now));
  if(gone<60000 || income<1) return;
  u.waiting=0;
  u.note=gone>awayHours(g)*3600000 ? u.t("awaymax",fmt(income),awayHours(g)) : u.t("away",fmt(income));
  hold(u,now,4000);
}
// Announce what starts on its own: a comet, a finished goal, a returned ship or a funded voyage.
function cue(s) {
  const flying=s.cache[47]!=="0",ready=["f1","r1","r2"].filter(k=>s.cache[85].includes(k)),before=s.heard;
  s.heard=s.u.menu ? null : {flying,ready};
  if(!before || !s.heard) return;
  if(flying && !before.flying) s.player.playSound("firework.twinkle",{volume:.25});
  else if(ready.some(k=>!before.ready.includes(k))) s.player.playSound("note.pling",{volume:.25});
}
function update(s) {
  const {box,player:p,g,u}=s;
  if(!p.isValid || (box && !box.isValid) || p.dimension.id!==s.dimension) return finish(p.id);
  s.age++;
  if(s.age%20===0) { protect(p); lock.sync(s); }
  if(s.mode==="pending" && s.age>=s.deadline) return entityTitle(s);
  if(!s.open) {
    const a=s.anchor,b=p.location;
    if(Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)>.35) p.teleport(a);
    if(box) box.teleport(spot(p));
    if(s.age===35 || s.age%1000===0) showTitle(s);
    return;
  }
  if(s.age===s.cover) showTitle(s,"cover");
  if(s.age%20===0 && !bag(p)?.emptySlotsCount) {
    return finish(p.id,u.t("rejoin"));
  }
  const now=Date.now(), c=box && bag(box);
  if(now<g.time-5000) {
    // The device clock can move back while the world is open.
    Object.assign(g,read(JSON.stringify(g),now));
    s.u={...start(g,u.t),first:u.first && now,tab:u.tab,menu:u.menu,bulk:u.bulk,pick:u.pick,turn:u.turn,note:u.t("resumed")};
    return;
  }
  let changed=false;
  if(u.menu!==3 && now-g.time>=60000) welcomeBack(s,now);
  for(const i of c?taken(c,s.last):s.queue.splice(0)) {
    if(!c) {
      if(!s.last.includes(i)) continue;
      if(u.menu===3) {
        if(i===9) return pauseVirtual(s);
        if(i===startID) { u.menu=0; enterGame(s); }
        return;
      }
    }
    const event=act(g,u,i,now);
    if(event==="exit" || event==="options") {
      save(s);
      // Return to the opaque title. The actual Quit action belongs to pause_screen.
      s.open=false;
      u.menu=0;
      u.trial=null;
      u.combo=0;
      u.burst=0;
      u.held=0;
      u.waiting=0;
      u.note=u.t("resumed");
      clearEffects(u);
      if(s.mode==="virtual") {
        if(event==="options") return pauseVirtual(s);
        s.open=true;
        u.menu=3;
        render(s,now);
      } else entityTitle(s,event==="options"?"options":"launch");
      return;
    }
    if(event) {
      changed=true;
      p.playSound(sound[event],{volume:volumes[event]??.4,pitch:event==="perfect"?1.1+u.combo%5*.16:pitches[event]??1});
    }
  }
  if(u.menu===3) return;
  if(s.refresh>0) s.refresh--;
  if(changed || s.refresh>0 || s.age%4===0) { tick(g,now); if(automate(g,u,now)) p.playSound(sound.buy,{volume:.25,pitch:1.5}); render(s,now); cue(s); }
  if(u.late) {
    u.late=false;
    p.playSound(sound.deny,{volume:.4});
  }
  if(changed || s.age%100===0) save(s);
}
world.afterEvents.playerSpawn.subscribe(({player})=>{
  system.run(()=>{
    if(!player.isValid) return;
    if(sessions.has(player.id)) finish(player.id);
    begin(player);
  });
});
world.beforeEvents.playerInteractWithEntity.subscribe(e=>{
  if((sessions.has(e.player.id) || e.target.typeId===ID) && sessions.get(e.player.id)?.box?.id!==e.target.id) e.cancel=true;
});
world.afterEvents.entityContainerOpened.subscribe(({entity,openSource})=>{
  const p=openSource.entity,s=p && sessions.get(p.id);
  if(!s || entity.id!==s.box?.id) return;
  enterGame(s);
});
function enterGame(s) {
  s.open=true;
  lock.sync(s);
  s.u.t=translator(dictionary,s.player.clientSystemInfo.locale);
  const now=Date.now();
  if(!s.u.first) {
    // Do not start the first run's economy while reading the title.
    if(s.g.total===0 && !s.g.stars) s.g.time=now;
    s.u.first=now;
  }
  welcomeBack(s,now);
  s.heard=null;
  s.cover=s.age+20;
  // Keep the opaque HUD behind the chest during the client's opening animation.
  s.refresh=refreshTicks*2;
  render(s,now);
}
world.afterEvents.entityContainerClosed.subscribe(({entity,closeSource})=>{
  const p=closeSource.entity,s=p && sessions.get(p.id);
  if(!s || !entity.isValid || entity.id!==s.box?.id) return;
  // Drop presses that arrived in the closing tick instead of replaying them on reopening.
  taken(bag(entity),s.last);
  clearEffects(s.u);
  s.open=false;
  s.u.menu=0;
  save(s);
  render(s,Date.now());
  showTitle(s,"launch");
});
world.afterEvents.playerInventoryItemChange.subscribe(({itemStack,player,slot})=>{
  if(itemStack?.typeId!=="minecraft:paper" || !itemStack.nameTag?.startsWith("SW") || itemStack.getLore()[0]!==MARK) return;
  const c=bag(player);
  if(c?.getItem(slot)?.getLore()[0]===MARK) c.setItem(slot);
});
world.beforeEvents.playerLeave.subscribe(({player})=>{
  // Input snapshots are already written in unrestricted execution. Never write in a before-event.
  const s=sessions.get(player.id);
  if(s) s.open=false;
});
world.afterEvents.playerLeave.subscribe(({playerId})=>finish(playerId));
world.afterEvents.playerSwingStart.subscribe(({player})=>{
  const s=sessions.get(player.id);
  if(s?.mode==="paused") requestScreen(s);
});
system.afterEvents.scriptEventReceive.subscribe(({id,sourceEntity:p})=>{
  if(p?.typeId!=="minecraft:player") return;
  if(id==="starwell:exit") finish(p.id);
  if(id==="starwell:open") begin(p);
});
system.afterEvents.scriptEventReceive.subscribe(e=>{
  if(e.id!==eventOut || e.sourceType!==ScriptEventSource.Server) return;
  const [id,token,kind,value]=decodeEvent(e.message);
  const s=sessions.get(id);
  if(!s || s.token!==token || !["pending","virtual"].includes(s.mode) || !s.player.isValid) return;
  if(kind==="ready") {
    s.mode="pending";
    s.open=false;
    s.deadline=s.age+420;
    if(s.title==="cover") showTitle(s,"ready");
  } else if(kind==="visible") {
    s.mode="virtual";
    s.open=true;
    lock.sync(s);
  } else if(kind==="press" && s.mode==="virtual" && Number.isInteger(value)) {
    s.queue.push(value);
  } else if(kind==="closed") pauseVirtual(s);
  else if(kind==="fallback") entityTitle(s);
});
system.runInterval(()=>{
  for(const [id,s] of sessions) {
    try { update(s); }
    catch(e) { console.warn("Starwell",String(e)); finish(id,s.u.t("disconnect")); }
  }
},1);
