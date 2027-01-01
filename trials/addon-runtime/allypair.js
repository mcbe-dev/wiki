import { EntityDamageCause as Cause, EquipmentSlot, GameMode, ItemStack, world, system } from '@minecraft/server';
import { spawnSimulatedPlayer, LookDuration } from '@minecraft/server-gametest';
import { begin, changeMode, release, sample, wait, log } from './allyhit.js';
let busy = false;
system.afterEvents.scriptEventReceive.subscribe(async e => {
  if (e.id !== 'aw:allypair' || e.message !== 'run' || busy || e.sourceType !== 'Server') return;
  busy = true;
  const d = world.getDimension('overworld'), players = [];
  let area = false;
  try {
    area = !!d.runCommand('tickingarea add circle 0 64 0 1 aw_ally true').successCount;
    if (!area) throw Error('area');
    await wait(36);
    d.runCommand('gamerule naturalregeneration false');
    d.runCommand('fill -9 63 -9 9 63 9 stone');
    d.runCommand('fill -9 64 -9 9 70 9 air');
    const at = z => ({ x: 0.5, y: 64, z });
    for (const name of ['AllyA', 'AllyB']) {
      players.push(spawnSimulatedPlayer({ dimension: d, ...at(players.length * 2 + 0.5) }, name, GameMode.Survival));
    }
    await wait(16);
    const [a, b] = players;
    a.addTag('team.red');
    async function check(id, action, kind, team, armored = false, again = false) {
      const bow = kind === 'bow';
      for (const p of players) {
        p.clearVelocity();
        p.getComponent('minecraft:inventory').container.clearAll();
        p.getComponent('minecraft:health').setCurrentValue(20);
      }
      for (const t of ['team.red', 'team.blue']) b.removeTag(t);
      if (team) b.addTag(team);
      b.getComponent('minecraft:equippable').setEquipment(EquipmentSlot.Chest,
        armored ? new ItemStack('minecraft:iron_chestplate') : undefined);
      a.teleport(at(0.5), { rotation: { x: 0, y: 0 } });
      b.teleport(at(bow ? 6.5 : 2.5), { rotation: { x: 0, y: 180 } });
      const bag = a.getComponent('minecraft:inventory').container;
      a.selectedSlotIndex = 0;
      if (kind === 'sword') bag.setItem(0, new ItemStack('minecraft:iron_sword'));
      if (bow) {
        bag.setItem(0, new ItemStack('minecraft:bow'));
        bag.setItem(1, new ItemStack('minecraft:arrow', 3));
      }
      await wait(16);
      a.lookAtEntity(b, LookDuration.Instant);
      await wait(3);
      if (id === 'survive') b.getComponent('minecraft:health').setCurrentValue(10);
      if (id === 'lethalAlly') b.getComponent('minecraft:health').setCurrentValue(3);
      begin(id, b, a, action);
      const hit = () => b.applyDamage(4, { cause: Cause.entityAttack, damagingEntity: a });
      if (bow) {
        sample('draw', a.useItemInSlot(0));
        await wait(26);
        a.stopUsingItem();
        sample('release');
      } else sample('now', kind === 'apply' ? hit() : a.attackEntity(b));
      for (let i = 1; i <= (bow ? 15 : 8); i++) {
        await wait(1);
        if (i < 5 || (bow && i < 9)) sample('t' + i);
        if (again && i === 2) {
          b.removeTag('team.red');
          if (id === 'zeroThenLive') changeMode('team');
          sample('second', hit());
        }
      }
      sample('end');
      release();
    }
    await check('opponent', 'team', 'sword', 'team.blue');
    await check('ally', 'team', 'sword', 'team.red');
    await check('unassigned', 'team', 'sword', null);
    await check('zero', 'zero', 'sword', 'team.red');
    await check('armorLive', 'team', 'sword', 'team.blue', true);
    await check('armorAlly', 'team', 'sword', 'team.red', true);
    await check('armorZero', 'zero', 'sword', 'team.red', true);
    await check('bowLive', 'team', 'bow', 'team.blue');
    await check('bowAlly', 'team', 'bow', 'team.red');
    await check('bowZero', 'zero', 'bow', 'team.red');
    await check('survive', 'team', 'sword', 'team.blue');
    await check('lethalAlly', 'team', 'sword', 'team.red');
    await check('zeroThenLive', 'zero', 'apply', 'team.red', false, true);
    await check('cancelThenLive', 'team', 'apply', 'team.red', false, true);
    await check('liveTwice', 'team', 'apply', 'team.blue', false, true);
    await check('zeroTwice', 'zero', 'apply', 'team.red', false, true);
  } catch (err) { log({ failure: String(err), stack: err.stack }); }
  finally {
    release();
    for (const p of players) if (p.isValid) p.disconnect();
    if (area) d.runCommand('tickingarea remove aw_ally');
    log({ done: true });
    busy = false;
  }
});
