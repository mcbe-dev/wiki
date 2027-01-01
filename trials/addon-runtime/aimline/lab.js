import { ItemStack, Player, system, world } from '@minecraft/server';
import { listen } from './change.js';
let busy = false, current, ready = false;
const delay = n => new Promise(done => system.runTimeout(() => done(undefined), n));
const id = key => 'aw:aimline_' + key;
const emit = row => world.sendMessage('Aim ' + JSON.stringify(row));
const since = () => system.currentTick - current.start;
const round = n => Math.round(n * 1000) / 1000;
function show(text) { world.getAllPlayers()[0]?.onScreenDisplay.setActionBar('Aimline  |  ' + text); }
listen((source, ammo) => {
  if (source.id !== current?.gun?.id) return;
  current.shots.push([since(),ammo]);
  show(current.kind + '  |  ' + current.phase + '  |  ' + current.shots.map(s=>s[1]).join(' '));
});
world.afterEvents.dataDrivenEntityTrigger.subscribe(({ entity, eventId }) => {
  if (current?.gun?.id === entity.id && ['aw:gain','aw:loss'].includes(eventId))
    current.events.push([since(),eventId]);
});
world.afterEvents.projectileHitEntity.subscribe(e => {
  if (e.projectile.id === current?.bolt?.id) current.hit = [since(),e.getEntityHit().entity.typeId];
  if (current?.gun && e.source?.id === current.gun.id) current.hits.push([since(),e.getEntityHit().entity.typeId]);
});
world.beforeEvents.entityHurt.subscribe(e => {
  if (current?.gun && e.hurtEntity instanceof Player && e.damageSource.damagingEntity?.id === current.gun.id) {
    current.damage.push([since(),e.damage]);
    e.cancel = true;
  }
});
function wipe(d) {
  current = undefined;
  for (const e of d.getEntities()) if (e.typeId.startsWith('aw:aimline_')) e.remove();
}
async function guns(p, kind) {
  const d = p.dimension;
  wipe(d);
  const range = ['fixed','relay'].includes(kind);
  const bag = p.getComponent('minecraft:inventory').container;
  const set = phase => {
    bag.setItem(0, phase === 'hand' ? new ItemStack('minecraft:emerald') : undefined);
    bag.setItem(5, phase === 'bag' ? new ItemStack('minecraft:emerald') : undefined);
    p.selectedSlotIndex = 0;
  };
  p.runCommand('tp @s 0.5 81 0.5 0 0');
  set(range ? 'bare' : 'hand');
  if (range) d.spawnEntity(id('dummy'), {x:0.5,y:81,z:3.5});
  await delay(5);
  const gun = d.spawnEntity(id(kind === 'stash' ? 'inventory' : kind), {x:0.5,y:81,z:11.5});
  current = { kind, gun, start:system.currentTick, events:[], hits:[], shots:[], damage:[], phase:'start' };
  const times = [];
  const phases = kind === 'stash' ? ['bag','bare','bag'] : ['hand','bare','hand','bag','bare'];
  for (const phase of range ? ['fire'] : phases) {
    set(phase);
    current.phase = phase;
    times.push([since(),phase]);
    if (kind === 'gate' && times.length === 3) gun.triggerEvent('aw:off');
    if (kind === 'gate' && times.length === 4) gun.triggerEvent('aw:on');
    show(kind + '  |  ' + phase + '  |  shots ' + current.shots.length);
    await delay(range ? 155 : 74);
  }
  emit(['gun',kind,times,current.events,current.shots,current.hits,current.damage,since()]);
  set('bare');
  wipe(d);
}
async function fire(p, kind, mode, lane) {
  const d = p.dimension;
  wipe(d);
  const x = lane === 'air' ? -6.5 : 2.5;
  const at = {x,y:83.18,z:0.5};
  const velocity = {x:0,y:mode === 'down' ? -0.45 : 0,z:mode === 'forward' ? 0.32 : 0};
  if (mode === 'forward') d.spawnEntity(id('dummy'), {x,y:83,z:9.5});
  const bolt = d.spawnEntity(id(kind), at);
  current = {bolt, start:system.currentTick, hit:null};
  const projectile = bolt.getComponent('minecraft:projectile');
  if (projectile) projectile.shoot(velocity);
  const rows = [];
  for (let i=0; i<=36; i++) {
    if (!bolt.isValid) break;
    const a = bolt.location, v=bolt.getVelocity();
    if ([0,1,5,10,20,25,35].includes(i)) rows.push([since(),round(a.x-x),round(a.y-at.y),round(a.z-at.z),round(v.x),round(v.z),+bolt.isInWater]);
    if (kind === 'steer') {
      bolt.clearVelocity();
      projectile.shoot({...velocity, x:-0.014});
    }
    if (kind === 'reset') {
      bolt.clearVelocity();
      if (mode === 'forward') projectile.shoot(velocity);
    }
    if (i%6===0) show(kind + '  |  ' + mode + '  |  dx ' + round(a.x-x));
    await delay(1);
  }
  await delay(2);
  emit(['water',kind,mode,lane,rows,current.hit]);
  wipe(d);
}
async function run(p, op) {
  const d = p.dimension;
  if (op === 'init') {
    if (ready || p.getGameMode() !== 'Creative') return;
    p.runCommand('gamerule sendcommandfeedback false');
    p.runCommand('gamerule domobspawning false');
    p.runCommand('difficulty normal');
    p.runCommand('fill -9 80 -5 12 80 16 smooth_stone');
    p.runCommand('tp @s 0.5 81 0.5 0 0');
    p.runCommand('gamemode survival @s');
    p.runCommand('effect @s resistance 600 4 true');
    ready = true;
    emit(['init',p.getGameMode()]);
    return;
  }
  if (!ready) return;
  if (op === 'clear') { wipe(d); p.runCommand('camera @s clear'); return; }
  if (op === 'tank') {
    wipe(d);
    p.runCommand('tp @s -2.5 81 0.5 0 0');
    p.runCommand('fill -1 82 -3 9 84 15 glass hollow');
    p.runCommand('fill 0 84 -2 8 84 14 air');
    p.runCommand('fill 0 83 -2 0 83 14 water');
    p.runCommand('camera @s set minecraft:free pos 4.5 93 4.5 rot 90 0');
    await delay(90);
    emit(['tank', Array.from({length:9},(_,x)=>d.getBlock({x,y:83,z:3})?.permutation.getAllStates())]);
    return;
  }
  if (op === 'range') {
    p.runCommand('camera @s set minecraft:free pos -7 84 7.5 facing 0.5 82 7.5');
    for (const k of ['fixed','relay']) await guns(p,k);
  } else if (op === 'test') {
    p.runCommand('camera @s clear');
    for (const k of ['control','hand','inventory','gate','stash']) await guns(p,k);
  } else if (['hand','inventory','gate','relay'].includes(op)) await guns(p,op);
  else if (op === 'flow') {
    await fire(p,'dry','forward','air');
    for (const k of ['normal','dry','classic','stick','reset','steer']) await fire(p,k,'forward','wet');
    for (const k of ['idle','normal','dry','classic','stick','reset','steer']) await fire(p,k,'still','wet');
    for (const k of ['dry','stick']) await fire(p,k,'down','wet');
  } else if (op === 'testshot') {
    await fire(p,'dry','forward','wet');
    await fire(p,'reset','forward','wet');
  }
  emit(['done',op]);
}
system.afterEvents.scriptEventReceive.subscribe(({id:event,message,sourceEntity:p})=>{
  if (busy || event !== 'aw:aimline' || !(p instanceof Player) || world.getAllPlayers().length !== 1 ||
      p.dimension.id !== 'minecraft:overworld') return;
  busy = true;
  run(p,message).catch(error => emit(['error',String(error)])).finally(()=>{ busy=false; });
});
