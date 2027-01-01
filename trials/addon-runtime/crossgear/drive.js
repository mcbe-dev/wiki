import { system,world } from '@minecraft/server';

// The attribute values are tuning parameters. The other numbers are measured in blocks per second.
export const gears=[
  {drive:0.11,up:1.7,down:0},
  {drive:0.20,up:3.4,down:1.1},
  {drive:0.34,up:Infinity,down:2.7}
];
const states=new Map();
const gearKey='aw:gear';

/** @param {import('@minecraft/server').Player} driver */
export function getCar(driver){
  const car=driver.getComponent('minecraft:riding')?.entityRidingOn;
  if(car?.isValid&&car.typeId==='aw:crossgear')return car;
}
export function horizontalSpeed(last,now,dt){
  if(dt<=0||dt>10)return 0;
  const v=Math.hypot(now.x-last.x,now.z-last.z)*20/dt;
  return v>18?0:v;
}
export function requestGear(previous,speed,sinceChange,slow,pressed){
  if(pressed){
    return sinceChange>=8&&speed>=gears[previous-1].up?Math.min(3,previous+1):previous;
  }
  return slow>=8&&sinceChange>=8&&speed<gears[previous-1].down?Math.max(1,previous-1):previous;
}

/** @param {import('@minecraft/server').Entity} car */
function engage(car,state,gear){
  const motor=car.getComponent('minecraft:movement');
  if(!motor)return false;
  const target=gears[gear-1].drive;
  if(Math.abs(motor.currentValue-target)>.0001&&!motor.setCurrentValue(target))return false;
  if(car.getProperty(gearKey)!==gear)car.setProperty(gearKey,gear);
  state.gear=gear;
  state.slow=0;
  state.changed=system.currentTick;
  return true;
}
function gauge(player,state){
  const {gear,speed}=state;
  const bars=Math.min(8,Math.round(speed/1.4));
  const ready=requestGear(gear,speed,system.currentTick-state.changed,state.slow,true)>gear;
  const color=ready?'§a':'§7';
  const meter='§b'+'▮'.repeat(bars)+'§8'+'▮'.repeat(8-bars);
  const cue=gear===3?'§6MAX':color+'↑';
  player.onScreenDisplay.setActionBar('§6G§f'+gear+'   '+meter+'  §f'+speed.toFixed(1)+' §7m/s   '+cue);
}
export function use(driver){
  const car=getCar(driver);
  if(!car)return;
  const state=states.get(car.id);
  if(!state||state.driver!==driver.id)return;
  const next=requestGear(state.gear,state.speed,system.currentTick-state.changed,state.slow,true);
  if(next!==state.gear&&engage(car,state,next))gauge(driver,state);
}
system.beforeEvents.startup.subscribe(({itemComponentRegistry})=>{
  itemComponentRegistry.registerCustomComponent('aw:ratchet',{onUse:({source})=>use(source)});
});
system.runInterval(()=>{
  const tick=system.currentTick;
  const players=world.getAllPlayers();
  for(const player of players){
    const car=getCar(player);
    if(!car)continue;
    const pos=car.location;
    let state=states.get(car.id);
    if(!state||state.driver!==player.id){
      state={gear:1,driver:player.id,car,changed:tick,slow:0,last:pos,tick,speed:0};
      if(!engage(car,state,1))continue;
      states.set(car.id,state);
    }
    const dt=tick-state.tick;
    state.speed=horizontalSpeed(state.last,pos,dt);
    state.last=pos;
    state.tick=tick;
    state.slow=state.speed<gears[state.gear-1].down?state.slow+dt:0;
    const next=requestGear(state.gear,state.speed,tick-state.changed,state.slow,false);
    if(next!==state.gear)engage(car,state,next);
    gauge(player,state);
  }
  for(const [id,state] of states){
    if(state.tick===tick)continue;
    if(state.car.isValid)engage(state.car,state,1);
    const driver=players.find(p=>p.id===state.driver);
    if(driver&&!getCar(driver))driver.onScreenDisplay.setActionBar({translate:'action.crossgear.out'});
    states.delete(id);
  }
},4);
