// Goals, star talents and the overcharge. Counters live in the save, timers in the session.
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
  {need:50,chips:12,value:g=>g.best},
  {need:5,chips:12,value:g=>g.stars},
  {need:50,chips:15,value:g=>g.comets},
  {need:10,chips:20,value:g=>g.stars}
];
export const talents=["linger","golden","comets","longburst","headstart","voyage"];
export const talentMax=3;
export const chargeFull=100;
const inRange=(n,limit)=>Number.isSafeInteger(n) && n>=0 && n<=limit;
export const freshProgress=()=>({goal:0,talents:talents.map(()=>0),comets:0,bursts:0,charge:0});
export function checkProgress(g) {
  return inRange(g.goal,goals.length) && inRange(g.comets,1e10) && inRange(g.bursts,1e10) && inRange(g.charge,chargeFull) &&
    Array.isArray(g.talents) && g.talents.length===talents.length && g.talents.every(n=>inRange(n,talentMax)) && starPoints(g)>=0;
}
export const starPoints=g=>g.stars-sum(g.talents);
export const comboMs=g=>4000+1000*g.talents[0];
export const goldRate=g=>2+g.talents[1];
export const cometMs=g=>24000-4000*g.talents[2];
export const burstMs=g=>8000+2000*g.talents[3];
export const headStart=g=>3*g.talents[4];
export const awayHours=g=>8+4*g.talents[5];
export const burstRate=3;
export const bursting=(u,now)=>now<u.burst;
export function addCharge(g,n) { g.charge=Math.min(chargeFull,g.charge+n); }
export function goalState(g) {
  const goal=goals[g.goal];
  if(!goal) return null;
  const value=Math.min(goal.need,goal.value(g));
  return {...goal,value,done:value>=goal.need};
}
