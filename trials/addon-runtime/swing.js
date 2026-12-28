import { EntitySwingSource, GameMode, HeldItemOption, ItemStack, Player, system, world } from '@minecraft/server';

const after = world.afterEvents;
const now = () => system.currentTick;
const log = x => console.warn('[swing] ' + JSON.stringify(x));
const items = { empty: '', blade: 'iron_sword', stick: 'stick', wool: 'red_wool', ball: 'snowball', pick: 'iron_pickaxe' };
let current, n = 0;
function record(kind, ...args) {
  const a = current;
  if (a) a.out.events.push([now() - a.start, kind, ...args]);
}
function mine(p) {
  return current && p?.id === current.p.id;
}
function aim(a) {
  const p = a.p;
  const eye = { ...p.location, y: p.location.y + 1.62 };
  const ray = p.dimension.getEntitiesFromRay(eye, p.getViewDirection(), { maxDistance: 5 });
  const view = p.getEntitiesFromViewDirection({ maxDistance: 5 })[0];
  return [now() - a.start, view?.entity?.id === a.mob.id, ray.some(h => h.entity.id === a.mob.id)];
}
const signal = after.playerSwingStart;
const attack = EntitySwingSource.Attack;
signal.subscribe(e => {
  if (!mine(e.player)) return;
  record('swing', e.swingSource, e.heldItemStack?.typeId ?? null, e.heldItemStack?.amount ?? 0);
  if (current.mob?.isValid) current.out.aim.push(aim(current));
});
for (const [name, options] of Object.entries({
  attack: { swingSource: attack },
  empty: { heldItemOption: HeldItemOption.NoItem },
  item: { heldItemOption: HeldItemOption.AnyItem },
  attackEmpty: { swingSource: attack, heldItemOption: HeldItemOption.NoItem },
  attackItem: { swingSource: attack, heldItemOption: HeldItemOption.AnyItem },
  build: { swingSource: EntitySwingSource.Build },
  mine: { swingSource: EntitySwingSource.Mine }
})) {
  signal.subscribe(e => {
    if (mine(e.player)) {
      const ticks = current.out.filters[name] ??= [];
      ticks.push(now() - current.start);
    }
  }, options);
}
after.entityHitEntity.subscribe(e => {
  if (mine(e.damagingEntity)) record('hit', e.hitEntity.typeId, e.hitEntity.id === current.mob?.id);
});
world.beforeEvents.entityHurt.subscribe(e => {
  if (!mine(e.damageSource.damagingEntity) || e.hurtEntity.id !== current.mob?.id) return;
  if (current.out.target === 'cancel') e.cancel = true;
  record('beforeHurt', e.damage, e.cancel, e.damageSource.cause);
});
after.entityHurt.subscribe(e => {
  if (mine(e.damageSource.damagingEntity) && e.hurtEntity.id === current.mob?.id) record('hurt', e.damage, e.damageSource.cause);
});
after.entityHitBlock.subscribe(e => {
  if (mine(e.damagingEntity)) record('block', e.hitBlockPermutation.type.id);
});
after.playerStartBreakingBlock.subscribe(e => {
  if (mine(e.player)) record('startBreak', e.blockPermutation.type.id);
});
after.playerBreakBlock.subscribe(e => {
  if (mine(e.player)) record('break', e.brokenBlockPermutation.type.id);
});
after.playerPlaceBlock.subscribe(e => {
  if (mine(e.player)) record('place', e.block.typeId);
});
after.playerInteractWithBlock.subscribe(e => {
  if (mine(e.player)) record('interact', e.block.typeId);
});
after.itemUse.subscribe(e => {
  if (mine(e.source)) record('use', e.itemStack.typeId);
});

