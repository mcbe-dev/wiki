import { EntityComponentTypes, ItemStack, system, world } from '@minecraft/server';

/** @typedef {import('@minecraft/server').Player} Player */
/** @typedef {import('@minecraft/server').Entity} Entity */
// Only install this probe in a new disposable world. The rack command fills nine empty hotbar slots.
const dyes = ['PALETTE'];
const family = 'aw_finch';
const admin = 'aw.tailor';
const origin = { x: 0.5, y: -60, z: 3.5 };
/** @type {string[]} */
const recent = [];
let phase = 'start';

/** @param {Player} p */
function hand(p) {
  return p.getComponent(EntityComponentTypes.Inventory)?.container?.getItem(p.selectedSlotIndex);
}

/** @param {Entity} e */
function state(e) {
  const color = e.getComponent(EntityComponentTypes.Color);
  return {
    actor: e.typeId.split(':')[1], color: color?.value ?? null,
    dyeable: e.hasComponent(EntityComponentTypes.IsDyeable),
    band: e.getProperty('aw:band') ?? null, observed: e.getProperty('aw:observed') ?? null,
    tamed: e.hasComponent(EntityComponentTypes.IsTamed),
  };
}

/** @param {Player} p @param {string} label @param {Entity} e @param {object} [extra] */
function note(p, label, e, extra = {}) {
  if (!p.isValid || !e.isValid) return;
  const item = hand(p);
  const row = {
    tick: system.currentTick, phase, label, ...state(e), tailor: p.hasTag(admin),
    held: item?.typeId.split(':')[1] ?? null, count: item?.amount ?? 0, ...extra,
  };
  const line = 'AW-BAND ' + JSON.stringify(row);
  console.warn(line);
  recent.push(line);
  if (recent.length > 6) recent.shift();
}

/** @param {Player} p */
function facing(p) {
  return p.getEntitiesFromViewDirection({ maxDistance: 5 }).find(hit => hit.entity.typeId.startsWith('aw:'))?.entity;
}

/** @param {Player} p @param {string} stamp */
function read(p, stamp) {
  const e = facing(p);
  if (!e) {
    console.warn('AW-BAND ' + JSON.stringify({ tick: system.currentTick, phase, label: 'miss', stamp }));
    return;
  }
  note(p, stamp, e);
  if (e.typeId === 'aw:dye_chart') {
    e.triggerEvent('aw:reset');
    system.runTimeout(() => {
      if (e.isValid) e.triggerEvent('aw:read');
    }, 2);
    system.runTimeout(() => note(p, 'filter', e), 5);
  }
}

world.afterEvents.playerInteractWithEntity.subscribe(({ player, target, beforeItemStack, itemStack }) => {
  if (!target.typeId.startsWith('aw:')) return;
  note(player, 'interact', target, {
    item: beforeItemStack?.typeId.split(':')[1] ?? null, before: beforeItemStack?.amount ?? 0,
    after: itemStack?.amount ?? 0,
  });
  system.runTimeout(() => note(player, 'settled', target), 3);
});
world.afterEvents.playerSpawn.subscribe(({ player }) => {
  system.runTimeout(() => {
    if (!player.isValid) return;
    for (const e of player.dimension.getEntities({ families: [family] })) note(player, 'spawn', e);
  }, 15);
});

system.afterEvents.scriptEventReceive.subscribe(({ id, sourceEntity, message }) => {
  if (id !== 'aw:finch' || sourceEntity?.typeId !== 'minecraft:player') return;
  const p = /** @type {Player} */ (sourceEntity);
  if (message === 'peek') {
    for (const line of recent) p.sendMessage(line);
  } else if (message === 'read') {
    read(p, 'read');
  } else if (message === 'list') {
    for (const e of p.dimension.getEntities({ families: [family] })) note(p, 'list', e);
  } else if (message === 'rack-a' || message === 'rack-b') {
    const box = p.getComponent(EntityComponentTypes.Inventory)?.container;
    if (!box || Array.from({ length: 9 }, (_, i) => box.getItem(i)).some(Boolean)) return;
    const i = message === 'rack-a' ? 0 : 8;
    [...dyes.slice(i, i + 8), 'minecraft:wheat_seeds'].forEach((type, slot) => box.setItem(slot, new ItemStack(type, 3)));
  } else if (['band_finch', 'crest_finch', 'dye_chart', 'mix_finch'].includes(message)) {
    if (p.dimension.getEntities({ families: [family], location: origin, maxDistance: 1 }).length) return;
    const e = p.dimension.spawnEntity('aw:' + message, origin);
    e.setRotation({ x: 0, y: 180 });
    system.runTimeout(() => note(p, 'new', e), 5);
  } else if (/^step-[a-z0-9-]{1,32}$/.test(message)) {
    phase = message.slice(5);
    read(p, 'before');
  }
});
