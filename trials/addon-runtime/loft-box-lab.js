import { GameMode, ItemStack, Player, system, world } from '@minecraft/server';
import './loft-box.js';

let owner, tower, locker, name;
const xyz = ({x,y,z}) => [x,y,z].map(n => +n.toFixed(4));
const span = (a,b) => +Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z).toFixed(4);
const log = (...args) => console.warn('[loft] ' + JSON.stringify([system.currentTick, ...args]));
const rail = e => e?.isValid ? e.getComponent('minecraft:rideable') : undefined;
const inv = e => e?.isValid ? e.getComponent('minecraft:inventory')?.container : undefined;
const parent = e => e?.isValid ? e.getComponent('minecraft:riding')?.entityRidingOn : undefined;
const kind = e => e?.isValid ? e.typeId.split('loft_')[1] : null;
const apples = e => {
  const c = inv(e);
  let total = 0;
  for (let n=0; n<(c?.size ?? 0); n++) {
    const item = c.getItem(n);
    if (item?.typeId === 'minecraft:apple') total += item.amount;
  }
  return total;
};
function note(p, stage) {
  if (!p.isValid || !locker?.isValid || !tower?.isValid) return;
  const feet = p.location, head = p.getHeadLocation(), a = tower.location, b = locker.location;
  log(stage, name, kind(parent(p)), xyz(a), xyz(b), xyz(feet), xyz(head),
    [span(a,feet),span(b,feet),span(b,head)], [apples(locker),apples(p)]);
}
function remove(p) {
  rail(parent(p))?.ejectRider(p);
  if (locker?.isValid && locker.id !== tower?.id) locker.remove();
  if (tower?.isValid) tower.remove();
  locker = tower = undefined;
}
function spawn(p, id, extra) {
  remove(p);
  name = id === 'seat' ? extra : id;
  p.runCommand('camera @s clear');
  p.teleport({ x:0.5, y:64, z:4 }, { rotation:{ x:35, y:0 } });
  tower = p.dimension.spawnEntity('aw:loft_' + id, { x:0.5, y:64 + (id === 'raised' ? 3 : 0), z:0.5 });
  tower.setRotation({ x:0, y:0 });
  if (id === 'seat') tower.triggerEvent('aw:' + extra);
  const same = tower;
  system.runTimeout(() => {
    if (!p.isValid || !same.isValid || same.id !== tower?.id) return;
    locker = id === 'lift' ? rail(tower).getRiders()[0] : tower;
    if (!locker?.isValid || !inv(locker)) { log('missing', name); return; }
    locker.nameTag = 'Loft';
    inv(locker).setItem(0, new ItemStack('minecraft:apple', 7));
    const ok = rail(locker).addRider(p);
    if (!ok) log('failed',name);
    system.runTimeout(() => { if (same.isValid) note(p,'mounted'); },8);
  }, 4);
}
system.afterEvents.scriptEventReceive.subscribe(e => {
  if (e.id !== 'aw:loft' || !(e.sourceEntity instanceof Player)) return;
  const p = e.sourceEntity;
  const [cmd, arg, arg2] = e.message.split(' ');
  if (cmd === 'start') {
    owner = p;
    world.gameRules.doMobSpawning = false;
    world.gameRules.sendCommandFeedback = false;
    for (const line of ['fill -12 63 -12 12 63 18 smooth_stone','fill -12 64 -8 12 78 -8 gray_concrete',
      'time set noon','gamerule dodaylightcycle false','weather clear','gamerule doweathercycle false','hud @s hide all']) p.runCommand(line);
    p.setGameMode(GameMode.Survival);
    p.addEffect('resistance', 50000, { amplifier:4, showParticles:false });
    p.teleport({ x:0.5, y:64, z:4 }, { rotation:{ x:30, y:0 } });
    log('start');
  } else if (owner?.id === p.id) {
    if (cmd === 'slot') spawn(p,'seat',arg);
    else if (cmd === 'tower') spawn(p,arg,null);
    else if (cmd === 'clear') remove(p);
    else if (cmd === 'view') p.runCommand('camera @s set minecraft:free pos 7 68.6 8.5 facing 0.5 66.8 1.6');
    else if (cmd === 'reset') p.runCommand('camera @s clear');
    else if (cmd === 'check') note(p,arg ?? 'check');
    else if (cmd === 'later') {
      const same = tower;
      system.runTimeout(() => {
        if (!p.isValid || !same?.isValid || same.id !== tower?.id) return;
        same.triggerEvent('aw:' + arg);
        name = arg;
        system.runTimeout(() => note(p,'later'), 8);
      }, Number(arg2 ?? 50));
    }
  }
});
