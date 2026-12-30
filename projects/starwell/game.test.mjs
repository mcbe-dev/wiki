import {budget,correct,digChips,doubleTapMs,moduleMax,trialChips,trialGoal,expire,duration} from "./scripts/exploration.js";
import {readFileSync} from "node:fs";
import {test} from "node:test";
import {clearEffects,impactFields,impactWidth,amountWidth,lanes} from "./scripts/game.js";
import assert from "node:assert/strict";
import {fresh,offerQuietMs,read,start as newSession,tick,act,automate,combo,comet,cometChance,complete,crystal,finished,holdMs,levelText,message,milestoneRate,nearMilestone,order,preview as previewText,prismAt,prismMs,prismValue,rareChance,rareRate,rate,settle,cost,power,price,sectors,maxLevel,maxStars,fmt} from "./scripts/game.js";
import {addCharge,allSeals,awayHours,burstMs,burstRate,chargeFull,cometMs,cometSeconds,comboMs,contracts,contractsFrom,depthMax,goals,goalState,learnable,natures,skipPrice,starPoints,surgeRate,swapPrice,talentMax,talents,turnPrice,vowChoices} from "./scripts/progress.js";

import {dictionary} from "./languages.mjs";
import {translator} from "./scripts/translate.js";
import {controls,consoleBox,faceDistance,spot} from "./scripts/controls.js";
import {common,pages,pageIndex,frame,virtualIndex,changes,inputs,startSlot,startID,decodeEvent,refreshMark,refreshTicks} from "./scripts/layout.js";
const ko=translator(dictionary,"ko_KR"), en=translator(dictionary,"en_US");
const start=g=>newSession(g,ko),preview=(g,i)=>previewText(g,i,ko);

test("virtual bridge ignores malformed messages and preserves typed slot updates",()=>{
  for(const raw of ["", "{}", "null", '[1,2,"press",9]', '["p",null,"ready",null]'])
    assert.deepEqual(decodeEvent(raw),[]);
  const frame=["-4294967295",7,"render",[[11,"3"],[53,90],[7,null]]];
  assert.deepEqual(decodeEvent(JSON.stringify(frame)),frame);
});

test("the 54-cell host has a unique position for every simultaneously visible field",()=>{
  assert.equal(virtualIndex.size,new Set([...common,...pages.flat(),63]).size);
  assert.ok(inputs.every(id=>virtualIndex.has(id)));
  const cache=Array.from({length:131},(_,i)=>"value"+i);
  const title=frame([],3,0);
  assert.equal(title[startSlot],startID);
  assert.deepEqual(title.filter(v=>typeof v==="number"),[9,90]);
  assert.equal(frame([],3,0,2)[virtualIndex.get(13)],"2");
  let old=title;
  for(const [menu,tab] of [[0,0],[0,1],[0,2],[0,3],[1,2],[2,0],[0,0]]) {
    const logical=[...common,...pages[pageIndex(menu,tab)]];
    const physical=logical.map(id=>virtualIndex.get(id));
    assert.equal(new Set(physical).size,logical.length);
    assert.ok(physical.every(i=>i<startSlot));
    const next=frame(cache,menu,tab);
    assert.equal(next[startSlot],cache[63]);
    const order=changes(next).map(([i])=>i);
    assert.ok(order.indexOf(startSlot)<order.indexOf(virtualIndex.get(47)));
    assert.equal(order.at(-1),virtualIndex.get(12));
    for(const id of logical) assert.equal(next[virtualIndex.get(id)],inputs.includes(id)?id:cache[id]);
    for(const [i,value] of changes(next,old)) old[i]=value;
    assert.deepEqual(old,next);
    assert.deepEqual(changes(next,old),[]);
  }
});

test("consecutive refresh marks always differ and end empty",()=>{
  for(let left=refreshTicks;left>0;left--) assert.notEqual(refreshMark(left),refreshMark(left-1));
  assert.equal(refreshMark(0),"");
});

test("the near face covers the corners including the reported 1280×524 phone in first person",()=>{
  const eye={x:108.75,y:-58.38,z:80.8};
  const pos=spot({getHeadLocation:()=>eye});
  const d=pos.z-consoleBox.width/2-eye.z;
  assert.ok(d>0 && Math.abs(d-faceDistance)<.0001);
  for(const aspect of [4/3,16/9,1280/524,21/9,3]) for(const fov of [60,90,110]) {
    const extent=d*Math.tan(fov*Math.PI/360);
    for(const side of [-1,1]) {
      assert.ok(Math.abs(eye.x+side*extent*aspect-pos.x)<consoleBox.width/2);
      const y=eye.y+side*extent;
      assert.ok(pos.y<y && y<pos.y+consoleBox.height);
    }
  }
});

test("both touch titles direct the player to the native Open control",()=>{
  assert.match(ko("touchopen"),/열기/);
  assert.match(en("touchopen"),/Open/);
  assert.match(ko("touchreturn"),/열기/);
  assert.match(en("touchreturn"),/Open/);
  for(const lang of Object.values(dictionary)) assert.equal(lang.tap,undefined);
});

test("world input locks restore pre-existing flags and orientation after a rejoin",()=>{
  const input={Camera:1,Movement:2,LateralMovement:4,Sneak:5,Jump:6,Mount:7,Dismount:8,
    MoveForward:9,MoveBackward:10,MoveLeft:11,MoveRight:12};
  const hud={ToolTips:2,TouchControls:3,Crosshair:4,Hotbar:5};
  const locked=controls(input,hud,{Hide:0,Reset:1});
  const original=Object.values(input).filter(id=>id!==input.MoveLeft && id!==input.Jump);
  const enabled=new Set(original),hidden=new Set([hud.Crosshair,11]);
  let rotation={x:5,y:37},stored,writes=0;
  const player={inputPermissions:{
    isPermissionCategoryEnabled:id=>enabled.has(id),
    setPermissionCategory:(id,value)=>{
      writes++;
      for(const key of Object.values(input)) if(key===id || (id===2 && key>2))
        value ? enabled.add(key) : enabled.delete(key);
    }
  },onScreenDisplay:{
    isForcedHidden:id=>hidden.has(id),
    setHudVisibility:(state,[id])=>{writes++; state ? hidden.delete(id) : hidden.add(id);}
  },getDynamicProperty:()=>stored,setDynamicProperty:(_,value)=>{stored=value;},
    getRotation:()=>rotation,setRotation:v=>{rotation=v;}};
  const s={player,open:false,mode:"pending",saved:locked.acquire(player)};
  locked.sync(s);
  assert.deepEqual(hidden,new Set([2,3,4,5,11]),"Keep pads hidden during virtual startup");
  s.mode="entity";
  locked.sync(s);
  assert.equal(enabled.size,0);
  assert.deepEqual(rotation,{x:0,y:0});
  assert.deepEqual(hidden,new Set([4,5,11]),"Open must be available on the first frame");
  const n=writes;
  locked.sync(s);
  assert.equal(n,writes);
  assert.deepEqual(locked.acquire(player),s.saved);
  s.open=true;
  locked.sync(s);
  assert.deepEqual(hidden,new Set([2,3,4,5,11]));
  s.open=false;
  locked.sync(s);
  assert.deepEqual(hidden,new Set([4,5,11]));
  assert.equal(enabled.size,0);
  locked.restore(player);
  assert.equal(stored,undefined);
  assert.deepEqual(enabled,new Set(original));
  assert.deepEqual(hidden,new Set([4,11]));
  assert.deepEqual(rotation,{x:5,y:37});
});

