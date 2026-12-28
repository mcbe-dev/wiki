import { EquipmentSlot, ItemStack, system, world } from '@minecraft/server';

const cfg = /*CONFIG*/{};
const log = x => console.warn('[tint] ' + JSON.stringify(x));
const wait = ticks => new Promise(resolve => system.runTimeout(() => resolve(undefined), ticks));
const slots = [EquipmentSlot.Head, EquipmentSlot.Chest, EquipmentSlot.Legs, EquipmentSlot.Feet];
const objective = 'aw_dye';
function read(player) {
  return ['dye', 'event', 'raw', 'preview', 'hidden', 'mod'].map(name => player.getProperty('aw:' + name));
}
/** @param {import('@minecraft/server').Player} player */
function scoreOf(player) {
  const id = player.scoreboardIdentity;
  const obj = world.scoreboard.getObjective('aw_dye');
  return id?.isValid && obj ? obj.getScore(id) ?? null : null;
}
/** @param {import('@minecraft/server').Player} player */
function paint(player) {
  const score = scoreOf(player) ?? 0;
  const index = Math.max(0, Math.min(2, score));
  if (player.getProperty('aw:dye') !== index) player.setProperty('aw:dye', index);
  return index;
}

async function burst(p) {
  const obj = world.scoreboard.getObjective(objective);
  p.removePropertyOverrideForEntity(p, 'aw:preview');
  const samples = () => read(p).slice(0, 4);
  let n = 0;
  for (const base of [0, 1, 2]) for (const a of [0, 1, 2]) for (const b of [0, 1, 2]) {
    obj.setScore(p, base);
    for (const name of ['dye', 'raw', 'preview']) p.setProperty('aw:' + name, base);
    await wait(5);
    const path = [samples()];
    const start = system.currentTick;
    for (const value of [a, b]) {
      obj.setScore(p, value);
      paint(p);
      p.setProperty('aw:raw', scoreOf(p));
    }
    p.setProperty('aw:preview', scoreOf(p));
    path.push(samples());
    for (let i = 0; i < 5; i++) {
      await wait(1);
      path.push(samples());
    }
    log({ mode: cfg.mode, step: 'burst', n: ++n, base, a, b, score: scoreOf(p), path, elapsed: system.currentTick - start });
  }
}

async function change(p, step) {
  if (step === 'burst') return burst(p);
  const eq = p.getComponent('minecraft:equippable');
  if (step === 'start') {
    world.gameRules.sendCommandFeedback = false;
    p.runCommand('fill -3 63 -3 3 63 3 black_concrete');
    p.runCommand('fill -4 64 -4 4 72 -4 black_concrete');
    p.runCommand('time set noon');
    p.runCommand('gamerule dodaylightcycle false');
    p.teleport({ x: 0.5, y: 64, z: 0.5 }, { rotation: { x: 0, y: 0 } });
    p.selectedSlotIndex = 0;
  }
  p.runCommand('camera @s set minecraft:free pos 0.5 66.95 3.5 rot 0 180');
  p.runCommand('hud @s hide all');
  let obj = world.scoreboard.getObjective(objective);
  const row = { mode: cfg.mode, step, prior: scoreOf(p), before: read(p) };
  if (step !== 'check') {
    if (step === 'drop') {
      if (obj) world.scoreboard.removeObjective(obj);
    } else {
      obj ??= world.scoreboard.addObjective(objective, 'Dye');
      if (step === 'unset') obj.removeParticipant(p);
      else if (step === 'start') obj.setScore(p, 1);
      else if (step !== 'sync' && step !== 'clear') {
        if (!/^-?\d+$/.test(step) || Math.abs(Number(step)) > 2147483647) return;
        obj.setScore(p, Number(step));
      }
    }
    row.index = paint(p);
    if (cfg.mode === 'tintbad') {
      try { p.triggerEvent('aw:refresh'); } catch (err) { row.error = err.name; }
    }
    p.setProperty('aw:raw', Math.min(100, Math.max(-100, scoreOf(p) ?? 0)));
    p.setProperty('aw:hidden', row.index);
    p.setProperty('aw:preview', 0);
    if (step === 'clear') p.removePropertyOverrideForEntity(p, 'aw:preview');
    else p.setPropertyOverrideForEntity(p, 'aw:preview', (row.index + 1) % 3);
    row.immediate = read(p);
  }
  if (step === 'start' || cfg.mode === 'tintbad') {
    row.equipped = slots.map(slot => eq.setEquipment(slot, new ItemStack('aw:tint_' + slot.toLowerCase())));
  }
  const direct = world.scoreboard.getObjective(objective);
  row.identity = p.scoreboardIdentity?.isValid ?? false;
  try { row.direct = direct?.getScore(p) ?? null; } catch (err) { row.direct = err.name; }
  await wait(1);
  row.next = read(p);
  await wait(7);
  row.end = read(p);
  row.score = scoreOf(p);
  log(row);
  if (cfg.mode === 'tintbad') {
    await wait(35);
    if (p.isValid) for (const slot of slots) eq.setEquipment(slot);
  }
}

system.afterEvents.scriptEventReceive.subscribe(e => {
  const p = e.sourceEntity;
  if (e.id === 'aw:tint' && p?.typeId === 'minecraft:player') {
    change(p, e.message).catch(err => log({ fail: err.name, stack: err.stack }));
  }
});
