// Goals, contracts, star talents, relic resonance, vows and the overcharge.
// Counters live in the save, timers in the session.
const sum=a=>a.reduce((x,y)=>x+y,0);
const reached=g=>g.stars ? 3 : g.zone;
export const goals=[
  {need:5,chips:1,value:g=>g.hits},
  {need:1,chips:1,value:g=>Math.max(g.levels[0],reached(g))},
  {need:5,chips:1,value:g=>g.best},
  {need:1,chips:1,value:g=>g.bursts},
  {need:1,chips:2,value:g=>sum(g.records)},
  {need:1,chips:2,value:g=>sum(g.modules)},
  {need:1,chips:2,value:g=>g.comets},
  {need:1,chips:2,value:reached},
  {need:10,chips:3,value:g=>g.best},
  {need:3,chips:3,value:g=>g.missions},
  {need:5,chips:3,value:g=>g.comets},
  {need:2,chips:4,value:reached},
  {need:5,chips:4,value:g=>sum(g.records)},
  {need:20,chips:4,value:g=>g.best},
  {need:3,chips:5,value:reached},
  {need:10,chips:5,value:g=>g.bursts},
  {need:1,chips:8,value:g=>g.stars},
  {need:1,chips:6,value:g=>sum(g.talents)},
  {need:12,chips:10,value:g=>sum(g.records)},
  {need:12,chips:10,value:g=>sum(g.modules)},
  {need:30,chips:12,value:g=>g.best},
  {need:5,chips:12,value:g=>g.stars},
  {need:50,chips:15,value:g=>g.comets},
  {need:10,chips:20,value:g=>g.stars},
  {need:15,chips:25,value:g=>g.stars},
  {need:20,chips:30,value:g=>g.stars}
];
// Dealt in this order after the last goal, each counted from the moment it is dealt.
export const contracts=[
  {need:150,chips:6,count:"hits"},
  {need:5,chips:8,count:"comets"},
  {need:4,chips:6,count:"bursts"},
  {need:6,chips:8,count:"missions"}
];
export const skipPrice=5;
export const talents=["linger","golden","comets","longburst","headstart","voyage"];
export const talentMax=3;
export const chargeFull=100;
export const swapPrice=10;
export const depthMax=15;
export const allSeals=7;
const inRange=(n,limit)=>Number.isSafeInteger(n) && n>=0 && n<=limit;
export const freshProgress=()=>({goal:0,talents:talents.map(()=>0),comets:0,bursts:0,charge:0});
export const freshDepth=()=>({worn:-1,depth:[0,0,0,0],vow:0,seals:0,deal:null});
export function checkProgress(g) {
  return inRange(g.goal,goals.length) && inRange(g.comets,1e10) && inRange(g.bursts,1e10) && inRange(g.charge,chargeFull) &&
    Array.isArray(g.talents) && g.talents.length===talents.length && g.talents.every(n=>inRange(n,talentMax)) && starPoints(g)>=0 &&
    (g.worn===-1 || (inRange(g.worn,3) && g.records[g.worn]===3)) && inRange(g.vow,3) && inRange(g.seals,allSeals) &&
    Array.isArray(g.depth) && g.depth.length===4 && g.depth.every(n=>inRange(n,depthMax)) &&
    (g.deal===null)===(g.goal<goals.length) && (g.deal===null || (inRange(g.deal?.k,contracts.length-1) && inRange(g.deal.from,Number.MAX_SAFE_INTEGER)));
}
export const starPoints=g=>g.stars-sum(g.talents);
export const comboMs=g=>4000+1000*g.talents[0];
export const surgeRate=g=>10+4*g.talents[0]+(g.worn===3 ? 5 : 0);
export const goldRate=g=>2+g.talents[1];
export const cometMs=g=>24000-4000*g.talents[2];
export const cometSeconds=g=>g.worn===2 ? 90 : 30;
export const burstMs=g=>8000+2000*g.talents[3];
export const headStart=g=>3*g.talents[4];
export const awayHours=g=>8+4*g.talents[5];
export const burstRate=3;
export const bursting=(u,now)=>now<u.burst;
export function addCharge(g,n) { g.charge=Math.min(chargeFull,g.charge+n*(g.worn===1 ? 2 : 1)); }
export function deal(g,k) { g.deal={k,from:g[contracts[k].count]}; }
export function goalState(g) {
  const goal=goals[g.goal];
  if(goal) return measure(goal,goal.value(g),"goal."+g.goal);
  const contract=contracts[g.deal.k];
  return measure(contract,g[contract.count]-g.deal.from,"contract."+g.deal.k);
}
function measure(goal,reach,key) {
  const value=Math.max(0,Math.min(goal.need,reach));
  return {...goal,key,value,done:value>=goal.need};
}
// A vow locks one tool for a whole star. Finishing that star seals it for automatic buying.
export const vowed=(g,k)=>g.vow===k+1;
export const sealed=(g,k)=>(g.seals>>k&1)===1;
export const earnedSeals=g=>g.vow ? g.seals|1<<(g.vow-1) : g.seals;
export function vowChoices(g,maxStars) {
  if(g.stars<maxStars) return [0,1,2,3];
  const open=[1,2,3].filter(k=>!(earnedSeals(g)>>(k-1)&1));
  return open.length ? open : [0];
}