test("language follows the client without storing translated strings in a save",()=>{
  assert.equal(translator(dictionary,"ko-KR")("start"),"우클릭으로 시작");
  assert.equal(translator(dictionary,"fr_FR")("start"),"Right-click to start");
  const g=fresh(0),s=newSession(g,en);
  assert.equal(s.note,"Mine the glowing crystal");
  assert.equal(previewText(g,0,en),"1 > 4 /s");
  act(g,s,50,0);act(g,s,52,0);
  assert.equal(s.note,"Follow the gold crystal");
  for(let i=0;i<5;i++) act(g,s,s.target,500*i);
  assert.match(s.note,/Dawn Eye 1\/3.*Chips \+3/);
  const restored=read(JSON.stringify(g),3000),u=start(restored);
  assert.equal(restored.chips,3);
  assert.equal(u.note,ko("welcome"));
  assert.equal(ko("found",ko("relic.0"),1,3),"새벽의 눈 1/3   ·   칩 +3");
  assert.equal(en("wrong").includes("undefined"),false);
});

test("first two precise hits fund a drone, buying spends exactly once",()=>{
  const g=fresh(0),s=start(g);
  for(let k=0;k<2;k++) assert.equal(act(g,s,s.target,0,()=>.25),"perfect");
  assert.equal(g.dust,12);
  assert.deepEqual([0,1,2].map(i=>levelText(g,i)),["Lv. 1","Lv. 1","Lv. 1"]);
  assert.equal(act(g,s,5,0),"buy");
  assert.equal(g.dust,0);
  assert.equal(rate(g),4);
  assert.equal(levelText(g,0),"Lv. 2");
  assert.match(s.note,/Lv\. 2/);
  assert.equal(act(g,s,5,0),"deny");
  assert.equal(g.levels[0],1);
});
test("no stale target, fifth consecutive hit surges, wrong or late resets",()=>{
  const g=fresh(0),s=start(g);
  for(let i=0;i<5;i++) {
    const old=s.target;
    assert.equal(act(g,s,old,0,()=>.999),i===4?"chain":"perfect");
    assert.notEqual(s.target,old);
  }
  assert.equal(g.dust,54);
  assert.equal(combo(s,4000),0);
  act(g,s,s.target,4500);
  assert.equal(s.combo,1);
  act(g,s,(s.target+1)%5,4500);
  assert.equal(s.combo,0);
  assert.equal(g.best,5);
});
test("insufficient funds notice tracks ongoing income",()=>{
  const g=fresh(0),s=start(g);
  assert.equal(act(g,s,5,0),"deny");
  assert.match(message(g,s),/12/);
  tick(g,10000);
  assert.match(message(g,s),/2/);
  tick(g,12000);
  assert.match(message(g,s),/충분/);
  assert.equal(act(g,s,5,12000),"buy");
  assert.match(message(g,s),/완료/);
});
test("a passing comet expires after 3.6s, changes direction and rewards once",()=>{
  const g=fresh(0),s=start(g);
  s.first=1000;
  assert.equal(comet(s,8999),-1);
  assert.equal(comet(s,9000,()=>.2),0);
  assert.equal(act(g,s,43,10200),"");
  assert.equal(act(g,s,42,10200),"surge");
  assert.equal(g.dust,40.2);
  assert.equal(act(g,s,42,10200),"");
  assert.equal(comet(s,33000,()=>0),1);
  assert.equal(comet(s,36599),1);
  assert.equal(comet(s,36600),-1);
  assert.equal(act(g,s,43,36600),"");
  assert.equal(comet(s,57000,()=>.99),0);
  act(g,s,9,58100);
  act(g,s,9,58500);
  assert.equal(comet(s,58500),-1,"closing the log must not rewind a pass");
  assert.equal(preview(g,0),"초당 1 > 4");
  assert.equal(preview(g,1),"회당 3 > 7");
  assert.equal(preview(g,2),"전체 ×1 > ×1.5");
  assert.deepEqual(g.levels,[0,0,0]);
});
test("one comet in eight is violet and pays five times",()=>{
  for(const [roll,rare] of [[rareChance-.001,true],[rareChance,false]]) {
    const g=fresh(0),s=start(g),values=[0,0,roll];
    s.first=1000;
    comet(s,9000,()=>values.shift());
    g.time=9100;
    assert.equal(act(g,s,42,9100),rare ? "travel" : "surge");
    assert.equal(g.dust,cometSeconds(g)*(rare ? rareRate : 1));
  }
});
test("no comet crosses during a trial, one is due right after",()=>{
  const g=fresh(0),s=start(g);
  s.first=1000;
  comet(s,9000,()=>0);
  act(g,s,50,9100);act(g,s,52,9100);
  assert.equal(comet(s,9200),-1);
  assert.equal(act(g,s,42,9200),"");
  s.trial=null;s.nextComet=9300;
  assert.ok(comet(s,9300)>=0);
});
test("a result line outlives crystal hits for a moment",()=>{
  const g=fresh(0),s=start(g);
  s.first=1000;
  comet(s,9000,()=>.2);act(g,s,42,9100);
  const caught=s.note;
  act(g,s,s.target,9500);
  assert.equal(s.note,caught);
  act(g,s,s.target,9100+holdMs);
  assert.notEqual(s.note,caught);
});
test("an expired trial marks the session once for its sound",()=>{
  const g=fresh(0),s=start(g);
  act(g,s,50,0);act(g,s,52,0);
  settle(g,s,s.trial.end-1);
  assert.equal(s.late,false);
  settle(g,s,s.trial.end);
  assert.equal(s.late,true);
  assert.equal(s.note,ko("timeout",0,5));
});
test("four headings share two input slots and compose 33 heights without rewinding",()=>{
  const seen=new Set();
  for(let d=0;d<4;d++) for(let h=0;h<33;h++) {
    const g=fresh(0),s=start(g);
    s.first=1000;
    const values=[d/4,(h+.5)/33];
    assert.equal(comet(s,9000,()=>values.shift() ?? .9),d);
    assert.equal(comet(s,9200,()=>assert.fail("path changed mid-flight")),d);
    assert.equal(s.flightHeight,h);
    seen.add(d+"/"+s.flightHeight);
    assert.equal(act(g,s,42+d%2,10100),"surge");
    assert.notEqual(comet(s,33000,()=>.8),d);
  }
  assert.equal(seen.size,132);
});
test("rapid mining overlaps on the same crystal, retaining each color and amount",()=>{
  const g=fresh(0),s=start(g);
  act(g,s,0,100,()=>0);
  for(let j=1;j<5;j++) act(g,s,0,100+j*60);
  const [keys,amounts]=impactFields(s,340);
  assert.equal(keys,"AP0gold1BP0blue1CP0blue1DP0blue1EP0blue1");
  assert.equal(amounts,"a_+6_____b_+3_____c_+3_____d_+3_____e_+3_____");
  const field=(value,j,width)=>value.replaceAll(value.slice(0,j*width+1),"").slice(0,width-1);
  const retyped=/^[-+*\/<=>#0-9]/;
  for(let j=0;j<lanes.length;j++) {
    for(const [value,width] of [[keys,impactWidth],[amounts,amountWidth],...impactFields(start(g),0).map((v,i)=>[v,[impactWidth,amountWidth][i]])])
      assert.doesNotMatch(field(value,j,width),retyped);
    assert.equal(field(keys,j,impactWidth),s.impacts[j].key);
    assert.equal(field(amounts,j,amountWidth).replaceAll("_",""),s.impacts[j].amount);
  }
  assert.equal(impactFields(s,680)[0],"A_______"+keys.slice(8));
  for(let j=0;j<5;j++) act(g,s,0,700+j*60);
  assert.equal(impactFields(s,940)[0],"AP0blue0BP0blue0CP0blue0DP0blue0EP0blue0");
  s.trial={danger:4,end:5000,count:0,goal:6};
  assert.equal(act(g,s,4,1000),"deny");
  assert.equal(s.impacts[0].key,"P4lava1");
  clearEffects(s);
  assert.deepEqual(impactFields(s,1000),impactFields(start(g),0));
});
test("save round trip, clock rollback, cap and fractional accumulation",()=>{
  const g=fresh(1000),cap=awayHours(g)*3600;
  g.levels[0]=1;
  tick(g,1125);
  const restored=read(JSON.stringify(g),3000);
  assert.deepEqual(restored,g);
  assert.equal(tick(restored,500),0);
  assert.equal(tick(restored,1125),0);
  assert.equal(tick(restored,1250),.5);
  assert.equal(tick(restored,1000*(cap+200)),4*cap);
  assert.equal(restored.dust,1+4*cap);
  assert.throws(()=>read('{"v":2}',0));
  assert.throws(()=>read('corrupt',0));
});
test("flight spends the displayed amount, upgrades affect both loops, rebirth has a separate confirmation",()=>{
  const g=fresh(0),s=start(g),t=doubleTapMs;
  assert.equal(act(g,s,8,0),"menu");
  assert.equal(s.tab,1);
  act(g,s,49,t);
  g.records=[1,1,1,1];
  assert.equal(act(g,s,8,t),"deny");
  for(let i=0;i<3;i++) {
    const r=rate(g),p=power(g);
    g.dust=cost(g,i);
    act(g,s,i+5,t);
    assert.equal(g.dust,0);
    if(i!==1) assert.ok(rate(g)>r);
    if(i!==0) assert.ok(power(g)>p);
  }
  for(let i=0;i<sectors.length-1;i++) {
    g.dust=price(g);
    assert.equal(act(g,s,8,t),"travel");
    assert.equal(g.zone,i+1);
    assert.equal(g.dust,0);
  }
  g.dust=price(g);
  assert.equal(act(g,s,11,t),"");
  assert.equal(act(g,s,8,t),"menu");
  assert.equal(act(g,s,9,t),"menu");
  assert.equal(g.stars,0);
  act(g,s,8,t*2);
  assert.equal(act(g,s,11,t*3-1),"");
  g.dust=price(g);
  assert.equal(act(g,s,11,t*3),"born");
  assert.equal(act(g,s,100,t*3),"");
  assert.equal(act(g,s,8,t*3),"");
  assert.equal(g.zone,0);
  assert.equal(g.stars,1);
  assert.equal(rate(g),2);
  assert.deepEqual(g.levels,[0,0,0]);
  assert.equal(g.dust,0);
});
test("inventory buttons are gated by current screen and limits",()=>{
  const g=fresh(0),s=start(g);
  assert.equal(act(g,s,10,0),"");
  assert.equal(act(g,s,14,0),"");
  act(g,s,9,0);
  assert.equal(act(g,s,0,0),"");
  assert.equal(act(g,s,10,0),"exit");
  assert.equal(act(g,s,14,0),"options");
  act(g,s,9,0);
  g.zone=3;g.records[3]=1;g.stars=maxStars;g.seals=allSeals;g.goal=goals.length;g.dust=price(g);
  g.levels[1]=maxLevel;
  assert.equal(act(g,s,8,0),"deny");
  assert.equal(act(g,s,6,0),"deny");
  assert.equal(g.dust,price(g));
  assert.equal(fmt(1999),"1.9K");
});
test("new pilot can earn the first relic through any of the four field trials",()=>{
  for(let z=0;z<4;z++) {
    const g=fresh(0),u=start(g);g.zone=z;
    act(g,u,50,0);
    assert.equal(act(g,u,52,0),"menu");
    const n=trialGoal(g);
    for(let i=0;i<n;i++) {
      const target=correct(g,u);
      if(z===2 || (z===3 && i%2)) assert.equal(target+u.target,5);
      else assert.equal(target,u.target);
      act(g,u,target,500*(i+1),()=>.25);
    }
    assert.equal(g.records[z],1);
    assert.equal(u.trial,null);
    assert.equal(g.chips,3);
    assert.ok(trialGoal(g)>n);
    act(g,u,51,6000);
    assert.equal(act(g,u,56,6000),"buy");
    assert.equal(g.modules[0],1);
    assert.equal(g.chips,1);
    assert.equal(act(g,u,56,6000),"deny");
  }
});
test("lava, deadline and abort do not award artifacts",()=>{
  const g=fresh(0),u=start(g);g.zone=1;act(g,u,50,0);
  act(g,u,52,0);
  assert.notEqual(u.target,u.trial.danger);
  act(g,u,u.trial.danger,1000);
  assert.equal(u.trial,null);
  act(g,u,52,1100);
  expire(g,u,u.trial.end);
  assert.equal(u.trial,null);
  act(g,u,52,22000);act(g,u,52,22000+doubleTapMs-1);
  assert.ok(u.trial);
  act(g,u,52,22000+doubleTapMs);
  assert.equal(u.trial,null);
  assert.equal(g.chips+g.records[1],0);
});
test("expedition persists, cannot be replaced, grants its origin relic once, and transport locks its rate",()=>{
  let g=fresh(0);const u=start(g);
  act(g,u,50,0);
  assert.equal(act(g,u,53,0),"buy");
  assert.equal(act(g,u,54,0),"");
  assert.equal(act(g,u,55,27999),"");
  g=read(JSON.stringify(g),28000);
  assert.equal(act(g,u,55,28000),"surge");
  assert.equal(act(g,u,55,28000),"");
  assert.equal(duration(g,0),55);
  assert.equal(g.records[0],1);
  act(g,u,54,28001);
  assert.equal(g.flight,null);
  act(g,u,54,28000+doubleTapMs);
  assert.equal(g.flight.reward,45);
  g.zone=1;g.modules[2]++;
  assert.equal(duration(g,1),30);
  assert.equal(duration(g,0),32);
  act(g,u,55,90000);
  assert.equal(g.chips,3);
  assert.equal(g.missions,2);
});
test("migration preserves purchased levels and unlocked worlds, rebirth retains archive",()=>{
  const old={v:1,time:90,dust:120,levels:[1,2,3],zone:3,stars:0,hits:1,best:1,total:123};
  const g=read(JSON.stringify(old),100),u=start(g);
  assert.equal(g.v,4); assert.deepEqual(g.records,[1,1,1,0]);
  assert.equal(levelText(g,0),"Lv. 2");
  g.modules=[1,2,3];g.chips=4;g.records[3]=3;g.dust=price(g);
  act(g,u,8,100);act(g,u,11,1000);
  assert.deepEqual(g.modules,[1,2,3]);assert.equal(g.chips,4);
  assert.deepEqual(g.records,[1,1,1,3]);assert.equal(g.stars,1);
});
test("an excavation returning mid-trial never moves the goalposts",()=>{
  const g=fresh(0),u=start(g);
  act(g,u,50,0);
  act(g,u,53,0);
  act(g,u,52,54000);
  assert.equal(u.trial.goal,5);
  act(g,u,55,55000);
  assert.equal(trialGoal(g),7);
  for(let k=0;k<5;k++) act(g,u,u.target,56000+100*k);
  assert.equal(u.trial,null);
  assert.equal(g.records[0],2);
  assert.equal(g.chips,4);
});
test("the goal order stays fixed because saves store an index",()=>{
  assert.equal(goals.map(goal=>goal.how+goal.need).join(" "),
    "mine5 drone1 streak5 relic1 planet1 burst1 research1 comet1 planet2 streak10 mission1 planet3 comet5 relic4 star1 talent1 streak20 burst10 relic12 research12 streak30 star5 comet50 star10 star15 star20 "+
    "star30 star40 star50 star60 star70 star80 star90 star99 streak40 depth10 depth40");
});
test("goals pay once, in order, only when reached",()=>{
  const g=fresh(0),u=start(g);
  assert.equal(act(g,u,91,0),"menu");
  assert.equal(g.goal+g.chips,0);
  g.hits=5;
  const before=g.dust;
  assert.equal(act(g,u,91,0),"surge");
  assert.equal(g.goal,1);
  assert.equal(g.chips,goals[0].chips);
  assert.ok(g.dust>before);
  act(g,u,91,0);
  assert.equal(g.goal,1);
  for(const lang of Object.values(dictionary)) for(const k of goals.keys()) assert.ok(lang["goal."+k]);
});
test("overcharge needs full energy, turns every crystal gold and pays triple until it ends",()=>{
  const g=fresh(0),u=start(g);
  assert.equal(act(g,u,93,0),"deny");
  while(g.charge<chargeFull) act(g,u,u.target,0);
  assert.equal(act(g,u,93,0),"travel");
  assert.equal(g.charge,0);
  assert.equal(act(g,u,93,0),"");
  u.combo=0;
  const other=(u.target+1)%5,before=g.dust;
  assert.equal(crystal(u,other,0),"gold");
  assert.equal(act(g,u,other,0),"perfect");
  assert.equal(g.dust-before,18);
  assert.equal(g.charge,0);
  assert.equal(crystal(u,(u.target+1)%5,burstMs(g)),"blue");
});
test("a field trial ends overcharge and blocks a new one",()=>{
  const g=fresh(0),u=start(g);
  g.charge=chargeFull;
  act(g,u,93,0);act(g,u,50,0);act(g,u,52,0);
  assert.equal(crystal(u,(u.target+1)%5,1),"blue");
  g.charge=chargeFull;
  assert.equal(act(g,u,93,1),"deny");
  assert.equal(g.charge,chargeFull);
});
test("bulk orders cost the sum of single purchases and stay inside the balance",()=>{
  const g=fresh(0),u=start(g),single=fresh(0);
  let sum=0;
  for(let k=0;k<10;k++) { sum+=cost(single,0); single.levels[0]++; }
  act(g,u,96,0);
  g.dust=sum-1;
  assert.equal(act(g,u,5,0),"deny");
  g.dust=sum;
  assert.equal(act(g,u,5,0),"surge");
  assert.equal(g.levels[0],10);
  assert.equal(g.dust,0);
  act(g,u,96,0);
  g.dust=cost(g,1)*4;
  const {count,total}=order(g,1,maxLevel);
  act(g,u,6,0);
  assert.equal(g.levels[1],count);
  assert.ok(count>1 && total<=cost(fresh(0),1)*4);
  g.levels[2]=maxLevel-2;g.dust=1e300;
  act(g,u,7,0);
  assert.equal(g.levels[2],maxLevel);
});
test("star points buy talents that survive rebirth and change the rules",()=>{
  const g=fresh(0),u=start(g);
  act(g,u,95,0);
  assert.equal(act(g,u,100,0),"deny");
  g.stars=talents.length;
  const base=[comboMs(g),cometMs(g),burstMs(g),awayHours(g)];
  for(let k=0;k<talents.length;k++) assert.equal(act(g,u,100+k,0),"surge");
  assert.equal(starPoints(g),0);
  assert.deepEqual([comboMs(g),cometMs(g),burstMs(g),awayHours(g)].map((v,i)=>v-base[i]),[1000,-4000,2000,4]);
  assert.equal(act(g,u,100,0),"deny");
  assert.deepEqual(read(JSON.stringify(g),0),g);
  g.zone=3;g.records=[1,1,1,1];g.dust=price(g);
  act(g,u,49,0);act(g,u,8,0);act(g,u,11,doubleTapMs);
  assert.deepEqual(g.levels,[3,3,0]);
  assert.deepEqual(g.talents,talents.map(()=>1));
  assert.equal(starPoints(g),1);
  g.stars=20;g.talents[0]=talentMax;
  act(g,u,95,5000);
  assert.equal(act(g,u,100,5000),"deny");
});
test("the fourth and fifth talent levels cost three points each",()=>{
  const g=fresh(0),u=start(g);
  g.stars=5;g.talents[0]=3;
  assert.equal(starPoints(g),2);
  assert.equal(learnable(g),true);
  g.talents[1]=g.talents[2]=g.talents[3]=g.talents[4]=g.talents[5]=3;
  g.stars=20;
  assert.equal(learnable(g),false);
  act(g,u,95,0);
  assert.equal(act(g,u,100,0),"deny");
  assert.equal(u.note,ko("needpoints",1));
  g.stars=21;
  assert.equal(act(g,u,100,0),"surge");
  assert.equal(starPoints(g),0);
});
test("the drone and the lens gain half again at every tenth level",()=>{
  const g=fresh(0),u=start(g);
  g.levels=[8,8,8];
  assert.deepEqual([0,1,2].map(i=>nearMilestone(g,i)),[true,true,false]);
  const plain=(1+9*11)/(1+8*10);
  const before=rate(g);
  g.dust=1e9;
  assert.equal(act(g,u,5,0),"surge");
  assert.ok(Math.abs(rate(g)/before-plain*milestoneRate)<1e-9);
  assert.equal(u.note,ko("milestone",ko("tool.0"),"Lv. 10",1.5));
});
test("the last levels hold one more milestone",()=>{
  const g=fresh(0),u=start(g);
  g.levels[0]=maxLevel-1;g.dust=cost(g,0);
  assert.equal(nearMilestone(g,0),true);
  assert.equal(act(g,u,5,0),"surge");
  assert.equal(levelText(g,0),"Lv. 60");
  assert.equal(nearMilestone(g,0),false);
});
test("a new star opens the star tab only when a talent is affordable",()=>{
  for(const [stars,tab] of [[18,0],[20,3]]) {
    const g=fresh(0),u=start(g);
    Object.assign(g,{stars,zone:3,records:[1,1,1,1],talents:talents.map(()=>3)});
    g.dust=price(g);
    act(g,u,8,0);
    assert.equal(act(g,u,11,doubleTapMs),"born");
    assert.equal(u.tab,tab);
    assert.equal(u.note,ko("reborn",ko("nature."+g.nature),ko("gift."+g.nature)));
  }
});
test("the head start talent lowers every voyage price",()=>{
  const g=fresh(0),full=price(g);
  g.talents[4]=talentMax;
  assert.equal(price(g),full*.65);
});
test("the third piece points to the archive while no relic is worn",()=>{
  const g=fresh(0),u=start(g);
  const dig=at=>{ act(g,u,50,at);act(g,u,53,at);act(g,u,55,at+55000); };
  g.records=[2,3,0,0];
  dig(0);
  assert.equal(u.note,ko("foundset"));
  g.records[0]=2;g.worn=1;
  dig(60000);
  assert.equal(u.note,ko("found",ko("relic.0"),3,1));
});
test("every star takes the next nature and chips turn it further",()=>{
  const g=fresh(0),u=start(g);
  const open=at=>{ Object.assign(g,{zone:3,records:[1,1,1,1]});g.dust=price(g);act(g,u,49,at);act(g,u,8,at); };
  open(0);
  assert.equal(act(g,u,129,offerQuietMs),"deny");
  act(g,u,11,offerQuietMs);
  assert.equal(natures[g.nature],"storm");
  assert.equal(burstRate(g),6);
  open(5000);
  g.chips=turnPrice-1;
  const later=5000+offerQuietMs;
  assert.equal(act(g,u,129,later),"deny");
  g.chips=turnPrice*2;
  assert.equal(act(g,u,129,later-1),"");
  act(g,u,129,later);act(g,u,129,later);
  assert.equal(u.turn,2);
  act(g,u,129,later);
  assert.equal(u.turn,0);
  act(g,u,129,later);act(g,u,9,later);
  assert.deepEqual([g.nature,g.chips],[1,turnPrice*2]);
  act(g,u,8,later);act(g,u,129,later+offerQuietMs);act(g,u,11,later+offerQuietMs);
  assert.deepEqual([natures[g.nature],g.chips],["streak",turnPrice]);
  assert.equal(surgeRate(g),25);
  const {nature,...old}=g;
  assert.equal(read(JSON.stringify({...old,stars:6}),6000).nature,2);
  for(const lang of Object.values(dictionary)) for(const k of natures.keys()) assert.ok(lang["nature."+k] && lang["gift."+k]);
});
test("trial depth raises all production",()=>{
  const g=fresh(0);
  const base=[rate(g),power(g)];
  g.depth=[depthMax,depthMax,10,10];
  assert.ok(Math.abs(rate(g)/base[0]-1.5)<1e-9);
  assert.equal(power(g),Math.round(base[1]*1.5));
});
test("a version 2 save gains progress fields and overspent talents are rejected",()=>{
  const {goal,talents:_,comets,bursts,charge,...old}=fresh(0);
  const g=read(JSON.stringify({...old,v:2,stars:2,dust:7}),0);
  assert.equal(g.dust,7);
  assert.equal(starPoints(g),2);
  g.talents[0]=3;
  assert.throws(()=>read(JSON.stringify(g),0));
});
test("a reward message replaces the notice of a refused purchase",()=>{
  const g=fresh(0),u=start(g);
  g.hits=5;
  act(g,u,7,0);
  act(g,u,91,0);
  assert.equal(message(g,u),u.note);
  act(g,u,7,0);
  act(g,u,50,0);act(g,u,52,0);
  act(g,u,49,0);act(g,u,7,0);
  expire(g,u,u.trial.end);
  assert.equal(message(g,u),ko("timeout",0,5));
});
test("a save from a clock that ran ahead resumes income and its flight",()=>{
  const g=fresh(9e12),u=start(g);
  act(g,u,50,9e12);act(g,u,53,9e12);
  const fixed=read(JSON.stringify(g),1000);
  assert.equal(tick(fixed,2000),1);
  assert.equal(fixed.flight.end,1000+fixed.flight.duration);
});
test("the tenth streak hit offers a violet crystal that cashes in and ends the streak",()=>{
  const g=fresh(0),u=start(g);
  for(let k=0;k<9;k++) act(g,u,u.target,k);
  assert.equal(prismAt(u,9),-1);
  act(g,u,u.target,9);
  const at=prismAt(u,9),value=prismValue(g,10);
  assert.ok(at>=0 && at!==u.target);
  assert.equal(crystal(u,at,9),"prism");
  act(g,u,u.target,10);
  assert.notEqual(u.target,at);
  const before=g.dust,expected=prismValue(g,11);
  assert.ok(expected>value);
  assert.equal(act(g,u,at,11),"bank");
  assert.ok(Math.abs(g.dust-before-expected)<.01);
  assert.equal(combo(u,11),0);
  assert.equal(prismAt(u,11),-1);
  assert.equal(prismValue(g,40),prismValue(g,90));
});
test("a violet crystal expires, breaks with the streak and never enters a trial or a burst",()=>{
  const ready=()=>{ const g=fresh(0),u=start(g); for(let k=0;k<10;k++) act(g,u,u.target,0); return [g,u]; };
  let [g,u]=ready();
  u.end=prismMs+1;
  assert.equal(prismAt(u,prismMs),-1);
  [g,u]=ready();
  act(g,u,[0,1,2,3,4].find(i=>i!==u.target && i!==prismAt(u,0)),0);
  assert.equal(prismAt(u,0),-1);
  [g,u]=ready();
  g.charge=chargeFull;act(g,u,93,0);
  assert.equal(prismAt(u,burstMs(g)),-1);
  [g,u]=ready();
  act(g,u,50,0);act(g,u,52,0);
  assert.equal(prismAt(u,0),-1);
});
test("only a complete relic can be worn, the first is free and a swap costs chips",()=>{
  const g=fresh(0),u=start(g);
  act(g,u,51,0);
  g.records=[2,3,3,3];
  assert.equal(act(g,u,120,0),"deny");
  g.records[0]=3;
  const base=[rate(g),cometSeconds(g),surgeRate(g)];
  assert.equal(act(g,u,120,0),"buy");
  assert.equal(rate(g),base[0]*2);
  g.chips=swapPrice-1;
  const swap=(i,now)=>(act(g,u,i,now),act(g,u,i,now+doubleTapMs));
  assert.equal(act(g,u,122,0),"deny");
  assert.equal(u.askWear,2);
  g.chips=swapPrice*3;
  assert.equal(act(g,u,123,5000),"menu");
  assert.equal(act(g,u,123,5000+doubleTapMs-1),"");
  assert.equal(act(g,u,122,6000),"menu");
  assert.equal(act(g,u,122,9000),"menu");
  assert.equal(g.chips,swapPrice*3);
  assert.equal(act(g,u,122,9000+doubleTapMs),"buy");
  assert.equal(rate(g),base[0]);
  assert.equal(cometSeconds(g),base[1]*4);
  swap(123,10000);
  assert.equal(surgeRate(g),base[2]+25);
  swap(121,11000);
  assert.equal(g.chips,0);
  act(g,u,u.target,0);
  assert.equal(g.charge,10);
  assert.deepEqual(read(JSON.stringify(g),g.time),g);
  g.records[1]=2;
  assert.throws(()=>read(JSON.stringify(g),0));
});
test("trials deepen only after the relic set is complete",()=>{
  const g=fresh(0),u=start(g);
  const win=()=>{ act(g,u,50,0);act(g,u,52,0); while(u.trial) act(g,u,u.target,0); };
  for(let k=0;k<3;k++) win();
  assert.deepEqual([g.records[0],g.depth[0]],[3,0]);
  const goal=trialGoal(g);
  win();
  assert.deepEqual(g.depth,[1,0,0,0]);
  assert.equal(trialGoal(g),goal+1);
  g.depth[0]=depthMax;
  const before=g.chips;
  win();
  assert.equal(g.depth[0],depthMax);
  assert.equal(g.chips-before,trialChips(g));
});
test("a dig pays more chips once its planet has no relic left",()=>{
  const g=fresh(0),u=start(g);
  g.records[0]=2;
  act(g,u,50,0);
  for(const [chips,at] of [[1,0],[5,60000]]) {
    act(g,u,53,at);act(g,u,55,at+55000);
    assert.equal(g.chips,chips);
  }
  assert.equal(digChips(g,0),4);
});
test("an unfinished goal opens its panel and says how, except during a trial",()=>{
  const g=fresh(0),u=start(g);
  g.goal=goals.findIndex(goal=>goal.how==="relic");
  act(g,u,91,0);
  assert.equal(u.tab,1);
  assert.equal(u.note,ko("how.relic"));
  g.goal=goals.findLastIndex(goal=>goal.how==="relic");
  g.records[0]=3;
  act(g,u,91,0);
  assert.deepEqual([u.tab,u.note],[0,ko("how.relicfull")]);
  g.goal=goals.findIndex(goal=>goal.how==="research");
  act(g,u,50,0);act(g,u,52,0);act(g,u,91,0);
  assert.equal(u.tab,1);
  for(const lang of Object.values(dictionary)) for(const goal of goals) assert.ok(lang["how."+goal.how]);
});
test("contracts fill the card between long goals and survive claiming one",()=>{
  const g=fresh(0),u=start(g);
  g.goal=contractsFrom-1;g.best=30;
  act(g,u,91,0);
  assert.equal(goalState(g).key,"contract.0");
  g.hits+=contracts[0].need;act(g,u,91,0);
  assert.equal(g.deal.k,1);
  g.stars=5;
  assert.equal(goalState(g).key,"goal."+contractsFrom);
  act(g,u,91,0);
  assert.deepEqual([g.goal,g.deal.k],[contractsFrom+1,1]);
  assert.deepEqual(read(JSON.stringify(g),0),g);
  assert.deepEqual(read(JSON.stringify({...g,deal:null}),0).deal,{k:0,from:g.hits});
});
test("contracts repeat after the last goal and count from the moment they are dealt",()=>{
  const g=fresh(0),u=start(g);
  g.goal=goals.length;g.hits=1000;
  g.deal={k:0,from:1000};
  assert.equal(goalState(g).value,0);
  assert.deepEqual(read(JSON.stringify(g),0),g);
  g.hits+=contracts[0].need;
  const before=g.chips;
  assert.equal(act(g,u,91,0),"surge");
  assert.equal(g.chips-before,contracts[0].chips);
  assert.equal(g.deal.k,1);
  act(g,u,91,1);
  assert.equal(act(g,u,91,doubleTapMs),"");
  assert.equal(g.deal.k,1);
  g.chips=skipPrice-1;
  assert.equal(act(g,u,91,doubleTapMs+1),"deny");
  g.chips=skipPrice;
  act(g,u,91,doubleTapMs+2);
  assert.equal(g.deal.k,2);
  assert.equal(g.chips,0);
  for(const lang of Object.values(dictionary)) for(const k of contracts.keys()) assert.ok(lang["contract."+k]);
});
test("a vow locks one tool for a star and finishing that star seals it",()=>{
  const g=fresh(0),u=start(g);
  let at=0;
  const finish=vow=>{
    at+=5000;
    Object.assign(g,{zone:3,records:[1,1,1,1]});
    g.dust=price(g);
    act(g,u,49,at);act(g,u,8,at);
    assert.equal(act(g,u,[114,125,126,127][vow],at+offerQuietMs-1),"");
    assert.equal(act(g,u,[114,125,126,127][vow],at+offerQuietMs),"menu");
    act(g,u,11,at+offerQuietMs);
  };
  g.stars=3;g.talents[4]=3;
  finish(1);
  assert.deepEqual([g.vow,g.seals],[1,0]);
  assert.deepEqual(g.levels,[0,9,0]);
  g.dust=1e9;act(g,u,49,at);
  assert.equal(act(g,u,5,at),"deny");
  assert.equal(act(g,u,6,at),"buy");
  finish(0);
  assert.deepEqual([g.vow,g.seals],[0,1]);
  g.stars=maxStars;
  finish(2);
  assert.equal(g.stars,maxStars);
  finish(3);
  assert.equal(finished(g),false);
  finish(0);
  assert.equal(g.seals,allSeals);
  assert.equal(finished(g),true);
  g.stars=10;
  finish(3);finish(0);
  assert.equal(g.stars,13);
});
test("the last star offers no vow once every tool is sealed",()=>{
  const choices=(stars,seals,vow)=>vowChoices({...fresh(0),stars,seals,vow},maxStars);
  assert.deepEqual(choices(maxStars-1,allSeals,0),[0]);
  assert.deepEqual(choices(maxStars-2,allSeals,3),[0]);
  assert.deepEqual(choices(maxStars-1,3,0),[0,1,2,3]);
  const stuck={...fresh(0),stars:maxStars,seals:allSeals,vow:3};
  assert.equal(read(JSON.stringify(stuck),0).vow,0);
});
test("the last star repeats until every long goal is claimed",()=>{
  const g={...fresh(0),stars:maxStars,seals:allSeals,zone:3,records:[3,3,3,3],goal:goals.length-1,deal:{k:0,from:0}},u=start(g);
  g.dust=price(g);
  assert.equal(act(g,u,8,1000),"menu");
  assert.equal(act(g,u,11,3000),"born");
  assert.deepEqual([g.stars,g.zone,g.vow,u.accent.slice(0,-1)],[maxStars,0,0,"N"]);
  assert.equal(complete(g),false);
  Object.assign(g,{zone:3,goal:goals.length});
  g.dust=price(g);
  act(g,u,49,5000);
  assert.equal(act(g,u,8,6000),"deny");
  assert.equal(complete(g),true);
});
test("vows stay closed until the first new star",()=>{
  const g=fresh(0),u=start(g);
  Object.assign(g,{zone:3,records:[1,1,1,1],dust:1e12});
  act(g,u,8,0);
  assert.equal(act(g,u,125,offerQuietMs),"deny");
  act(g,u,11,offerQuietMs);
  assert.deepEqual([g.stars,g.vow],[1,0]);
});
test("automatic buying never drops a funded voyage below its price",()=>{
  const g=fresh(0),u=start(g);
  Object.assign(g,{zone:3,stars:3,seals:allSeals,levels:[15,20,20]});
  g.dust=price(g)*1.005;
  automate(g,u,0);
  assert.ok(g.dust>=price(g));
});
test("a refused order follows the price after the tool buys itself",()=>{
  const g=fresh(0),u=start(g);
  g.seals=1;g.levels[0]=3;g.dust=5000;u.bulk=1;
  act(g,u,5,0);
  automate(g,u,0);
  g.dust=order(g,0,10).total-1;
  assert.equal(message(g,u),ko("need",1));
});
test("a sealed tool buys one level a second while it costs at most a tenth of the balance",()=>{
  const g=fresh(0),u=start(g);
  g.seals=3;g.vow=2;g.dust=cost(g,0)*10-1;
  automate(g,u,0);
  assert.deepEqual(g.levels,[0,0,0]);
  g.dust=1e6;
  automate(g,u,1000);automate(g,u,1500);
  assert.deepEqual(g.levels,[1,0,0]);
  automate(g,u,2000);
  assert.deepEqual(g.levels,[2,0,0]);
});
test("an excavation survives rebirth while cargo blocks it",()=>{
  const g=fresh(0),u=start(g);
  Object.assign(g,{zone:3,records:[1,1,1,1]});
  g.dust=price(g);
  act(g,u,50,0);act(g,u,54,0);act(g,u,49,0);
  assert.equal(act(g,u,8,0),"deny");
  g.flight=null;
  act(g,u,53,0);act(g,u,49,0);act(g,u,8,0);act(g,u,11,doubleTapMs);
  assert.equal(g.stars,1);
  assert.equal(g.flight.zone,3);
});
test("a version 3 save keeps its progress and gains the later fields",()=>{
  const {worn,depth,vow,seals,deal,nature,...old}=fresh(0);
  const g=read(JSON.stringify({...old,v:3,goal:24,stars:12,dust:7}),0);
  assert.deepEqual({...fresh(0),goal:24,stars:12,dust:7,deal:{k:0,from:0}},g);
});
test("a save without the goal order returns to the first star goal",()=>{
  const load=(goal,extra={})=>{
    const {order,...old}=fresh(0);
    return read(JSON.stringify({...old,stars:5,goal,...extra}),0);
  };
  for(const [goal,kept] of [[13,13],[14,14],[15,14],[16,14],[17,14],[18,18]]) assert.deepEqual([load(goal).goal,load(goal).order],[kept,2]);
  [26,27,27,27,28,30,32,34,37].forEach((kept,k)=>assert.equal(load(26+k,{order:1}).goal,kept));
  assert.equal(load(16,{order:1}).goal,16);
});
const offered=(stars=3,rolls=[0,0],props={})=>{
  const g={...fresh(0),stars,zone:1,records:[1,1,1,1],...props},s=start(g);
  g.dust=price(g);
  assert.equal(act(g,s,8,0,()=>rolls.shift()??0),"travel");
  return [g,s];
};
const routeAt=(site,props={})=>({...fresh(0),stars:3,zone:2,site,...props});
test("routes are offered only on the third planet from the third star",()=>{
  assert.equal(offered(2)[0].offer,null);
  assert.deepEqual(offered()[0].offer,[0,1]);
  assert.deepEqual(offered(3,[.99,.99])[0].offer,[5,4]);
  for(let a=0;a<1;a+=.09) for(let b=0;b<1;b+=.09) {
    const [left,right]=offered(3,[a,b],{modules:[moduleMax,moduleMax,moduleMax]})[0].offer;
    assert.ok(left!==right && left<5 && right<5);
  }
});
test("the left and right cards pick their own route after the guard",()=>{
  for(const [button,site] of [[1,0],[2,1]]) {
    const [g,s]=offered(),before=[g.hits,g.dust];
    assert.equal(act(g,s,button,offerQuietMs-1),"");
    for(const i of [0,3,4]) assert.equal(act(g,s,i,offerQuietMs),"");
    assert.deepEqual([g.hits,g.site],[before[0],-1]);
    assert.equal(act(g,s,button,offerQuietMs),"travel");
    assert.deepEqual([g.site,g.offer,g.hits],[site,null,before[0]]);
  }
});
test("an open offer blocks trials and overcharge and holds the running burst",()=>{
  const g={...fresh(0),stars:3,zone:1,records:[1,1,1,1],charge:chargeFull},s=start(g);
  act(g,s,93,0);
  g.dust=price(g);
  act(g,s,8,1000,()=>0);
  g.charge=chargeFull;
  act(g,s,50,2000);
  assert.deepEqual([act(g,s,52,2000),act(g,s,93,2000),s.trial],["deny","deny",null]);
  act(g,s,1,9000);
  assert.equal(s.burst,9000+burstMs(g)-1000);
});
test("a route lasts through the fourth planet and ends with the star",()=>{
  const [g,s]=offered();
  act(g,s,1,offerQuietMs);
  g.dust=price(g);
  act(g,s,8,2000);
  assert.deepEqual([g.zone,g.site,g.offer],[3,0,null]);
  g.dust=price(g);
  act(g,s,8,3000);
  act(g,s,11,4000);
  assert.deepEqual([g.stars,g.site,g.offer],[4,-1,null]);
});
test("each route changes only its own numbers",()=>{
  const numbers=g=>{
    const charged={...g};
    addCharge(charged,5);
    return [rate(g),charged.charge,burstRate(g),cometChance(g),prismValue(g,20),price(g)];
  };
  const base=numbers(routeAt(-1)),ratio=site=>numbers(routeAt(site)).map((n,i)=>Math.round(n/base[i]*100)/100);
  assert.deepEqual([0,1,2,3,4,5].map(ratio),[
    [1.5,1,1,1,1,1],[1,2,1.33,1,1,1],[1,1,1,2.67,1,1],[1,1,1,1,6,1],[1,1,1,1,1,.75],[1,1,1,1,1,1]]);
});
test("the violet route keeps the streak and the fossil route pays once",()=>{
  const g=routeAt(3),s=start(g);
  Object.assign(s,{combo:12,end:1000,prism:{at:2,end:1000}});
  assert.equal(act(g,s,2,500),"bank");
  assert.deepEqual([combo(s,900),s.end],[12,500+comboMs(g)]);
  const [h,u]=offered(3,[.99,0]);
  act(h,u,1,offerQuietMs);
  assert.deepEqual([h.site,h.chips],[5,40]);
});
test("offers and routes survive a save and broken ones are rejected",()=>{
  const [g]=offered(),load=props=>read(JSON.stringify({...g,...props}),0);
  assert.deepEqual(load().offer,[0,1]);
  const {site,offer,...old}=g;
  const plain=read(JSON.stringify(old),0);
  assert.deepEqual([plain.site,plain.offer],[-1,null]);
  for(const props of [{site:6,offer:null},{site:1},{offer:[1,1]},{offer:[0,6]},{offer:[0]},{stars:2},{zone:1}]) assert.throws(()=>load(props));
});
test("the longest lines stay inside their labels",()=>{
  const glyphs={" ":4,i:2,l:3,t:4,I:4,f:5,k:5,".":2,",":2,":":2,"!":2,"·":5,"[":4,"]":4,"(":5,")":5,"'":3};
  const width=text=>[...text].reduce((n,c)=>n+(glyphs[c]??(/[가-힣]/.test(c) ? 7 : 6)),0);
  const longest=(t,keys)=>keys.map(key=>t(key)).sort((a,b)=>width(b)-width(a))[0];
  for(const t of [ko,en]) {
    const tool=longest(t,["tool.0","tool.1","tool.2"]),each=(name,n,f)=>Array.from({length:n},(_,k)=>f(name+"."+k));
    const wear=longest(t,each("wear",4,k=>k)),natureLines=[0,1,2,3].map(k=>t("nature",t("nature."+k),t("gift."+k)));
    const lines=[
      ...natureLines.flatMap(line=>[[line+"   ·   "+t("seals",3),260,.9],...[1,2,3].map(k=>[line+"   ·   "+t("vow."+k),260,.9])]),
      ...natureLines.map(line=>[line+"   ·   "+t("done"),260,.9]),
      [t("timeout",28,29),178,.95],[t("lava",28,29),178,.95],
      [t("ending",maxStars),178,.95],[t("complete"),176,1.4],[t("record",9999),178,.95],
      [t("wearask",swapPrice),178,.95],...[0,1,2,3].map(k=>[t("weareffect",t("relic."+k),t("wear."+k)),164,.83]),
      [t("worn",wear),178,.95],[t("needset",wear),178,.95],[t("vowwon",tool),178,.95],
      ...[0,1,2,3].map(k=>[t("reborn",t("nature."+k),t("gift."+k)),178,.95]),
      [t("milestone",tool,"Lv. 60",11.39),178,.95],[t("deeper",15,20,60),178,.95],[t("charging",95),178,.95],
      [t("depthup",14,20,60,15),150,.85],[t("depth",15,20,60),150,.85],[t("prism","999.9M"),156,1.12],[t("prismkeep","999.9M"),156,1.12],
      ...["vowgain","vowowned","vowdouble"].map(key=>[t("vowcost",92,tool)+" · "+t(key),272,.92]),
      ...["relic.0","relic.1","relic.2","relic.3","setdone","trialwon","stars50","stars75","relicsall","goalsall"].map(key=>[t(key),176,1.4]),
      ...["wrong","wrongmirror","how.burst","how.comet","how.relicfull"].map(key=>[t(key),178,.95]),
      ...["auto","manual","speed"].flatMap(k=>[[t(k)+"  +1500%",97,.89],[t("research",t(k),1500),178,.95]]),[t("cost",98),42,.92],
      ...goals.flatMap((goal,k)=>k<contractsFrom ? [] : [[t("nextgoal",t("goal."+k),goal.need,goal.need),178,.95]]),
      [t("vowfree"),272,.92],[t("goalrun"),264,1],[t("keeplist"),258,.92],[t("rarebonus"),42,.85],[t("tip"),272,.88],[t("chooseroute"),156,1.12],
      ...each("route",6,k=>k).flatMap(k=>[[t(k),70,.9],[t(k+".a"),70,.76],[t(k+".b"),70,.76],[t("landed",t(k)),178,.95]]),
      ...each("vowpick",4,k=>[t(k),55,.8]),...each("effect",6,k=>[t(k),78,.8])
    ];
    for(const [line,room,scale] of lines) assert.ok(width(line)*scale<=room,line+" "+width(line)*scale+"/"+room);
  }
});
test("the bridge opens the title on the saved planet",()=>{
  const source=name=>readFileSync(new URL(name,import.meta.url),"utf8");
  assert.ok(source("scripts/main.js").includes('send(s,"open",s.g.zone)'));
  assert.ok(source("virtual.js").includes("frame([],3,0,data??0)"));
});
test("travelling on with an open offer keeps the held burst",()=>{
  const g={...fresh(0),stars:3,zone:1,records:[1,1,1,1],charge:chargeFull},s=start(g);
  act(g,s,93,0);
  g.dust=price(g);
  act(g,s,8,1000,()=>0);
  g.dust=price(g);
  assert.equal(act(g,s,8,3000,()=>0),"travel");
  assert.equal(g.zone,3);
  act(g,s,1,9000);
  assert.equal(s.burst,9000+burstMs(g)-1000);
});
test("a wrong trial hit names the crystal that counts until the next hit",()=>{
  for(const [zone,key] of [[0,"wrong"],[2,"wrongmirror"]]) {
    const g=fresh(0),s=start(g);
    g.zone=zone;act(g,s,50,0);act(g,s,52,0);
    act(g,s,zone ? s.target : (s.target+1)%5,1000);
    assert.equal(s.note,ko(key));
    act(g,s,correct(g,s),1500);
    assert.notEqual(s.note,ko(key));
  }
});
test("a comet explains itself while it crosses until the first catch",()=>{
  const g=fresh(0),s=start(g);
  s.first=1000;comet(s,9000,()=>.2);
  assert.equal(message(g,s,9000),ko("how.comet"));
  assert.equal(message(g,s,s.cometEnd),ko("welcome"));
  act(g,s,42+s.direction%2,9200);
  s.nextComet=20000;comet(s,20000,()=>.2);
  assert.equal(message(g,s,20000),s.note);
});
test("the first full bolt says how to use it",()=>{
  const g=fresh(0),s=start(g);
  g.charge=95;act(g,s,s.target,1000);
  assert.equal(s.note,ko("how.burst"));
  g.bursts=1;act(g,s,s.target,1500);
  assert.notEqual(s.note,ko("how.burst"));
});
test("a sealed core vow costs less and only then",()=>{
  const at=(seals,vow)=>price({...fresh(0),stars:9,seals,vow})/price({...fresh(0),stars:9});
  assert.deepEqual([at(3,3),at(4,3),at(7,1),at(7,2)].map(n=>Math.round(n*100)),[15,8,50,40]);
});
test("research continues past thirty while the fossil route stops there",()=>{
  const g=fresh(0),u=start(g);
  Object.assign(g,{modules:[30,30,30],chips:62,zone:0});
  act(g,u,51,0);
  assert.equal(act(g,u,56,0),"buy");
  assert.deepEqual([g.modules[0],g.chips],[31,0]);
  Object.assign(g,{modules:[59,0,0],chips:98});
  assert.equal(act(g,u,56,700),"buy");
  assert.deepEqual([g.modules[0],g.chips,act(g,u,56,1400)],[60,0,"deny"]);
  const h={...fresh(0),stars:3,zone:1,records:[1,1,0,0],modules:[30,30,30]};
  h.dust=price(h);
  act(h,start(h),8,0,()=>.999);
  assert.ok(!h.offer.includes(5));
});
test("a paid contract names the next long goal",()=>{
  const g=fresh(0),u=newSession(g,(k,...a)=>[k,...a].join("|"));
  Object.assign(g,{goal:35,depth:[3,0,0,0],deal:{k:0,from:0},hits:150});
  act(g,u,91,0);
  assert.equal(u.note,"nextgoal|goal.35|3|10");
  assert.equal(g.deal.k,1);
});
test("the fifth hit in a row shows the burst effect",()=>{
  const g=fresh(0),u=start(g);
  for(let k=1;k<5;k++) { act(g,u,u.target,k*100); assert.equal(u.accent,"idle"); }
  act(g,u,u.target,500);
  assert.match(u.accent,/^F[0-4][01]$/);
});
test("a relic piece, a full relic and a deeper trial each show their own effect",()=>{
  const g=fresh(0),u=start(g);
  const won=now=>{ u.tab=1; act(g,u,52,now); while(u.trial) act(g,u,correct(g,u),now+=100); return u.accent; };
  assert.match(won(10000),/^R0/);
  assert.match(won(20000),/^R0/);
  assert.match(won(30000),/^E0/);
  assert.match(won(40000),/^T[01]$/);
  g.flight={kind:0,zone:1,duration:1000,end:50000,reward:0};
  act(g,u,55,51000); assert.match(u.accent,/^R1/);
  g.flight={kind:1,zone:1,duration:1000,end:53000,reward:5};
  act(g,u,55,54000); assert.match(u.accent,/^H/);
});
test("a swap or skip question leaves the status line when it expires",()=>{
  const g={...fresh(0),zone:2,records:[3,3,3,3],worn:0,chips:50,goal:contractsFrom,deal:{k:0,from:0}},u=start(g);
  u.tab=2;
  const expires=(i,ask,after,now)=>{
    act(g,u,i,now);
    assert.equal(message(g,u,now+2999),ask);
    assert.equal(message(g,u,now+3000),ko(after));
  };
  expires(122,ko("wearask",swapPrice),"welcome",1000);
  expires(91,ko("skipask",skipPrice),"welcome",9000);
  u.tab=1;
  act(g,u,52,20000);
  expires(91,ko("skipask",skipPrice),"hint.2",21000);
  assert.equal(g.chips,50);
});
test("depth gives the first two trials one more second every three levels",()=>{
  const g=fresh(0),at=(zone,depth)=>{ g.zone=zone;g.depth[zone]=depth;return budget(g); };
  assert.deepEqual([0,1,2,3].map(zone=>[at(zone,2),at(zone,3),at(zone,15)]),[[16,17,21],[16,17,21],[21,21,21],[25,25,25]]);
});
test("correct trial hits count for the trial contract and wrong ones do not",()=>{
  const g=fresh(0),u=start(g);
  act(g,u,50,0);act(g,u,52,0);
  act(g,u,correct(g,u),1000);
  act(g,u,(correct(g,u)+1)%5,1500);
  assert.equal(g.struck,1);
});
test("automatic levels announce only a tool bonus",()=>{
  const g={...fresh(0),stars:5,seals:7,dust:1e6,levels:[7,0,0]},u=start(g);
  assert.equal(automate(g,u,3000),false);
  assert.equal(u.accent,"idle");
  assert.equal(automate(g,u,4000),true);
  assert.match(u.accent,/^X0/);
  assert.equal(u.note,ko("milestone",ko("tool.0"),"Lv. 10",1.5));
  Object.assign(g,{levels:[8,0,0]});
  u.tab=1;u.accent="idle";
  assert.equal(automate(g,u,5000),true);
  assert.equal(u.accent,"idle");
});
test("star marks, the last star and the last seal show their own effect",()=>{
  const born=(stars,seals=0,vow=0)=>{
    const g={...fresh(0),stars,seals,vow,zone:3,records:[1,1,1,1]},u=start(g);
    g.dust=price(g);
    act(g,u,8,1000);act(g,u,11,2000);
    return u.accent.slice(0,-1);
  };
  assert.deepEqual([born(0),born(9),born(8,4,3),born(24),born(49),born(74),born(97),born(98),born(99,3,3),born(99,1,3)],
    ["N","Y0","Y0","Y1","Y2","Y5","N","W","W","N"]);
});
test("the last relic and the last goal show their own banner",()=>{
  const g={...fresh(0),records:[3,3,3,2],flight:{kind:0,zone:3,duration:1000,end:1000,reward:0}},u=start(g);
  u.tab=1;act(g,u,55,2000);
  assert.match(u.accent,/^Y3/);
  Object.assign(g,{goal:goals.length-1,depth:[10,10,10,10],deal:{k:0,from:0}});
  act(g,u,91,9000);
  assert.match(u.accent,/^Y4/);
  assert.equal(g.goal,goals.length);
});
test("a streak record is announced once per streak and never in the first one",()=>{
  const g={...fresh(0),best:10},u=start(g),seen=[];
  for(let k=1;k<14;k++) if(act(g,u,u.target,k*500)==="surge") seen.push(u.combo);
  assert.deepEqual(seen,[11]);
  assert.equal(u.note,ko("record",11));
  const h=fresh(0),v=start(h);
  for(let k=1;k<14;k++) assert.notEqual(act(h,v,v.target,k*500),"surge");
});
test("a tool bonus level shows its own effect",()=>{
  const g=fresh(0),u=start(g);
  g.dust=1e9; g.levels[0]=8;
  act(g,u,5,2000); assert.match(u.accent,/^X0/);
  act(g,u,5,3000); assert.match(u.accent,/^U0/);
});
test("first research upgrade works at level one including saved transport",()=>{
  const g=fresh(0),u=start(g);g.chips=2;
  act(g,u,51,0);act(g,u,56,0);
  assert.equal(rate(g),1.25);
  act(g,u,50,0);act(g,u,54,0);
  assert.equal(read(JSON.stringify(g),0).flight.reward,56.25);
  assert.equal(tick(g,4000),5);
});

