import { GameMode, Player, system, world } from '@minecraft/server';
import './rover-steer.js';

let owner, car, kind, test, last;
const log = (...a) => console.warn('[steer] ' + JSON.stringify([system.currentTick,...a]));
const round = n => +n.toFixed(4);
const xyz = p => [p.x,p.y,p.z].map(round);

function sample(tag) {
  if (!car?.isValid || !owner?.isValid) return;
  const i = owner.inputInfo.getMovementVector();
  const r = owner.getComponent('minecraft:riding')?.entityRidingOn;
  const row = [kind, test, Number(r?.id === car.id), round(i.x), round(i.y), round(owner.getRotation().y),
    round(car.getRotation().y), ...xyz(car.location), ...xyz(car.getVelocity())];
  const sig = JSON.stringify(row.slice(0,10));
  if (tag !== 'tick' || sig !== last) log(tag,...row);
  last = sig;
}
function clear() {
  if (!car?.isValid) return;
  car.getComponent('minecraft:rideable').ejectRiders();
  car.remove();
  car = undefined;
}
function spawn(p, which, yaw = 0, z = 0.5) {
  clear();
  kind = which;
  test = 'load';
  p.runCommand('camera @s clear');
  p.teleport({ x:0.5, y:64, z:z-2.8 },{rotation:{ x:10, y:yaw }});
  const actor = p.dimension.spawnEntity('aw:rover_'+which,{ x:0.5, y:64, z });
  car = actor;
  actor.setRotation({x:0,y:yaw});
  system.runTimeout(() => {
    if (!p.isValid || !actor.isValid || car?.id !== actor.id) return;
    log('mount', kind, actor.getComponent('minecraft:rideable').addRider(p));
    system.runTimeout(() => sample('start'),10);
  },6);
}
system.afterEvents.scriptEventReceive.subscribe(e => {
  if (e.id !== 'aw:steer' || !(e.sourceEntity instanceof Player)) return;
  const p = e.sourceEntity;
  const [cmd, name, deg, z] = e.message.split(' ');
  if (cmd === 'start') {
    owner = p;
    world.gameRules.doMobSpawning = false;
    world.gameRules.sendCommandFeedback = false;
    for (const line of ['fill -21 63 -21 21 63 21 smooth_stone',
      'fill -20 63 -20 -20 66 20 gray_concrete', 'fill 20 63 -20 20 66 20 gray_concrete',
      'fill -20 63 -20 20 66 -20 gray_concrete','fill -20 63 20 20 66 20 gray_concrete',
      'fill -1 63 -19 -1 63 19 cyan_concrete','fill 1 63 -19 1 63 19 cyan_concrete',
      'fill -19 63 0 19 63 0 orange_concrete','time set noon','gamerule dodaylightcycle false',
      'weather clear','gamerule doweathercycle false','hud @s hide all']) p.runCommand(line);
    p.setGameMode(GameMode.Survival);
    p.teleport({x:0.5,y:64,z:-2.5},{rotation:{x:10,y:0}});
    log('ready');
    return;
  }
  if (owner?.id !== p.id) return;
  if (cmd==='spawn') spawn(p,name,Number(deg||0),Number(z||0.5));
  else if (cmd==='lift') clear();
  else if (cmd==='check') sample(name ?? 'check');
  else if (cmd==='phase') { test=name; sample('phase'); }
  else if (cmd==='reset') p.runCommand('camera @s clear');
  else if (cmd==='view') {
    sample(name ?? 'view');
    const a = car.location;
    p.runCommand('camera @s set minecraft:free pos '+a.x+' 70 '+(a.z+3.4)+' facing '+a.x+' 64.7 '+a.z);
  } else if (cmd==='wide') {
    sample(name ?? 'wide');
    p.runCommand('camera @s set minecraft:free pos -3.5 83 8 facing -3.5 64 7.5');
  } else if (cmd==='lane') {
    sample(name ?? 'lane');
    p.runCommand('camera @s set minecraft:free pos 0.5 77 7.4 facing 0.5 64 7.2');
  } else if (cmd==='again') {
    log('remount',kind,car.getComponent('minecraft:rideable').addRider(p));
    system.runTimeout(()=>sample('again'),12);
  }
});
system.runInterval(() => sample('tick'),1);
