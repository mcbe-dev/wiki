// Destructive fixture for a disposable world only. Omitted from the playable pack.
import { GameMode, ItemStack, Player, system, world } from '@minecraft/server';
import { observe } from './foothold.js';

const stand = { x: 0.5, y: 64, z: 0.5 };
let owner, scene;
function log(p, ...data) {
  const { x, y, z } = p.location;
  console.warn('[grip] ' + JSON.stringify([system.currentTick, scene, ...data,
    ...[x, y, z].map(n => +n.toFixed(3))]));
}
observe((p, type, ...data) => {
  if (p.id !== owner) return;
  log(p, type, ...data);
  if (type === 'step' && data[0] === 3 && scene === 'close') {
    p.runCommand('setblock 0 64 2 orange_concrete');
  }
  if (type === 'stop' || type === 'ignore') {
    const old = scene;
    system.runTimeout(() => {
      if (p.isValid && scene === old) log(p, 'later', type, data[0]);
    }, 16);
  }
});

function setup(p, next) {
  scene = next;
  p.runCommand('fill -2 64 -2 2 69 8 air');
  p.runCommand('fill -2 63 -2 2 63 8 smooth_stone');
  p.runCommand('fill 0 63 0 0 63 0 cyan_concrete');
  p.runCommand('fill 0 63 2 0 63 2 white_concrete');
  if (['vault', 'wall', 'tall', 'corner', 'broad', 'roof', 'gap', 'through', 'inside'].includes(scene)) {
    const height = ['vault', 'roof', 'gap'].includes(scene) ? 64 : scene === 'tall' ? 66 : 65;
    const wide = scene === 'broad' ? 1 : 0;
    p.runCommand('fill 0 64 1 ' + wide + ' ' + height + ' 1 orange_concrete');
  }
  if (scene === 'roof') p.runCommand('setblock 0 66 1 orange_concrete');
  if (scene === 'pit' || scene === 'gap' || scene === 'float') p.runCommand('setblock 0 63 2 air');
  if (scene === 'low' || scene === 'head') p.runCommand('setblock 0 65 2 orange_concrete');
  if (scene === 'partial') p.runCommand('setblock 0 64 1 oak_slab');
  p.teleport({ ...stand, x: ['corner', 'broad'].includes(scene) ? 0.76 : 0.5 },
    { rotation: { x: 0, y: scene === 'slant' ? 40 : 0 } });
  log(p, 'setup');
  if (['inside', 'through', 'float', 'head'].includes(scene)) {
    const target = { ...stand, z: scene === 'inside' ? 1.5 : 2.5 };
    system.runTimeout(() => {
      if (p.isValid && scene === next) {
        log(p, 'direct', p.tryTeleport(target, { checkForBlocks: true, keepVelocity: false }));
        system.runTimeout(() => { if (p.isValid && scene === next) log(p, 'settled'); }, 12);
      }
    }, 6);
  }
}
// Read the immediate boolean, then restore the actor in the same tick.
// The separate 'inside' etc. fixtures intentionally let the client settle.
function panel(p, mode) {
  setup(p, 'panel-' + mode);
  if (mode !== 'free') p.camera.clear();
  p.selectedSlotIndex = mode === 'free' ? 0 : 2;
  const kind = { stand: 'minecraft:armor_stand', pig: 'minecraft:pig' }[mode];
  const actor = kind ? p.dimension.spawnEntity(kind, stand) : p;
  if (kind) actor.addEffect('slowness', 220, { amplifier: 8, showParticles: false });
  log(p, 'subject', actor.typeId, p.selectedSlotIndex);
  const cases = ['empty', 'feet', 'head', 'above', 'third', 'both', 'tower', 'side', 'span'];
  let index = 0;
  function next() {
    if (!actor.isValid || !p.isValid || scene !== 'panel-' + mode) return;
    if (index === cases.length) {
      if (actor !== p) actor.remove();
      log(p, 'finished');
      return;
    }
    const test = cases[index++];
    p.runCommand('fill -1 64 1 1 68 3 air');
    const y = { feet: 64, head: 65, above: 66, third: 67 }[test];
    if (y) p.runCommand('setblock 0 ' + y + ' 2 orange_concrete');
    if (test === 'both') p.runCommand('fill 0 64 2 0 65 2 orange_concrete');
    if (test === 'tower') p.runCommand('fill 0 64 2 0 68 2 orange_concrete');
    if (test === 'side') p.runCommand('fill 1 64 2 1 65 2 orange_concrete');
    if (test === 'span') p.runCommand('fill -1 64 1 1 68 3 orange_concrete');
    system.runTimeout(() => {
      if (!actor.isValid || !p.isValid || scene !== 'panel-' + mode) return;
      const target = { ...stand, z: 2.5 };
      const attempts = [];
      for (const opts of [{ checkForBlocks: true, keepVelocity: false }, { checkForBlocks: true },
        { checkForBlocks: true, dimension: p.dimension }, { checkForBlocks: false }, undefined]) {
        actor.teleport(stand, { rotation: { x: 0, y: 0 } });
        const ok = actor.tryTeleport(target, opts);
        attempts.push([ok, +actor.location.z.toFixed(2)]);
      }
      actor.teleport(stand, { rotation: { x: 0, y: 0 } });
      const ids = [64, 65, 66, 67, 68].map(y => p.dimension.getBlock({ ...target, y })?.typeId);
      log(p, 'panel', test, ids.map(id => id === 'minecraft:orange_concrete' ? 1 : 0), attempts);
      system.runTimeout(next, 3);
    }, 4);
  }
  system.runTimeout(next, 10);
}

system.afterEvents.scriptEventReceive.subscribe(e => {
  if (e.id !== 'aw:route' || !(e.sourceEntity instanceof Player)) return;
  const p = e.sourceEntity;
  if (e.message === 'start') {
    owner = p.id;
    world.gameRules.sendCommandFeedback = false;
    world.gameRules.doMobSpawning = false;
    p.runCommand('time set noon');
    p.runCommand('gamerule dodaylightcycle false');
    p.runCommand('weather clear');
    p.runCommand('gamerule doweathercycle false');
    p.runCommand('fill -8 62 -8 8 63 9 smooth_stone');
    p.runCommand('fill -3 64 -8 -3 69 9 light_gray_concrete');
    p.runCommand('hud @s hide all');
    p.selectedSlotIndex = 0;
    p.getComponent('minecraft:inventory').container.setItem(0, new ItemStack('aw:grip'));
    p.setGameMode(GameMode.Survival);
    p.runCommand('camera @s set minecraft:free pos 5.2 66.8 1.5 facing 0.5 65.88 1.5');
    setup(p, 'flat');
    return;
  }
  if (p.id !== owner) return;
  if (e.message.startsWith('panel ')) return panel(p, e.message.split(' ')[1]);
  if (e.message === 'side') {
    p.runCommand('camera @s set minecraft:free pos 5.2 66.1 1.5 facing 0.5 65 1.5');
  } else if (e.message === 'high') {
    p.runCommand('camera @s set minecraft:free pos 5.2 66.8 1.5 facing 0.5 65.88 1.5');
  } else if (e.message === 'stop') {
    p.camera.clear();
    p.runCommand('hud @s reset all');
    p.selectedSlotIndex = 2;
    owner = undefined;
  } else setup(p, e.message);
});
