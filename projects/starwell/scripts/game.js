import {archive,checkArchive,correct,doubleTapMs,expire,explore,hitTrial,tips} from "./exploration.js";
import {addCharge,allSeals,autoRate,awayHours,burstMs,burstRate,bursting,chargeFull,checkProgress,cometSeconds,comboMs,contracts,contractsFrom,deal,doubleStar,earnedSeals,fossilUntil,freshDepth,freshProgress,freshRoute,goals,goalState,goldRate,headStart,learnable,natures,nextNature,nextStars,routeChips,routed,routes,sealed,skipPrice,starPoints,surgeRate,survey,swapPrice,talentMax,talentPrice,talents,totalDepth,turnPrice,vowChoices,vowed,voyageRate} from "./progress.js";
// Rates are per real second. Keep fractional production across saves.
export const sectors = [
  {name:"zone.0", goal:2000, factor:1},
  {name:"zone.1", goal:150000, factor:4},
  {name:"zone.2", goal:8000000, factor:16},
  {name:"zone.3", goal:400000000, factor:64}
];
export const tools = ["tool.0", "tool.1", "tool.2"];
// Save zero-based purchase counts. The base ability is already active at Lv. 1.
export const maxLevel = 59;
export const levelText = (g,i) => "Lv. "+(1+g.levels[i]);
export const maxStars = 99;
export const bulkModes = [1,10,maxLevel];
const valid = (v,max) => Number.isSafeInteger(v) && v >= 0 && v <= max;
export function fresh(now) {
  return {v:4,...archive(),...freshProgress(),...freshDepth(), time:now, dust:0, levels:[0,0,0], zone:0, stars:0, hits:0, best:0, total:0};
}
export function read(data,now) {
  if (!data) return fresh(now);
  const g=JSON.parse(data);
  if (g.v===1 && valid(g.zone,3)) {
    Object.assign(g,archive(),{v:2});
    for(let i=0;i<g.zone;i++) g.records[i]=1;
  }
  if (g.v===2) Object.assign(g,freshProgress(),{v:3});
  if (g.v===3) Object.assign(g,freshDepth(),{v:4});
  if (g.v===4 && g.goal>=contractsFrom && g.deal===null) deal(g,0);
  g.nature??=g.stars%natures.length;
  // The order field names the goal sequence that the saved index belongs to.
  if(g.order!==1 && g.order!==2 && g.goal>=14 && g.goal<=17) g.goal=14;
  if(g.order!==2) {
    g.goal=[27,27,27,28,30,32,34,37][g.goal-27]??g.goal;
    g.order=2;
  }
  g.struck??=0;
  g.site??=-1;
  g.offer??=null;
  if (g.v!==4 || !checkArchive(g) || !Array.isArray(g.levels) || g.levels.length!==3 ||
      !g.levels.every(n=>valid(n,maxLevel)) || !valid(g.zone,sectors.length-1) ||
      !valid(g.stars,maxStars) || !checkProgress(g) || !valid(g.time,Number.MAX_SAFE_INTEGER) ||
      ![g.dust,g.total,g.best,g.hits].every(v=>Number.isFinite(v) && v>=0)) throw Error("Unknown save");
  g.time=Math.min(g.time,now);
  if(g.flight) g.flight.end=Math.min(g.flight.end,now+g.flight.duration);
  if(finished(g)) g.vow=0;
  return g;
}
function mult(g) { return sectors[g.zone].factor * (1+g.stars) * (1+g.levels[2]*.5) * (1+totalDepth(g)/100); }
// The drone and the lens gain half again at every tenth displayed level.
export const milestoneStep=10, milestoneRate=1.5;
const milestones=level=>Math.floor((1+level)/milestoneStep);
const milestoneGain=level=>milestoneRate**milestones(level);
export const nearMilestone=(g,i)=>i<2 && g.levels[i]<maxLevel && milestones(g.levels[i]+1)>milestones(g.levels[i]);
export function rate(g) { const d=g.levels[0]; return (1+d*(d+2))*milestoneGain(d)*mult(g)*(1+.25*g.modules[0])*autoRate(g); }
export function rateText(g) {
  const r=rate(g);
  return r<100 ? String(Math.round(r*10)/10) : fmt(r);
}
export function power(g) { const l=g.levels[1]; return Math.round((3+l*(l+3))*milestoneGain(l)*mult(g)*(1+.25*g.modules[1])); }
const costAt=(i,level)=>Math.ceil([12,24,80][i]*[1.68,1.72,2.06][i]**level);
export function cost(g,i) { return costAt(i,g.levels[i]); }
// The largest mode buys what the balance covers. Every mode offers at least one level.
export function order(g,i,mode=1) {
  const left=maxLevel-g.levels[i],limit=Math.min(mode,left);
  let count=0,total=0;
  while(count<limit) {
    const next=costAt(i,g.levels[i]+count);
    if(mode===maxLevel && count && total+next>g.dust) break;
    total+=next;
    count++;
  }
  return {count,total};
}
export const priceGrowth=3.2;
// Voyages cost less under a vow in proportion to how much the locked tool is missed.
const vowPrice=[1,.5,.4,.15],doublePrice=.08;
export const vowRate=(seals,vow)=>doubleStar(seals,vow) ? doublePrice : vowPrice[vow];
export function price(g) { return Math.round(sectors[g.zone].goal*(1+g.stars)**priceGrowth*vowRate(g.seals,g.vow)*voyageRate(g)); }
// The last star can be repeated until every seal is won and every long goal is claimed.
export const finished=g=>g.stars===maxStars && g.seals===allSeals;
export const complete=g=>finished(g) && g.goal===goals.length;
// A sealed tool buys itself while one level costs at most a tenth of the balance and leaves a funded voyage funded.
export function automate(g,s,now) {
  if(now<s.nextAuto) return false;
  s.nextAuto=now+1000;
  let bonus=false;
  for(let k=0;k<tools.length;k++) {
    if(!sealed(g,k) || vowed(g,k) || g.levels[k]>=maxLevel || cost(g,k)*10>g.dust) continue;
    const next=cost(g,k),voyage=price(g);
    if(g.dust>=voyage && g.dust-next<voyage) continue;
    const leap=nearMilestone(g,k);
    g.dust-=next;
    g.levels[k]++;
    if(leap && !bonus && !s.menu) {
      bonus=true;
      if(!s.tab && now>=s.accentUntil) accent(s,"X"+k,now);
      if(now>=s.hold && !s.waiting && !s.trial) {
        s.note=s.t("milestone",s.t(tools[k]),levelText(g,k),milestoneRate);
        hold(s,now);
      }
    }
  }
  return bonus;
}
function give(g,n) { g.dust+=n; g.total+=n; return n; }
export function tick(g,now) {
  const elapsed=Math.max(0,Math.min(awayHours(g)*3600,(now-g.time)/1000));
  g.time=Math.max(g.time,now);
  return give(g,rate(g)*elapsed);
}
export function preview(g,i,t,count=1) {
  if(g.levels[i]>=maxLevel) return t("max");
  const next={...g,levels:g.levels.slice()};
  next.levels[i]+=count;
  return i===0 ? t("nextauto",rateText(g),rateText(next)) : i===1 ? t("nextmanual",fmt(power(g)),fmt(power(next))) :
    t("nextmult",1+g.levels[2]*.5,1+next.levels[2]*.5);
}
// Every field starts with a unique marker. UI string subtraction removes ALL
// occurrences, so repeated hits must never share the prefix being stripped.
// EXP-30: a cut result that starts with a digit becomes a number and one that
// starts with + or - becomes an operator, so each value starts with P or _.
export const lanes="ABCDE", impactWidth=8, amountWidth=9, idleImpact="_".repeat(impactWidth-1);
export function start(g,t) { return {t,tab:0,trial:null,target:g.hits%5, combo:0, end:0, menu:0,
  impacts:[], cursor:0, first:0, waiting:0, note:t("welcome"), bulk:0, burst:0, prism:null, pick:0, turn:0, nextAuto:0, skipUntil:0, mark:0, askWear:-1, askUntil:0,
  hold:0, quietUntil:0, held:0, late:false,
  accent:"idle", accentUntil:0, nextComet:0, cometEnd:0, direction:-1, flightHeight:16, rare:false}; }
