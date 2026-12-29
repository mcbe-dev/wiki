import { EntityDamageCause as Cause, EquipmentSlot, system, world } from '@minecraft/server';
import { friendlyHit } from './ally.js';
export const wait = n => new Promise(resolve => system.runTimeout(() => resolve(), n));
export const log = row => console.warn('[allyhit] ' + JSON.stringify(row));
const hp = p => p.getComponent('minecraft:health');
function wear(p, slot) {
  const stack = p.getComponent('minecraft:equippable')?.getEquipment(slot);
  const component = stack?.getComponent('minecraft:durability');
  return component?.damage ?? null;
}
const vec = v => [v.x, v.y, v.z];
let victim, other, start, mode, trial, localBusy = false;
const tick = () => system.currentTick - start;
const label = p => !p ? null : p.id === victim?.id ? 'victim' : p?.id === other?.id ? 'other' : p?.typeId ?? null;
function data(e) {
  const d = e.damageSource;
  return { trial, dt: tick(), cause: d.cause, attacker: d.damagingEntity?.typeId ?? null,
    from: label(d.damagingEntity), projectile: d.damagingProjectile?.typeId ?? null,
    amount: e.damage, health: hp(e.hurtEntity).currentValue };
}
world.beforeEvents.entityHurt.subscribe(e => {
  if (!trial || e.hurtEntity.id !== victim.id) return;
  const friendly = friendlyHit(e.hurtEntity, e.damageSource);
  const row = data(e);
  if (mode === 'cancel' || (mode === 'team' && friendly)) e.cancel = true;
  if (mode === 'zero') e.damage = 0;
  log({ ...row, event: 'before', mode, friendly, cancel: e.cancel, output: e.damage });
});
world.afterEvents.entityHurt.subscribe(e => {
  if (trial && e.hurtEntity.id === victim.id) log({ ...data(e), event: 'after' });
});
world.afterEvents.entityHitEntity.subscribe(e => {
  if (trial && e.hitEntity.id === victim.id) log({ trial, dt: tick(), event: 'hit', from: label(e.damagingEntity) });
});
export function begin(id, p, source, action) {
  trial = id;
  victim = p;
  other = source;
  mode = action;
  start = system.currentTick;
  sample('start');
}
export function sample(step, request) {
  log({ trial, dt: tick(), step, request, hp: hp(victim).currentValue, at: vec(victim.location),
    velocity: vec(victim.getVelocity()), armor: wear(victim, EquipmentSlot.Chest),
    weapon: other?.typeId === 'minecraft:player' ? wear(other, EquipmentSlot.Mainhand) : null });
}
export function changeMode(action) { mode = action; }
export function release() { trial = victim = other = undefined; }
system.afterEvents.scriptEventReceive.subscribe(async e => {
  if (e.id !== 'aw:ally' || e.sourceEntity?.typeId !== 'minecraft:player' || localBusy || trial) return;
  if (!['allow', 'cancel', 'zero', 'self', 'ground'].includes(e.message)) return;
  const p = e.sourceEntity, id = e.message;
  localBusy = true;
  const original = p.hasTag('team.red');
  let mob;
  try {
    p.addTag('team.red');
    hp(p).setCurrentValue(20);
    if (id !== 'self' && id !== 'ground') {
      const { x, y, z } = p.location;
      mob = p.dimension.spawnEntity('minecraft:cow', { x: x + 3, y, z });
      mob.addTag('team.red');
    }
    await wait(16);
    begin(id, p, mob, id === 'allow' || id === 'ground' || id === 'self' ? 'team' : id);
    const ok = p.applyDamage(4, id === 'ground' ? { cause: Cause.fall } :
      { cause: Cause.entityAttack, damagingEntity: mob ?? p });
    sample('now', ok);
    await wait(1);
    sample('one');
    await wait(12);
    sample('end');
    p.onScreenDisplay.setActionBar(id + '    HP ' + hp(p).currentValue + '/20    applyDamage ' + ok);
  } catch (err) { log({ failure: String(err), id }); }
  finally {
    if (mob?.isValid) mob.remove();
    if (p.isValid && !original) p.removeTag('team.red');
    release();
    localBusy = false;
    log({ done: true, id });
  }
});
