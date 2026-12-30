import { GameMode, ItemStack, Player, system, world } from '@minecraft/server';
import './stride-hold.js';

const key = 'aw:stride_';
const groups = { compare: ['clock', 'weight', 'gate'], clocks: ['clock', 'memo', 'saved'] };
let actors = [], subject, generation = 0;

function record(label) {
  const pack = actors.filter(e => e.isValid).map(e => [
    e.typeId.slice(key.length), +e.location.x.toFixed(3), +e.location.z.toFixed(3),
    +e.getRotation().y.toFixed(1), e.getProperty('aw:held'), e.getProperty('aw:hidden'),
    e.getProperty('aw:march'), e.getProperty('aw:step') ?? null
  ]);
  console.warn('[stride] ' + JSON.stringify([system.currentTick, label, pack]));
}
function read(p) {
  return p.dimension.getEntities({ location: { x: 0.5, y: 64, z: 0.5 }, maxDistance: 12 })
    .filter(e => e.typeId.startsWith(key)).sort((a, b) => a.location.x - b.location.x);
}
function camera(p) {
  p.runCommand('camera @s set minecraft:free pos 0.5 65.4 -3.8 facing 0.5 65.4 0.5');
}
function lure(p, show) {
  p.selectedSlotIndex = 0;
  p.getComponent('minecraft:inventory').container.setItem(0, show ? new ItemStack('minecraft:stick') : undefined);
}

system.afterEvents.scriptEventReceive.subscribe(e => {
  if (e.id !== 'aw:stride' || !(e.sourceEntity instanceof Player)) return;
  const p = e.sourceEntity;
  const [cmd, arg] = e.message.split(' ');
  if (cmd === 'start' || cmd === 'return') {
    subject = p.id;
    if (cmd === 'start') {
      world.gameRules.sendCommandFeedback = false;
      world.gameRules.doMobSpawning = false;
      for (const line of ['fill -10 63 -8 10 63 8 smooth_stone', 'fill -10 64 6 10 71 6 gray_concrete',
        'time set noon', 'gamerule dodaylightcycle false', 'weather clear', 'gamerule doweathercycle false']) p.runCommand(line);
      p.setGameMode(GameMode.Survival);
    }
    p.runCommand('hud @s hide all');
    p.teleport({ x: 6.5, y: 64, z: 0.5 }, { rotation: { x: 0, y: 90 } });
    camera(p);
    actors = read(p);
    record(cmd);
    return;
  }
  if (p.id !== subject) return;
  if (groups[cmd] || cmd === 'move') {
    if (cmd === 'move' && !['clock','distance','speed'].includes(arg)) return;
    generation++;
    lure(p, false);
    for (const a of read(p)) a.remove();
    const names = groups[cmd] ?? [arg];
    actors = names.map((kind, i) => {
      const a = p.dimension.spawnEntity(key + kind, { x: 0.5 + (cmd === 'move' ? -3.8 : (i - 1) * 2.86), y: 64, z: 0.5 });
      a.setRotation({ x: 0, y: -90 });
      if (cmd === 'move') a.triggerEvent('aw:track');
      return a;
    });
  } else if (cmd === 'go' || cmd === 'stop') {
    lure(p, cmd === 'go');
    const token = generation;
    for (const n of [8, 16, 24, 32, 40, 48, 56, 64, 72, 80]) {
      system.runTimeout(() => { if (token === generation) record(cmd + '+' + n); }, n);
    }
  } else if (['hold','resume','hide','show','march','track'].includes(cmd)) {
    for (const a of actors) if (a.isValid) a.triggerEvent('aw:' + cmd);
  } else if (cmd === 'seek') {
    const step = Number(arg);
    if (!Number.isInteger(step) || step < 0 || step > 79) return;
    for (const a of actors) if (a.isValid && a.typeId === key + 'saved') a.setProperty('aw:step', step);
  } else if (cmd !== 'check') return;
  const label = e.message;
  const token = generation;
  system.runTimeout(() => { if (token === generation) record(label); }, 2);
});
