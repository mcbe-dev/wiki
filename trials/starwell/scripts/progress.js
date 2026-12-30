// Goals, contracts, star talents, worn relics, vows and the overcharge.
// Counters live in the save, timers in the session.
const sum=a=>a.reduce((x,y)=>x+y,0);
const reached=g=>g.stars ? 3 : g.zone;
export function totalDepth(g) { return sum(g.depth); }
// Pressing an unfinished goal shows the hint "how" and opens the panel "tab".
const kinds={
  mine:{how:"mine",value:g=>g.hits},
  streak:{how:"streak",value:g=>g.best},
  drone:{how:"drone",tab:0,value:g=>Math.max(g.levels[0],reached(g))},
  burst:{how:"burst",value:g=>g.bursts},
  comet:{how:"comet",value:g=>g.comets},
  relic:{how:"relic",tab:1,value:g=>sum(g.records)},
  depth:{how:"depth",tab:1,value:totalDepth},
  mission:{how:"mission",tab:1,value:g=>g.missions},
  research:{how:"research",tab:2,value:g=>sum(g.modules)},
  planet:{how:"planet",tab:0,value:reached},
  star:{how:"star",tab:0,value:g=>g.stars},
  talent:{how:"talent",tab:3,value:g=>sum(g.talents)}
};
// A save stores the index of its current goal, so new goals go to the end.
export const goals=[
  ["mine",5,1],["drone",1,1],["streak",5,1],["relic",1,2],["planet",1,2],["burst",1,1],["research",1,2],["comet",1,2],
  ["planet",2,4],["streak",10,3],["mission",1,3],["planet",3,5],["comet",5,3],["relic",4,4],
  ["star",1,8],["talent",1,6],["streak",20,4],["burst",10,5],["relic",12,10],["research",12,10],["streak",30,12],
  ["star",5,12],["comet",50,15],["star",10,20],["star",15,25],["star",20,30],
  ["star",30,30],["star",40,35],["star",50,35],["star",60,40],["star",70,40],["star",80,45],["star",90,45],["star",99,60],
  ["streak",40,25],["depth",10,20],["depth",40,60]
].map(([kind,need,chips])=>({...kinds[kind],need,chips}));
// Contracts fill the card between the long goals from this index on, each counted from the moment it is dealt.
export const contractsFrom=21;
export const contracts=[
  {need:150,chips:6,count:"hits"},
  {need:5,chips:8,count:"comets"},
  {need:4,chips:6,count:"bursts"},
  {need:6,chips:8,count:"missions"},
  {need:40,chips:12,count:"struck"}
];
export const skipPrice=5;
export const talents=["linger","golden","comets","longburst","headstart","voyage"];
export const talentMax=7;
export const talentPrice=n=>n<3 ? 1 : 3;
const spent=n=>n<=3 ? n : 3+3*(n-3);
// Each star has a nature that favours one source of dust. The next nature is chosen with the next star.
export const natures=["calm","storm","comet","streak"];
export const turnPrice=20;
const natured=(g,name)=>g.stars>0 && natures[g.nature]===name;
export const nextNature=(g,turn)=>(g.nature+1+turn)%natures.length;
// Reaching the third planet offers two routes. The chosen one lasts until the next star.
export const routes=["auto","bolt","comet","violet","fare","chips"];
export const routeStars=3, routeZone=2, routeChips=40, fossilUntil=30;
export const routed=(g,name)=>routes[g.site]===name;
export function survey(g,rand,researched) {
  if(g.stars<routeStars || g.zone!==routeZone) return;
  const n=routes.length-(researched ? 1 : 0),a=Math.floor(rand()*n);
  g.offer=[a,(a+1+Math.floor(rand()*(n-1)))%n];
}
export const chargeFull=100;
export const swapPrice=10;
export const depthMax=15;
export const allSeals=7;
const inRange=(n,limit)=>Number.isSafeInteger(n) && n>=0 && n<=limit;
export const freshProgress=()=>({goal:0,order:2,talents:talents.map(()=>0),comets:0,bursts:0,struck:0,charge:0});
export const freshRoute=()=>({site:-1,offer:null});
export const freshDepth=()=>({worn:-1,depth:[0,0,0,0],vow:0,seals:0,deal:null,nature:0,...freshRoute()});
const checkRoute=g=>Number.isSafeInteger(g.site) && g.site>=-1 && g.site<routes.length &&
  (g.offer===null || (g.site===-1 && g.stars>=routeStars && g.zone>=routeZone && Array.isArray(g.offer) && g.offer.length===2 &&
    g.offer.every(n=>inRange(n,routes.length-1)) && g.offer[0]!==g.offer[1]));