// A result line stays while crystals are pressed. Every hit already shows its amount on the planet.
export const holdMs=2500;
export function hold(s,now,ms=holdMs) { s.hold=now+ms; }
export function settle(g,s,now) {
  if(!expire(g,s,now)) return;
  accent(s,"D",now);
  hold(s,now);
  s.late=true;
}
// Screens that replace a button under the pointer ignore the second press of a double press.
export const offerQuietMs=1200;
const quiet=(s,now,ms=doubleTapMs)=>{ s.quietUntil=now+ms; };
const guarded=i=>i===8 || i===11 || i===53 || i===54 || (i>=100 && i<100+talents.length);
export function impactFields(s,now) {
  let keys="",amounts="";
  for(let j=0;j<lanes.length;j++) {
    const hit=s.impacts[j], active=hit && now<hit.until;
    keys+=lanes[j]+(active?hit.key:idleImpact);
    amounts+=lanes[j].toLowerCase()+("_"+(active?hit.amount:"")).padEnd(amountWidth-1,"_");
  }
  return [keys,amounts];
}
export function combo(s,now) { return now<s.end ? s.combo : 0; }
export function message(g,s,now) {
  if(now>=s.hold && [s.t("wearask",swapPrice),s.t("skipask",skipPrice)].includes(s.note)) s.note=s.t(s.trial ? tips[g.zone] : "welcome");
  if(!s.waiting) return !g.comets && !s.trial && now>=s.hold && now<s.cometEnd ? s.t("how.comet") : s.note;
  const total=s.waiting();
  if(!total) return s.t("max");
  const left=Math.ceil(total-g.dust);
  return left>0 ? s.t("need",fmt(left)) : s.t("ready");
}
export function crystal(s,i,now) {
  return s.trial?.danger===i ? "lava" : prismAt(s,now)===i ? "prism" : s.target===i || (!s.trial && bursting(s,now)) ? "gold" : "blue";
}
// Every tenth streak hit turns one plain crystal violet. Hitting it cashes the streak in and ends it.
export const prismMs=5000, prismStep=10, prismCap=40;
export const prismAt=(s,now)=>s.prism && !s.trial && !bursting(s,now) && now<s.prism.end && combo(s,now)>=prismStep ? s.prism.at : -1;
export const prismValue=(g,streak)=>power(g)*goldRate(g)*Math.min(prismCap,streak)**2/40*(routed(g,"violet") ? 6 : 1);
function cashIn(g,s,i,now) {
  const streak=combo(s,now),n=give(g,prismValue(g,streak));
  g.hits++;
  const keeps=routed(g,"violet");
  s.combo=keeps ? streak : 0;
  if(keeps) s.end=now+comboMs(g);
  s.prism=null;
  impact(s,i,"viol",n,now);
  accent(s,"V",now);
  s.note=s.t(keeps ? "bankedkeep" : "banked",streak,fmt(n));
  return "bank";
}
function impact(s,i,tint,n,now) {
  const j=s.cursor, pulse=s.impacts[j]?.pulse===1 ? 0 : 1;
  s.impacts[j]={key:"P"+i+tint+pulse,amount:"+"+fmt(n),pulse,until:now+580};
  s.cursor=(j+1)%lanes.length;
}
function aim(s,i,now,rand) {
  const free=[1,2,3,4].map(k=>(i+k)%5).filter(k=>k!==prismAt(s,now));
  s.target=free[Math.floor(rand()*free.length)];
  if(s.combo%prismStep || bursting(s,now)) return;
  const plain=free.filter(k=>k!==s.target);
  s.prism={at:plain[Math.floor(rand()*plain.length)],end:now+prismMs};
}
// Start the clock when the play view can actually create the moving button.
export const crossingMs=3600, flightRange=16, rareChance=1/8, rareRate=5;
export const cometChance=g=>routed(g,"comet") ? 1/3 : rareChance;
export function comet(s,now,rand=Math.random,every=24000,chance=rareChance) {
  if(!s.first || s.menu || s.trial) return -1;
  if(now>=(s.nextComet || s.first+8000)) {
    // Pick uniformly among the other headings and draw a fresh vertical offset.
    s.direction=s.direction<0 ? Math.floor(rand()*4) : (s.direction+1+Math.floor(rand()*3))%4;
    s.flightHeight=Math.floor(rand()*(2*flightRange+1));
    s.rare=rand()<chance;
    s.cometEnd=now+crossingMs;
    s.nextComet=now+every;
  }
  return now<s.cometEnd ? s.direction : -1;
}
export function clearEffects(s) {
  s.cometEnd=0;
  s.impacts=[];
  s.accent="idle";
}
function accent(s,name,now,ms=520) {
  s.accent=name+(s.accent===name+"0"?"1":"0");
  s.accentUntil=now+ms;
}
function reveal(g,s,z,before,plain,now) {
  const n=g.records[z];
  if(n===before) accent(s,plain,now,plain==="T" ? 1500 : 520);
  else accent(s,g.records.every(r=>r===3) ? "Y3" : (n===3 ? "E" : "R")+z,now,1500);
}
const skipMs=3000;
function claim(g,s,now) {
  const goal=goalState(g);
  if(goal.done) {
    g.chips+=goal.chips;
    const dust=give(g,20*rate(g)+2*power(g)),next=goal.contract && goals[g.goal];
    s.note=next ? s.t("nextgoal",s.t("goal."+g.goal),Math.min(next.need,next.value(g)),next.need) :
      s.t("goalpaid",goal.chips,fmt(dust));
    accent(s,"G",now);
  } else if(!goal.contract) {
    const full=goal.how==="relic" && g.records[g.zone]===3;
    if(goal.tab!==undefined && !s.trial) s.tab=full ? 0 : goal.tab;
    s.note=s.t("how."+(full ? "relicfull" : goal.how));
    hold(s,now);
    return "menu";
  } else {
    if(now>=s.skipUntil) { s.skipUntil=now+skipMs; s.note=s.t("skipask",skipPrice); hold(s,now,skipMs); return "menu"; }
    if(now<s.skipUntil-skipMs+doubleTapMs) return "";
    if(g.chips<skipPrice) { s.note=s.t("needchips",skipPrice-g.chips); return "deny"; }
    g.chips-=skipPrice;
    s.note=s.t("skipped");
  }
  s.skipUntil=0;
  if(goal.contract) deal(g,(g.deal.k+1)%contracts.length);
  else if(++g.goal===contractsFrom) deal(g,0);
  if(!goal.contract && g.goal===goals.length) accent(s,"Y4",now,1500);
  return goal.done ? "surge" : "menu";
}
function overcharge(g,s,now) {
  if(bursting(s,now)) return "";
  if(s.trial) { s.note=s.t("finishtrial"); return "deny"; }
  if(g.charge<chargeFull) { s.note=s.t("charging",g.charge); return "deny"; }
  g.charge=0;
  g.bursts++;
  s.prism=null;
  s.burst=now+burstMs(g);
  s.note=s.t("overcharged",burstRate(g));
  accent(s,"B",now);
  return "travel";
}
const starMarks=[10,25,50,75],markEffects=[0,1,2,5];
function rebirth(g,s,now) {
  const {v,time,dust,levels,zone,...kept}=g,seals=earnedSeals(g),won=seals!==g.seals;
  Object.assign(g,fresh(now),kept,freshRoute(),{stars:nextStars(g,maxStars),seals,vow:s.pick,nature:nextNature(g,s.turn),chips:g.chips-turnPrice*s.turn});
  g.levels=[0,1,2].map(k=>k<2 && !vowed(g,k) ? headStart(g) : 0);
  const last=(won && finished(g)) || (g.stars===maxStars && kept.stars<maxStars);
  const mark=starMarks.findIndex(n=>kept.stars<n && n<=g.stars);
  Object.assign(s,start(g,s.t),{first:now,bulk:s.bulk,tab:learnable(g) ? 3 : 0,
    note:won ? s.t("vowwon",s.t(tools[kept.vow-1])) : last ? s.t("ending",maxStars) : s.t("reborn",s.t("nature."+g.nature),s.t("gift."+g.nature))});
  quiet(s,now);
  accent(s,last ? "W" : mark<0 ? "N" : "Y"+markEffects[mark],now,last ? 2600 : 1500);
  return "born";
}
// Turning past the last nature or past the available chips returns to the free one.
function turnNature(g,s) {
  const next=s.turn+1;
  if(!s.turn && g.chips<turnPrice) return "deny";
  s.turn=next<natures.length && g.chips>=turnPrice*next ? next : 0;
  return "menu";
}
// While two routes are offered, crystals 1 and 2 are the left and right card.
function chooseRoute(g,s,i,now) {
  if(now<s.quietUntil || (i!==1 && i!==2)) return "";
  g.site=g.offer[i-1];
  g.offer=null;
  s.burst=now+s.held;
  s.held=0;
  if(routed(g,"chips")) g.chips+=routeChips;
  s.note=s.t(routed(g,"chips") ? "landedchips" : "landed",s.t("route."+g.site),routeChips);
  accent(s,"B",now);
  hold(s,now);
  return "travel";
}
const tabKeys=[49,50,51,95],vowKeys=[114,125,126,127];
function learn(g,s,k,now) {
  if(g.talents[k]===talentMax) { s.note=s.t("max"); return "deny"; }
  const short=talentPrice(g.talents[k])-starPoints(g);
  if(short>0) { s.note=starPoints(g) ? s.t("needpoints",short) : s.t("needstars"); return "deny"; }
  g.talents[k]++;
  s.note=s.t("learned",s.t("talent."+k));
  accent(s,"L"+k,now);
  return "surge";
}
const lasting=new Set(["deny","surge","bank","travel","born"]);
export function act(g,s,i,now,rand=Math.random) {
  const result=press(g,s,i,now,rand);
  if(result==="deny") accent(s,"D",now);
  if(lasting.has(result) && !s.waiting) hold(s,now);
  return result;
}
function press(g,s,i,now,rand) {
  tick(g,now);
  settle(g,s,now);
  if(now<s.quietUntil && guarded(i)) return "";
  if (i===9) { clearEffects(s); s.menu=s.menu ? 0 : 1; return "menu"; }
  if (s.menu===1 && i===10) return "exit";
  if (s.menu===1 && i===14) return "options";
  if (s.menu===2 && (i===129 || vowKeys.includes(i)) && now<s.quietUntil+offerQuietMs-doubleTapMs) return "";
  if (s.menu===2 && vowKeys.includes(i)) {
    const pick=vowKeys.indexOf(i);
    if(!vowChoices(g,maxStars).includes(pick)) return "deny";
    s.pick=pick;
    return "menu";
  }
  if (s.menu===2 && i===129) return g.stars ? turnNature(g,s) : "deny";
  if (s.menu===2 && i===11 && g.zone===sectors.length-1 && g.dust>=price(g) && g.records[g.zone]>0 && !g.flight?.kind && !complete(g))
    return rebirth(g,s,now);
  if (s.menu) return "";
  if (!tabKeys.includes(i)) s.waiting=0;
  if (i===91) return claim(g,s,now);
  if (g.offer && i>=0 && i<5) return chooseRoute(g,s,i,now);
  if (g.offer && (i===52 || i===93)) { s.note=s.t("chooseroute"); return "deny"; }
  if (i===93) return overcharge(g,s,now);
  if (i===95) { s.tab=3; return "menu"; }
  if (i===96 && s.tab===0) { s.bulk=(s.bulk+1)%bulkModes.length; return "menu"; }
  if (i>=100 && i<100+talents.length && s.tab===3) return learn(g,s,i-100,now);
  if (i>=49) {
    if(i===52 && s.tab===1 && !s.trial) { s.burst=0; s.prism=null; s.cometEnd=0; }
    const z=g.flight?.zone,before=g.records[z];
    const result=explore(g,s,i,now,rate(g),rand);
    if(result==="surge") { quiet(s,now); reveal(g,s,z,before,"H",now); }
    if(result==="buy" && i>=120) accent(s,"K"+(i-120),now);
    if(result==="buy" && i>=56 && i<=58) accent(s,"M"+(i-56),now);
    return result;
  }
  if (i===42 || i===43) {
    if(now>=s.cometEnd || s.direction%2!==i-42) return "";
    s.cometEnd=0;
    accent(s,"C",now);
    g.comets++;
    addCharge(g,25);
    const n=give(g,cometSeconds(g)*(s.rare ? rareRate : 1)*rate(g));
    s.note=s.rare ? s.t("caughtrare",rareRate,fmt(n)) : s.t("caught",fmt(n));
    return s.rare ? "travel" : "surge";
  }
  if (i<0 || i>8) return "";
  if (i<5) {
    const boosted=!s.trial && bursting(s,now);
    const tint=crystal(s,i,now);
    if(tint==="prism") return cashIn(g,s,i,now);
    const hit=boosted || i===correct(g,s);
    s.combo=hit ? combo(s,now)+1 : 0;
    s.end=now+comboMs(g);
    if (hit && !s.trial) aim(s,i,now,rand);
    const surge=hit && s.combo%5===0;
    const n=give(g,power(g)*(hit ? surge ? surgeRate(g) : goldRate(g) : 1)*(boosted?burstRate(g):1));
    if(!boosted) addCharge(g,hit?5:1);
    if(s.combo===1) s.mark=g.best;
    const record=hit && !s.trial && s.mark>=prismStep && s.combo===s.mark+1;
    g.best=Math.max(g.best,s.combo);
    g.hits++;
    impact(s,i,tint,n,now);
    if((surge || record) && now>=s.accentUntil) accent(s,"F"+i,now);
    if(s.trial && hit) s.hold=0;
    if(now>=s.hold) s.note=!s.trial && !g.bursts && g.charge===chargeFull ? s.t("how.burst") : surge ? s.t("surge",fmt(n),surgeRate(g)) : hit ? s.t("precision",fmt(n),goldRate(g)) : s.t("mined",fmt(n));
    if(s.trial) {
      const before=g.records[g.zone],result=hitTrial(g,s,hit,i,rand);
      if(result==="travel") reveal(g,s,g.zone,before,"T",now);
      return result;
    }
    if(record) { s.note=s.t("record",s.combo); return "surge"; }
    return surge ? "chain" : hit ? "perfect" : "mine";
  }
  if(s.tab!==0) return "";
  const k=i-5;
  if (i<8 && vowed(g,k)) { s.note=s.t("vowlocked"); return "deny"; }
  if (i<8 && g.levels[k]>=maxLevel) { s.note=s.t("max"); return "deny"; }
  if(i===8 && !g.records[g.zone]) {
    s.tab=1;
    s.note=s.t("earn");
    quiet(s,now);
    return "menu";
  }
  if(i===8 && s.trial) { s.tab=1; quiet(s,now); s.note=s.t("finishtrial"); return "deny"; }
  if(i===8 && g.zone===3 && g.flight?.kind) { s.tab=1; s.note=s.t("claimfirst"); return "deny"; }
  if(i===8 && g.zone===sectors.length-1 && complete(g)) { s.note=s.t("complete"); return "deny"; }
  const batch=i<8 ? order(g,k,bulkModes[s.bulk]) : null;
  const needed=batch ? batch.total : price(g);
  if (g.dust<needed) {
    s.waiting=()=>batch ? order(g,k,bulkModes[s.bulk]).total : price(g);
    return "deny";
  }
  if (batch) {
    g.dust-=needed;
    const passed=k<2 ? milestones(g.levels[k]+batch.count)-milestones(g.levels[k]) : 0;
    g.levels[k]+=batch.count;
    accent(s,(passed ? "X" : "U")+k,now);
    s.note=passed ? s.t("milestone",s.t(tools[k]),levelText(g,k),Math.round(milestoneRate**passed*100)/100) :
      s.t("upgrade",s.t(tools[k]),levelText(g,k));
    return passed ? "surge" : "buy";
  }
  if (g.zone===sectors.length-1) {
    clearEffects(s);
    s.pick=vowChoices(g,maxStars)[0];
    s.turn=0;
    s.menu=2;
    quiet(s,now);
    return "menu";
  }
  g.dust-=needed;
  g.zone++;
  accent(s,"Z"+g.zone,now,1500);
  s.combo=0;
  s.note=s.t("arrive",s.t(sectors[g.zone].name));
  survey(g,rand,g.modules.every(n=>n>=fossilUntil));
  if(g.offer) {
    s.cometEnd=0;
    s.held=Math.max(s.held,s.burst-now);
    s.burst=0;
    quiet(s,now,offerQuietMs);
  }
  return "travel";
}
export function fmt(n) {
  let u=0;
  while (n>=1000 && u<6) { n/=1000; u++; }
  return (u ? Math.floor(n*10)/10 : Math.floor(n))+["","K","M","B","T","P","E"][u];
}
