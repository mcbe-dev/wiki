import {archive,checkArchive,correct,expire,explore,hitTrial} from "./exploration.js";
import {addCharge,awayHours,burstMs,burstRate,bursting,chargeFull,checkProgress,comboMs,freshProgress,goalState,goldRate,headStart,starPoints,talentMax,talents} from "./progress.js";
// Rates are per real second. Keep fractional production across saves.
export const sectors = [
  {name:"zone.0", goal:2000, factor:1},
  {name:"zone.1", goal:150000, factor:4},
  {name:"zone.2", goal:8000000, factor:16},
  {name:"zone.3", goal:400000000, factor:64}
];
export const tools = ["tool.0", "tool.1", "tool.2"];
// Save zero-based purchase counts. The base ability is already active at Lv. 1.
export const maxLevel = 36;
export const levelText = (g,i) => "Lv. "+(1+g.levels[i]);
export const maxStars = 20;
export const bulkModes = [1,10,maxLevel];
const valid = (v,max) => Number.isSafeInteger(v) && v >= 0 && v <= max;
export function fresh(now) {
  return {v:3,...archive(),...freshProgress(), time:now, dust:0, levels:[0,0,0], zone:0, stars:0, hits:0, best:0, total:0};
}
export function read(data,now) {
  if (!data) return fresh(now);
  const g=JSON.parse(data);
  if (g.v===1 && valid(g.zone,3)) {
    Object.assign(g,archive(),{v:2});
    for(let i=0;i<g.zone;i++) g.records[i]=1;
  }
  if (g.v===2) Object.assign(g,freshProgress(),{v:3});
  if (g.v!==3 || !checkArchive(g) || !Array.isArray(g.levels) || g.levels.length!==3 ||
      !g.levels.every(n=>valid(n,maxLevel)) || !valid(g.zone,sectors.length-1) ||
      !valid(g.stars,maxStars) || !checkProgress(g) || !valid(g.time,Number.MAX_SAFE_INTEGER) ||
      ![g.dust,g.total,g.best,g.hits].every(v=>Number.isFinite(v) && v>=0)) throw Error("Unknown save");
  return g;
}
function mult(g) { return sectors[g.zone].factor * (1+g.stars) * (1+g.levels[2]*.5); }
export function rate(g) { const d=g.levels[0]; return (1+d*(d+2))*mult(g)*(1+.25*g.modules[0]); }
export function rateText(g) {
  const r=rate(g);
  return r<100 ? String(r) : fmt(r);
}
export function power(g) { const l=g.levels[1]; return Math.round((3+l*(l+3))*mult(g)*(1+.25*g.modules[1])); }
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
export function price(g) { return sectors[g.zone].goal*(1+g.stars)**2; }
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
  impacts:[], cursor:0, first:0, waiting:0, note:t("welcome"), bulk:0, burst:0,
  accent:"idle", accentUntil:0, nextComet:0, cometEnd:0, direction:-1, flightHeight:16}; }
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
export function message(g,s) {
  if(!s.waiting) return s.note;
  const left=Math.ceil(s.waiting-g.dust);
  return left>0 ? s.t("need",fmt(left)) : s.t("ready");
}
export function crystal(s,i,now) {
  return s.trial?.danger===i ? "lava" : s.target===i || (!s.trial && bursting(s,now)) ? "gold" : "blue";
}
// Start the clock when the play view can actually create the moving button.
export const crossingMs=3600, flightRange=16;
export function comet(s,now,rand=Math.random,every=24000) {
  if(!s.first || s.menu) return -1;
  if(now>=(s.nextComet || s.first+8000)) {
    // Pick uniformly among the other headings and draw a fresh vertical offset.
    s.direction=s.direction<0 ? Math.floor(rand()*4) : (s.direction+1+Math.floor(rand()*3))%4;
    s.flightHeight=Math.floor(rand()*(2*flightRange+1));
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
function accent(s,name,now) {
  s.accent=name+(s.accent===name+"0"?"1":"0");
  s.accentUntil=now+520;
}
function claim(g,s) {
  const goal=goalState(g);
  if(!goal?.done) { s.note=s.t(goal?"goalpending":"goalsdone"); return "menu"; }
  g.goal++;
  g.chips+=goal.chips;
  s.note=s.t("goalpaid",goal.chips,fmt(give(g,20*rate(g)+2*power(g))));
  return "surge";
}
function overcharge(g,s,now) {
  if(bursting(s,now)) return "";
  if(s.trial) { s.note=s.t("finishtrial"); return "deny"; }
  if(g.charge<chargeFull) { s.note=s.t("charging",g.charge); return "deny"; }
  g.charge=0;
  g.bursts++;
  s.burst=now+burstMs(g);
  s.note=s.t("overcharged",burstRate);
  accent(s,"B",now);
  return "travel";
}
function learn(g,s,k) {
  if(g.talents[k]===talentMax) { s.note=s.t("maxresearch"); return "deny"; }
  if(starPoints(g)<1) { s.note=s.t("needstars"); return "deny"; }
  g.talents[k]++;
  s.note=s.t("learned",s.t("talent."+k));
  return "buy";
}
export function act(g,s,i,now,rand=Math.random) {
  tick(g,now);
  expire(g,s,now);
  if (i===9) { clearEffects(s); s.menu=s.menu ? 0 : 1; return "menu"; }
  if (s.menu===1 && i===10) return "exit";
  if (s.menu===1 && i===14) return "options";
  if (s.menu===2 && i===11 && g.zone===sectors.length-1 && g.dust>=price(g) && g.records[g.zone]>0 && !g.flight && g.stars<maxStars) {
    const {stars,hits,total,best,records,chips,modules,missions,goal,talents,comets,bursts,charge}=g;
    const lead=headStart(g);
    Object.assign(g,fresh(now),{stars:stars+1,hits,total,best,records,chips,modules,missions,goal,talents,comets,bursts,charge,levels:[lead,lead,0]});
    Object.assign(s,start(g,s.t),{first:now,bulk:s.bulk,tab:3,note:s.t("reborn",g.stars+1)});
    return "travel";
  }
  if (s.menu) return "";
  if (i===91) return claim(g,s);
  if (i===93) return overcharge(g,s,now);
  if (i===95) { s.tab=3; return "menu"; }
  if (i===96 && s.tab===0) { s.bulk=(s.bulk+1)%bulkModes.length; return "menu"; }
  if (i>=100 && i<100+talents.length && s.tab===3) return learn(g,s,i-100);
  if (i>=49) {
    if(i===52 && !s.trial) s.burst=0;
    return explore(g,s,i,now,rate(g),rand);
  }
  if (i===42 || i===43) {
    if(now>=s.cometEnd || s.direction%2!==i-42) return "";
    s.waiting=0;
    s.cometEnd=0;
    accent(s,"C",now);
    g.comets++;
    addCharge(g,25);
    s.note=s.t("caught",fmt(give(g,12*rate(g))));
    return "surge";
  }
  if (i<0 || i>8) return "";
  s.waiting=0;
  if (i<5) {
    const boosted=!s.trial && bursting(s,now);
    const tint=crystal(s,i,now);
    const hit=boosted || i===correct(g,s);
    s.combo=hit ? combo(s,now)+1 : 0;
    s.end=now+comboMs(g);
    if (hit && !s.trial) s.target=(i+1+Math.floor(rand()*4))%5;
    const surge=hit && s.combo%5===0;
    const n=give(g,power(g)*(hit ? surge ? 10 : goldRate(g) : 1)*(boosted?burstRate:1));
    if(!boosted) addCharge(g,hit?5:1);
    g.best=Math.max(g.best,s.combo);
    g.hits++;
    const j=s.cursor, pulse=s.impacts[j]?.pulse===1 ? 0 : 1;
    s.impacts[j]={key:"P"+i+tint+pulse,amount:"+"+fmt(n),pulse,until:now+580};
    s.cursor=(j+1)%lanes.length;
    s.note=surge ? s.t("surge",fmt(n)) : hit ? s.t("precision",fmt(n),goldRate(g)) : s.t("mined",fmt(n));
    if(s.trial) return hitTrial(g,s,hit,i,rand);
    return surge ? "surge" : hit ? "perfect" : "mine";
  }
  if(s.tab!==0) return "";
  const k=i-5;
  if (i<8 && g.levels[k]>=maxLevel) { s.note=s.t("max"); return "deny"; }
  if(i===8 && !g.records[g.zone]) {
    s.tab=1;
    s.note=s.t("earn");
    return "menu";
  }
  if(i===8 && s.trial) { s.tab=1; s.note=s.t("finishtrial"); return "deny"; }
  if(i===8 && g.zone===3 && g.flight) { s.tab=1; s.note=s.t("claimfirst"); return "deny"; }
  const batch=i<8 ? order(g,k,bulkModes[s.bulk]) : null;
  const needed=batch ? batch.total : price(g);
  if (g.dust<needed) { s.waiting=needed; return "deny"; }
  if (batch) {
    g.dust-=needed;
    g.levels[k]+=batch.count;
    accent(s,"U"+k,now);
    s.note=s.t("upgrade",s.t(tools[k]),levelText(g,k));
    return "buy";
  }
  if (g.zone===sectors.length-1) {
    if (g.stars===maxStars) { s.note=s.t("complete"); return "deny"; }
    clearEffects(s);
    s.menu=2;
    return "menu";
  }
  g.dust-=needed;
  g.zone++;
  s.combo=0;
  s.note=s.t("arrive",s.t(sectors[g.zone].name));
  return "travel";
}
export function fmt(n) {
  let u=0;
  while (n>=1000 && u<6) { n/=1000; u++; }
  return (u ? Math.floor(n*10)/10 : Math.floor(n))+["","K","M","B","T","P","E"][u];
}
