// Archive and field trials. Time arguments are milliseconds in the same clock as the save.
import {cargoSeconds,depthMax,swapPrice,totalDepth} from "./progress.js";
export const relics=["relic.0","relic.1","relic.2","relic.3"];
export const challenges=["challenge.0","challenge.1","challenge.2","challenge.3"];
export const tips=["hint.0","hint.1","hint.2","hint.3"];
export const implants=["auto","manual","speed"];
export const moduleMax=60;
export const doubleTapMs=600, askMs=3000;
const inRange=(n,limit)=>Number.isSafeInteger(n) && n>=0 && n<=limit;
export function archive() {
  return {records:[0,0,0,0],chips:0,modules:[0,0,0],flight:null,missions:0};
}
export function checkArchive(g) {
  const f=g.flight;
  return Array.isArray(g.records) && g.records.length===4 && g.records.every(i=>inRange(i,3)) &&
    Array.isArray(g.modules) && g.modules.length===3 && g.modules.every(i=>inRange(i,moduleMax)) &&
    inRange(g.chips,1e10) && inRange(g.missions,1e10) &&
    (f===null || (f && inRange(f.kind,1) && inRange(f.zone,3) && inRange(f.end,Number.MAX_SAFE_INTEGER) &&
      Number.isFinite(f.reward) && f.reward>=0 && f.reward<=Number.MAX_SAFE_INTEGER &&
      inRange(f.duration,1000000) && f.duration>0));
}
export function modulePrice(g,k) { return Math.min(98,2+g.modules[k]*2); }
// The first relic of a planet takes half the time.
export function duration(g,kind) {
  return kind ? 30 : Math.ceil([55,80,115,150][g.zone]*(g.records[g.zone] ? 1 : .5)/(1+.25*g.modules[2]));
}
export function trialGoal(g) { return [5,6,6,8][g.zone]+Math.min(2,g.records[g.zone])*2+g.depth[g.zone]; }
export const trialChips=g=>3+Math.floor(g.depth[g.zone]/3);
export const digChips=(g,z)=>g.records[z]===3 ? [4,6,8,12][z] : 1;
export function budget(g) { return [16,16,21,25][g.zone]+(g.zone<2 ? Math.floor(g.depth[g.zone]/3) : 0); }
export function mirror(g,u) {
  return !!u.trial && (g.zone===2 || (g.zone===3 && u.trial.count%2===1));
}
export const correct=(g,u)=>mirror(g,u) ? 5-u.target : u.target;
export function expire(g,u,now) {
  if(!u.trial || now<u.trial.end) return false;
  u.note=u.t("timeout",u.trial.count,u.trial.goal);
  u.trial=null;
  u.waiting=0;
  u.combo=0;
  return true;
}
function relocate(g,u,rand) {
  const choices=(g.zone>=2?[1,2,3,4]:[0,1,2,3,4]).filter(i=>i!==u.target);
  u.target=choices[Math.floor(rand()*choices.length)];
  if(g.zone===1) u.trial.danger=(u.target+1+Math.floor(rand()*4))%5;
}
export function award(g,u,z,chips) {
  const newPiece=g.records[z]<3;
  if(newPiece) g.records[z]++;
  g.chips+=chips;
  u.note=!newPiece ? u.t("analyzed",chips) :
    g.records[z]===3 && g.worn<0 ? u.t("foundset") : u.t("found",u.t(relics[z]),g.records[z],chips);
}
export function hitTrial(g,u,hit,i,rand) {
  const t=u.trial;
  if(!hit) {
    if(t.danger===i) { u.trial=null; u.note=u.t("lava",t.count,t.goal); }
    else { t.end-=2000; u.note=u.t(mirror(g,u) ? "wrongmirror" : "wrong"); }
    return "deny";
  }
  t.count++;
  g.struck++;
  if(t.count>=t.goal) {
    u.trial=null;
    const chips=trialChips(g);
    award(g,u,g.zone,chips);
    if(t.deep && g.depth[g.zone]<depthMax) {
      g.depth[g.zone]++;
      u.note=u.t("deeper",g.depth[g.zone],chips,totalDepth(g));
    }
    u.target=(i+1+Math.floor(rand()*4))%5;
    return "travel";
  }
  relocate(g,u,rand);
  return "perfect";
}
function wear(g,u,z,now) {
  const effect=u.t("wear."+z);
  if(g.records[z]<3) { u.note=u.t("needset",effect); return "deny"; }
  if(g.worn===z) { u.note=u.t("worn",effect); return "menu"; }
  if(u.trial) { u.note=u.t("finishtrial"); return "deny"; }
  const cost=g.worn<0 ? 0 : swapPrice;
  if(cost && (u.askWear!==z || now>=u.askUntil)) {
    u.askWear=z;
    u.askUntil=now+askMs;
    if(g.chips>=cost) {
      u.hold=u.askUntil;
      u.note=u.t("wearask",cost);
      return "menu";
    }
  } else if(cost && now<u.askUntil-askMs+doubleTapMs) return "";
  if(g.chips<cost) { u.note=u.t("needchips",cost-g.chips); return "deny"; }
  g.chips-=cost;
  g.worn=z;
  u.askUntil=0;
  u.note=u.t("worn",effect);
  return "buy";
}
export function explore(g,u,i,now,rate,rand) {
  if(i>=49 && i<=51) { u.tab=i-49; return "menu"; }
  if(u.tab===1) {
    if(i===52) {
      if(u.trial) {
        if(now-u.trial.began<doubleTapMs) return "";
        u.trial=null; u.note=u.t("abort"); return "menu";
      }
      u.combo=0;
      u.trial={count:0,goal:trialGoal(g),danger:-1,began:now,end:now+budget(g)*1000,deep:g.records[g.zone]===3};
      relocate(g,u,rand);
      u.note=u.t(tips[g.zone]);
      return "menu";
    }
    if((i===53 || i===54) && !g.flight) {
      const kind=i-53,ms=duration(g,kind)*1000;
      g.flight={kind,zone:g.zone,duration:ms,end:now+ms,reward:kind ? rate*cargoSeconds(g) : 0};
      u.note=u.t(kind?"cargostart":"digstart");
      return "buy";
    }
    if(i===55 && g.flight && g.flight.end<=now) {
      const {zone,kind,reward}=g.flight;
      g.flight=null;
      g.missions++;
      if(kind) {
        g.dust+=reward;g.total+=reward;g.chips+=2;
        u.note=u.t("delivered");
      } else award(g,u,zone,digChips(g,zone));
      return "surge";
    }
  }
  if(u.tab===2 && i>=120 && i<=123) return wear(g,u,i-120,now);
  if(u.tab===2 && i>=56 && i<=58) {
    const k=i-56,cost=modulePrice(g,k);
    if(g.modules[k]===moduleMax) { u.note=u.t("maxresearch"); return "deny"; }
    if(g.chips<cost) { u.note=u.t("needchips",cost-g.chips); return "deny"; }
    g.chips-=cost;
    g.modules[k]++;
    u.note=u.t("research",u.t(implants[k]),g.modules[k]*25);
    return "buy";
  }
  return "";
}
