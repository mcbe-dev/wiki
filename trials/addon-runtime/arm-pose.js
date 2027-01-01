import { EntitySwingSource, GameMode, ItemStack, Player, system, world } from '@minecraft/server';

const log = (...data) => console.warn('[pose] ' + JSON.stringify([system.currentTick, ...data]));
const stand = { x: 0.5, y: 64, z: 0.5 };
let subject, cow, serial = 0;

function equip(p, mode, view, test) {
  const bag = p.getComponent('minecraft:inventory').container;
  const id = 'aw:post_' + mode;
  const token = ++serial;
  if (cow?.isValid) cow.remove();
  p.removeEffect('mining_fatigue');
  if (test === 'fatigue') p.addEffect('mining_fatigue', 900, { amplifier: 0, showParticles: false });
  p.selectedSlotIndex = 0;
  bag.setItem(0);
  bag.setItem(1, new ItemStack('aw:post_hand'));
  p.teleport(stand, { rotation: { x: test === 'cow' ? 16 : 0, y: 0 } });
  p.runCommand('camera @s set minecraft:' + (view === 'fp' ? 'first_person' : 'third_person_front'));
  if (test === 'cow') {
    cow = p.dimension.spawnEntity('minecraft:cow', { x: 0.5, y: 64, z: 3 }, { spawnEvent: 'minecraft:spawn_adult' });
    cow.addEffect('slowness', 600, { amplifier: 9, showParticles: false });
  }
  log('stage', mode, view, test);
  system.runTimeout(() => {
    if (token !== serial || !p.isValid) return;
    bag.setItem(0, new ItemStack(id));
    if (!['add', 'lock', 'sweep'].includes(mode)) return;
    system.runTimeout(() => {
      if (token !== serial || !p.isValid || bag.getItem(p.selectedSlotIndex)?.typeId !== id) return;
      p.playAnimation('animation.aw_pose.' + mode, {
        controller: 'aw_pose', blendOutTime: 0,
        stopExpression: "!q.is_item_name_any('slot.weapon.mainhand','" + id + "')"
      });
      log('play', mode);
    }, 6);
  }, 6);
}

system.afterEvents.scriptEventReceive.subscribe(e => {
  if (e.id !== 'aw:pose' || !(e.sourceEntity instanceof Player)) return;
  const p = e.sourceEntity;
  if (e.message === 'start') {
    subject = p.id;
    world.gameRules.sendCommandFeedback = false;
    world.gameRules.doMobSpawning = false;
    p.runCommand('fill -8 63 -8 8 63 8 smooth_stone');
    p.runCommand('fill -8 64 7 8 71 7 gray_concrete');
    p.runCommand('fill -8 64 -7 8 71 -7 light_gray_concrete');
    p.runCommand('time set noon');
    p.runCommand('gamerule dodaylightcycle false');
    p.runCommand('weather clear');
    p.runCommand('gamerule doweathercycle false');
    p.runCommand('hud @s hide all');
    p.teleport(stand, { rotation: { x: 0, y: 0 } });
    p.setGameMode(GameMode.Survival);
    log('ready');
    return;
  }
  if (p.id !== subject) return;
  const [mode, view = 'fp', test = 'air'] = e.message.split(' ');
  if (mode === 'stop') {
    serial++;
    if (cow?.isValid) cow.remove();
    p.removeEffect('mining_fatigue');
    p.camera.clear();
    p.runCommand('hud @s reset all');
    p.selectedSlotIndex = 2;
    subject = undefined;
    log('end');
    return;
  }
  equip(p, mode, view, test);
});

world.afterEvents.playerSwingStart.subscribe(e => {
  if (e.player.id !== subject) return;
  const id = e.heldItemStack?.typeId;
  log('swing', id, e.swingSource);
  if (id !== 'aw:post_flick' || e.swingSource !== EntitySwingSource.Attack) return;
  e.player.playAnimation('animation.aw_pose.flick', { controller: 'aw_pose_flick', blendOutTime: 0 });
  log('play', 'flick');
});
world.afterEvents.entityHitEntity.subscribe(e => {
  if (e.damagingEntity.id === subject) log('hit', e.hitEntity.typeId);
});
world.afterEvents.entityHurt.subscribe(e => {
  if (subject && e.damageSource.damagingEntity?.id === subject) log('hurt', e.hurtEntity.typeId, e.damage);
});
