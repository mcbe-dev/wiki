// Flight and economy. No Minecraft API here, so the same numbers run in the tests.
export const laneLimit=12,ticks=20;
export const upgrades={
  power:{max:12,cost:20,growth:1.55},
  spin:{max:12,cost:30,growth:1.6},
  polish:{max:10,cost:25,growth:1.6},
  magnet:{max:8,cost:40,growth:1.7},
  fortune:{max:10,cost:35,growth:1.65}
};
export const skins=[
  {id:"pebble",need:0},
  {id:"golf",need:300},
  {id:"boss",need:1000}
];
export const costOf=(id,level)=>level>=upgrades[id].max ? null : Math.round(upgrades[id].cost*upgrades[id].growth**level/5)*5;

export const fresh=()=>({coins:0,best:0,throws:0,total:0,skin:"pebble",levels:Object.fromEntries(Object.keys(upgrades).map(id=>[id,0]))});
const whole=(value,max=1e9)=>Number.isFinite(value) ? Math.min(max,Math.max(0,Math.floor(value))) : 0;
export function read(text) {
  const save=fresh();
  let data;
  try { data=JSON.parse(text); } catch { return save; }
  if(!data || typeof data!=="object") return save;
  for(const key of ["coins","best","throws","total"]) save[key]=whole(data[key]);
  for(const [id,{max}] of Object.entries(upgrades)) save.levels[id]=whole(data.levels?.[id],max);
  if(skins.some(({id,need})=>id===data.skin && save.best>=need)) save.skin=data.skin;
  return save;
}
export function buy(save,id) {
  const cost=costOf(id,save.levels[id]);
  if(cost===null || save.coins<cost) return false;
  save.coins-=cost;
  save.levels[id]++;
  return true;
}

// Both needles are read by the server on the tick of the press, so what is drawn is what counts.
export const aimAt=tick=>Math.sin(tick/ticks*Math.PI*2/2.6);
export const powerAt=tick=>{
  const phase=(tick/ticks/1.5)%2;
  return phase<1 ? phase**1.35 : (2-phase)**1.35;
};
export const powerGrade=power=>power>=.9 ? "perfect" : power>=.7 ? "great" : power>=.4 ? "good" : "weak";
export const laneGrade=miss=>miss<1.3 ? "perfect" : miss<3.2 ? "great" : "off";

const gravity=.05,stall=.3;
export function launch(levels,aim,power,lane=0) {
  const grade=powerGrade(power);
  const speed=(1.2+.17*levels.power)*(.45+.55*power)*(grade==="perfect" ? 1.12 : 1);
  const path={x:aim*laneLimit,miss:Math.abs(aim*laneLimit-lane)};
  return {z:0,y:3,x:0,speed,rise:.22,lane:path.x,grade,laneGrade:laneGrade(path.miss),
    skips:0,combo:0,bestCombo:0,rings:0,coins:0,tick:0,boost:null,pressed:-99,done:false,sunk:0,top:speed,
    keep:.79+.0125*levels.spin,drag:.0035-.0003*levels.polish,bounce:.86+.006*levels.polish};
}
export const laneX=flight=>flight.lane*(1-Math.exp(-flight.z/34));
// Ticks until the stone touches the water. The player is asked to press just before that.
export function contact(flight) {
  const y=Math.max(0,flight.y);
  return (flight.rise+Math.sqrt(flight.rise**2+2*gravity*y))/gravity;
}
export function press(flight) {
  if(flight.done || flight.tick-flight.pressed<9) return null;
  flight.pressed=flight.tick;
  const wait=contact(flight);
  flight.boost=wait<=3.2 ? "perfect" : wait<=6.5 ? "great" : null;
  return flight.boost ?? "early";
}
export function step(flight) {
  const events=[];
  flight.tick++;
  if(flight.done) {
    flight.sunk++;
    flight.speed*=.86;
    flight.z+=flight.speed;
    flight.y-=.07;
    flight.x=laneX(flight);
    return events;
  }
  flight.speed*=1-flight.drag;
  flight.rise-=gravity;
  flight.y+=flight.rise;
  flight.z+=flight.speed;
  flight.x=laneX(flight);
  if(flight.y<=0 && flight.rise<0) {
    const loss=1-flight.keep,share={perfect:.3,great:.6}[flight.boost] ?? 1;
    flight.y=0;
    flight.speed*=1-loss*share;
    flight.skips++;
    flight.combo=flight.boost==="perfect" ? flight.combo+1 : 0;
    flight.bestCombo=Math.max(flight.bestCombo,flight.combo);
    if(flight.speed<stall) {
      flight.done=true;
      events.push({type:"sink"});
    } else {
      flight.rise=Math.min(.52,Math.max(.2,-flight.rise*flight.bounce*(flight.boost ? 1.12 : 1)));
      events.push({type:"skip",grade:flight.boost ?? "plain",combo:flight.combo});
    }
    flight.boost=null;
  }
  return events;
}
export const collect=flight=>{ flight.rings++; };
export function payout(flight,save) {
  const distance=Math.floor(flight.z),record=distance>save.best;
  const parts={distance:Math.floor(distance/5),skips:flight.skips*2,rings:flight.rings*(4+2*save.levels.magnet),combo:flight.bestCombo*3};
  const sum=Object.values(parts).reduce((a,b)=>a+b,0);
  const coins=Math.round(sum*(1+.15*save.levels.fortune)*(record ? 1.25 : 1));
  const unlocked=skins.filter(({need})=>need>save.best && need<=distance).map(({id})=>id);
  save.coins+=coins;
  save.best=Math.max(save.best,distance);
  save.throws++;
  save.total+=distance;
  return {distance,record,parts,coins,unlocked};
}
// Rings sit on one lane, so the direction picked at the start decides how many are in reach.
export const ringGap=24;
export const ringReach=levels=>1.9+.45*levels.magnet;