export function checkProgress(g) {
  return checkRoute(g) && inRange(g.goal,goals.length) && inRange(g.comets,1e10) && inRange(g.bursts,1e10) && inRange(g.struck,1e10) && inRange(g.charge,chargeFull) &&
    Array.isArray(g.talents) && g.talents.length===talents.length && g.talents.every(n=>inRange(n,talentMax)) && starPoints(g)>=0 &&
    (g.worn===-1 || (inRange(g.worn,3) && g.records[g.worn]===3)) && inRange(g.vow,3) && inRange(g.seals,allSeals) && inRange(g.nature,natures.length-1) &&
    Array.isArray(g.depth) && g.depth.length===4 && g.depth.every(n=>inRange(n,depthMax)) &&
    (g.deal===null)===(g.goal<contractsFrom) && (g.deal===null || (inRange(g.deal?.k,contracts.length-1) && inRange(g.deal.from,Number.MAX_SAFE_INTEGER)));
}
export const starPoints=g=>g.stars-sum(g.talents.map(spent));
export const mastered=g=>g.talents.every(n=>n===talentMax);
export const learnable=g=>g.talents.some(n=>n<talentMax && talentPrice(n)<=starPoints(g));
export const comboMs=g=>4000+1000*g.talents[0];
export const surgeRate=g=>(10+4*g.talents[0]+(g.worn===3 ? 25 : 0))*(natured(g,"streak") ? 2.5 : 1);
export const goldRate=g=>2+g.talents[1];
export const cometMs=g=>24000-4000*Math.min(3,g.talents[2])-2000*Math.max(0,g.talents[2]-3)+1000*Math.max(0,g.talents[2]-5);
export const cometSeconds=g=>(g.worn===2 ? 120 : 30)*(natured(g,"comet") ? 2 : 1);
export const autoRate=g=>(g.worn===0 ? 2 : 1)*(natured(g,"calm") ? 1.5 : 1)*(routed(g,"auto") ? 1.5 : 1);
export const burstMs=g=>8000+2000*g.talents[3];
export const headStart=g=>3*g.talents[4];
export const voyageRate=g=>(1-.05*g.talents[4])*(routed(g,"fare") ? .75 : 1);
export const awayHours=g=>8+4*g.talents[5];
export const cargoSeconds=g=>45+30*g.talents[5];
export const burstRate=g=>((g.worn===1 ? 4 : 3)+(routed(g,"bolt") ? 1 : 0))*(natured(g,"storm") ? 2 : 1);
export const bursting=(u,now)=>now<u.burst;
export function addCharge(g,n) { g.charge=Math.min(chargeFull,g.charge+n*(g.worn===1 ? 2 : 1)*(routed(g,"bolt") ? 2 : 1)); }
export function deal(g,k) { g.deal={k,from:g[contracts[k].count]}; }
// A finished long goal is shown first, otherwise the contract in progress.
export function goalState(g) {
  const goal=goals[g.goal],long=goal && measure(goal,goal.value(g),"goal."+g.goal);
  if(long && (long.done || !g.deal)) return long;
  const contract=contracts[g.deal.k];
  return {...measure(contract,g[contract.count]-g.deal.from,"contract."+g.deal.k),contract:true};
}
function measure(goal,reach,key) {
  const value=Math.max(0,Math.min(goal.need,reach));
  return {...goal,key,value,done:value>=goal.need};
}
// A vow locks one tool for a whole star. Finishing that star seals it for automatic buying.
export const vowed=(g,k)=>g.vow===k+1;
export const sealed=(g,k)=>(g.seals>>k&1)===1;
export const earnedSeals=g=>g.vow ? g.seals|1<<(g.vow-1) : g.seals;
// Once the core is sealed, a star finished without it counts twice.
export const doubleStar=(seals,vow)=>vow===3 && (seals>>2&1)===1;
export const nextStars=(g,maxStars)=>Math.min(maxStars,g.stars+(doubleStar(g.seals,g.vow) ? 2 : 1));
export function vowChoices(g,maxStars) {
  if(!g.stars || (nextStars(g,maxStars)===maxStars && earnedSeals(g)===allSeals)) return [0];
  if(g.stars<maxStars) return [0,1,2,3];
  const open=[1,2,3].filter(k=>!(earnedSeals(g)>>(k-1)&1));
  return open.length ? open : [0];
}
