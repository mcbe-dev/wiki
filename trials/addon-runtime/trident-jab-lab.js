import { EntitySwingSource, GameMode, ItemStack, Player, system, world } from '@minecraft/server';
import { jab } from './trident-jab.js';

const log = (...args) => console.warn('[jab] ' + JSON.stringify([system.currentTick, ...args]));
const stand = { x: 0.5, y: 64, z: 0.5 };
let subject, mode, view, test, cow, serial = 0;

function equip(p) {
  const bag = p.getComponent('minecraft:inventory').container;
  const item = new ItemStack('minecraft:' + (mode === 'spear' ? 'iron_spear' : mode === 'stick' ? 'stick' : 'trident'));
  if (cow?.isValid) cow.remove();
  const token = ++serial;
  p.selectedSlotIndex = 0;
  bag.setItem(0);
  bag.setItem(1, new ItemStack('minecraft:stick'));
  p.runCommand('setblock 0 65 2 ' + (test === 'mine' ? 'obsidian' : 'air'));
  p.teleport(stand, { rotation: { x: test === 'cow' ? 16 : test === 'target' ? 8 : 0, y: 0 } });
  p.runCommand('camera @s set minecraft:' + (view === 'fp' ? 'first_person' : view === 'side' ?
    'free pos 4.5 65.4 1.5 facing 0.5 65.2 1.5' : 'third_person_front'));
  if (test === 'cow' || test === 'target') {
    cow = p.dimension.spawnEntity('minecraft:cow', { x: 0.5, y: 64, z: test === 'cow' ? 3 : 6 },
      { spawnEvent: 'minecraft:spawn_adult' });
    cow.addEffect('slowness', 600, { amplifier: 9, showParticles: false });
  }
  log('stage', mode, view, test, item.typeId, item.hasTag('minecraft:is_spear'));
  system.runTimeout(() => {
    if (token === serial && p.isValid) bag.setItem(0, item);
  }, 5);
}

system.afterEvents.scriptEventReceive.subscribe(e => {
  if (e.id !== 'aw:jab' || !(e.sourceEntity instanceof Player)) return;
  const p = e.sourceEntity;
  if (e.message === 'start') {
    subject = p.id;
    world.gameRules.sendCommandFeedback = false;
    world.gameRules.doMobSpawning = false;
    for (const cmd of [
      'fill -8 63 -8 8 63 8 smooth_stone',
      'fill -8 64 7 8 71 7 gray_concrete', 'fill -8 64 -7 8 71 -7 light_gray_concrete',
      'fill -7 64 -6 -7 71 6 light_gray_concrete',
      'time set noon', 'gamerule dodaylightcycle false', 'weather clear',
      'gamerule doweathercycle false', 'hud @s hide all'
    ]) p.runCommand(cmd);
    p.teleport(stand, { rotation: { x: 0, y: 0 } });
    p.setGameMode(GameMode.Survival);
    log('ready');
    return;
  }
  if (p.id !== subject) return;
  [mode, view = 'fp', test = 'air'] = e.message.split(' ');
  equip(p);
});

world.afterEvents.playerSwingStart.subscribe(e => {
  if (e.player.id !== subject) return;
  log('swing', e.heldItemStack?.typeId, e.swingSource);
  if (mode === 'base') return;
  if (mode === 'vanilla') {
    if (e.swingSource === EntitySwingSource.Attack) {
      const clip = 'animation.player.' + (view === 'fp' ? 'first_person.' : '') + 'melee_spear_attack';
      e.player.playAnimation(clip, { controller: 'aw_jab_control', blendOutTime: 0, stopExpression: 'v.attack_time <= 0' });
      log('play', clip);
    }
    return;
  }
  if (jab(e)) {
    log('play', 'jab');
    if (test === 'switch') {
      const p = e.player, token = serial;
      system.runTimeout(() => {
        if (token === serial && p.isValid) {
          p.selectedSlotIndex = 1;
          log('slot', p.selectedSlotIndex);
        }
      }, 2);
    }
  }
});
world.afterEvents.entityHitEntity.subscribe(e => {
  if (e.damagingEntity.id === subject) log('hit', e.hitEntity.typeId);
});
world.afterEvents.entityHurt.subscribe(e => {
  if (subject && e.damageSource.damagingEntity?.id === subject) {
    log('hurt', e.hurtEntity.typeId, e.damageSource.cause, e.damage);
  }
});
world.afterEvents.itemStartUse.subscribe(e => {
  if (e.source.id === subject) log('use', e.itemStack.typeId);
});
world.afterEvents.itemReleaseUse.subscribe(e => {
  if (e.source.id === subject) log('release', e.itemStack?.typeId, e.useDuration);
});
world.afterEvents.entitySpawn.subscribe(e => {
  if (subject && e.entity.typeId.includes('trident')) log('spawn', e.entity.typeId);
});
world.afterEvents.projectileHitEntity.subscribe(e => {
  if (e.source?.id === subject) log('projectile', e.projectile.typeId);
});
