import { GameMode, Player, system, world } from '@minecraft/server';
import './sightline.js';

const origin = { x: 0.5, y: 64, z: 0.5 };
const rounded = x => +x.toFixed(3);
let owner, base, lamp, kind, sequence = 0;
const getRider = () => base.getComponent('minecraft:rideable')?.getRiders()[0];
const rotation = (entity, yaw) => entity.setRotation({ x: 0, y: yaw });

function state(entity) {
  if (!entity?.isValid) return null;
  const view = entity.getViewDirection();
  const { x, y } = entity.getRotation();
  const state = [rounded(x), rounded(y), rounded(Math.atan2(-view.x, view.z) * 180 / Math.PI)];
  if (entity instanceof Player || entity.typeId === 'aw:sight_seat') return state;
  return [...state, ...['aw:tracking', 'aw:scan', 'aw:moving'].map(name => entity.getProperty(name))];
}

function report(command, from) {
  if (!base?.isValid) return;
  const { x, z } = base.location;
  console.warn('[sight] ' + JSON.stringify([system.currentTick, kind, command, system.currentTick - from,
    rounded(x), rounded(z), state(base), state(getRider())]));
}

function clear() {
  if (lamp?.isValid) lamp.remove();
  if (base?.isValid) {
    const rider = getRider();
    if (rider instanceof Player) base.getComponent('minecraft:rideable').ejectRiders();
    else if (rider?.isValid) rider.remove();
    base.remove();
  }
}

system.afterEvents.scriptEventReceive.subscribe(e => {
  if (e.id !== 'aw:sight' || !(e.sourceEntity instanceof Player)) return;
  const p = e.sourceEntity;
  const [cmd, arg = '0'] = e.message.split(' ');
  if (cmd === 'start') {
    owner = p.id;
    world.gameRules.sendCommandFeedback = false;
    world.gameRules.doMobSpawning = false;
    for (const command of ['time set noon', 'gamerule dodaylightcycle false', 'weather clear',
      'gamerule doweathercycle false', 'fill -14 63 -14 14 63 14 gray_concrete', 'hud @s hide all']) {
      p.runCommand(command);
    }
    p.teleport({ ...origin, z: -6.5 }, { rotation: { x: 0, y: 0 } });
    p.setGameMode(GameMode.Survival);
    p.runCommand('camera @s set minecraft:free pos 0.5 69.75 0.5 rot 90 0');
    return;
  }
  if (owner !== p.id) return;
  const seq = ++sequence;
  if (cmd === 'stop') {
    clear();
    p.camera.clear();
    p.runCommand('hud @s reset all');
    owner = undefined;
    return;
  }
  if (cmd === 'top' || cmd === 'wide') {
    const { x, z } = base.location;
    p.runCommand('camera @s set minecraft:free pos ' + x + (cmd === 'top' ? ' 69.75 ' : ' 72.2 ') + z + ' rot 90 0');
  } else if (cmd === 'angle') {
    p.runCommand('camera @s set minecraft:free pos 3.5 66.7 -2.8 facing 0.5 64.8 0.5');
  } else if (['cart', 'open', 'single', 'seat', 'raw'].includes(cmd)) {
    clear();
    kind = cmd;
    base = p.dimension.spawnEntity('aw:sight_' + cmd, origin);
    rotation(base, +arg);
  } else if (!base?.isValid) return;
  else if (cmd === 'turn') rotation(base, +arg);
  else if (cmd === 'force') rotation(getRider(), +arg);
  else if (cmd === 'align') getRider().setRotation(base.getRotation());
  else if (cmd === 'aim') {
    const a = +arg * Math.PI / 180;
    const dest = { x: base.location.x - 3.2 * Math.sin(a), y: 64, z: base.location.z + 3.2 * Math.cos(a) };
    if (lamp?.isValid) lamp.teleport(dest);
    else lamp = p.dimension.spawnEntity('aw:sight_lamp', dest);
  } else if (cmd === 'lost') {
    if (lamp?.isValid) lamp.remove();
  } else if (['anchor', 'release', 'scan', 'rest'].includes(cmd)) base.triggerEvent('aw:' + cmd);
  else if (cmd === 'push') base.applyImpulse({ x: 0, y: 0, z: 0.5 });
  else if (cmd === 'glide') {
    const active = base;
    for (let i = 1; i <= 40; i++) {
      system.runTimeout(() => {
        if (base === active && active.isValid) active.applyImpulse({ x: 0, y: 0, z: 0.025 });
      }, i);
    }
  }
  else if (cmd === 'ride') {
    p.camera.clear();
    base.getComponent('minecraft:rideable').addRider(p);
  } else if (cmd !== 'sample') return;
  const tick = system.currentTick;
  report(e.message, tick);
  for (const offset of [1, 2, 4, 8, 12, 20, 32, 48, 60]) {
    system.runTimeout(() => { if (seq === sequence) report(e.message, tick); }, offset);
  }
});