function stop() {
  const a = current;
  if (!a) return;
  current = undefined;
  system.clearRun(a.handle);
  const hand = a.bag.getItem(0);
  const final = a.mob?.isValid ? a.mob.getComponent('minecraft:health').currentValue : null;
  log({ ...a.out, elapsed: now() - a.start, final, held: hand ? [hand.typeId, hand.amount] : null });
  if (a.mob?.isValid) a.mob.remove();
}
function begin(p, target, hand, pattern, pitch = 16) {
  const d = p.dimension;
  const bag = p.getComponent('minecraft:inventory').container;
  const cow = ['cow', 'cancel', 'resist', 'calf', 'adult'].includes(target);
  const place = { x: 0.5, y: 64, z: 3 };
  const front = { x: 0, y: 65, z: 3 };
  for (const e of d.getEntities({ type: 'minecraft:item', location: place, maxDistance: 7 })) e.remove();
  for (let z = 1; z <= 3; z++) d.getBlock({ ...front, z }).setType('minecraft:air');
  if (['mine', 'place'].includes(target)) d.getBlock(front).setType('minecraft:stone');
  if (target === 'lever') {
    d.getBlock({ ...front, y: 64 }).setType('minecraft:stone');
    d.getBlock(front).setType('minecraft:lever');
  } else d.getBlock({ ...front, y: 64 }).setType('minecraft:air');
  p.selectedSlotIndex = 0;
  p.teleport({ x: 0.5, y: 64, z: 0.5 }, { rotation: { x: cow ? pitch : 0, y: 0 } });
  bag.setItem(0, items[hand] ? new ItemStack('minecraft:' + items[hand], ['ball', 'wool'].includes(hand) ? 12 : 1) : undefined);
  const spawnEvent = { calf: 'minecraft:entity_born', adult: 'minecraft:spawn_adult' }[target];
  const mob = cow ? d.spawnEntity('minecraft:cow', place, spawnEvent ? { spawnEvent } : {}) : undefined;
  if (mob) {
    mob.addEffect('slowness', 600, { amplifier: 8, showParticles: false });
    if (target === 'resist') mob.addEffect('resistance', 600, { amplifier: 4, showParticles: false });
    mob.addEffect('health_boost', 600, { amplifier: 30, showParticles: false });
    mob.getComponent('minecraft:health').resetToMaxValue();
  }
  const out = { n: ++n, target, hand, pattern, gameMode: p.getGameMode(),
    initial: mob?.getComponent('minecraft:health').currentValue ?? null, events: [], filters: {} };
  if (mob) {
    out.aim = [];
    out.pitch = pitch;
  }
  const a = { out, bag, mob, p, start: now(), handle: undefined };
  current = a;
  a.handle = system.runInterval(() => {
    if (!p.isValid) {
      system.clearRun(a.handle);
      current = undefined;
      return;
    }
    if (mob?.isValid) {
      mob.clearVelocity();
      mob.teleport(place, { rotation: { x: 0, y: 180 } });
    }
    if (now() - a.start === 5) {
      const hit = p.getEntitiesFromViewDirection({ maxDistance: 5 })[0];
      const block = p.getBlockFromViewDirection({ maxDistance: 5 });
      out.ray = [hit?.entity?.typeId ?? null, block?.block.typeId ?? null];
      if (mob?.isValid) {
        out.aim.push(aim(a));
        out.baby = mob.hasComponent('minecraft:is_baby');
        const box = mob.getAABB();
        out.height = +(2 * box.extent.y).toFixed(3);
      }
    }
    if (now() - a.start >= 300) stop();
  }, 1);
}

system.afterEvents.scriptEventReceive.subscribe(e => {
  if (e.id !== 'aw:swing' || !(e.sourceEntity instanceof Player)) return;
  const p = e.sourceEntity;
  stop();
  if (e.message === 'start') {
    if (world.getDynamicProperty('aw:swing')) return;
    world.gameRules.sendCommandFeedback = false;
    world.gameRules.doMobSpawning = false;
    p.runCommand('fill -4 63 -3 4 63 7 stone');
    p.runCommand('time set noon');
    p.runCommand('gamerule dodaylightcycle false');
    p.teleport({ x: 0.5, y: 64, z: 0.5 }, { rotation: { x: 0, y: 0 } });
    p.setGameMode(GameMode.Survival);
    world.setDynamicProperty('aw:swing', true);
    log({ ready: true });
    return;
  }
  if (!world.getDynamicProperty('aw:swing') || e.message === 'stop') return;
  const [target, hand, pattern, pitch] = e.message.split(' ');
  if (!['air', 'cow', 'cancel', 'resist', 'mine', 'place', 'lever', 'calf', 'adult'].includes(target) || !Object.hasOwn(items, hand)) return;
  try {
    begin(p, target, hand, pattern, pitch ? Number(pitch) : 16);
  } catch (err) {
    log({ target, hand, pattern, failure: String(err) });
  }
});
