import { ItemStack, Player, system, world } from '@minecraft/server';
import { step } from './step.js';

const type = 'aw:kilnbox';
const machines = new Map();
const make = id => new ItemStack(id);
function remember(entity) {
  if (entity.typeId === type) machines.set(entity.id, entity);
}

world.afterEvents.entitySpawn.subscribe(({ entity }) => {
  if (entity.typeId !== type) return;
  entity.nameTag = 'Kilnbox';
  const box = entity.getComponent('minecraft:inventory').container;
  for (const [slot, id] of /** @type {const} */ ([[7, 'aw:kiln_work'], [8, 'aw:kiln_heat']])) {
    if (!box.getItem(slot)) box.setItem(slot, make(id));
  }
  remember(entity);
});
world.afterEvents.entityLoad.subscribe(({ entity }) => remember(entity));
world.afterEvents.worldLoad.subscribe(() => {
  for (const dim of ['overworld', 'nether', 'the_end']) {
    for (const entity of world.getDimension(dim).getEntities({ type })) remember(entity);
  }
});

function display(box, slot, id, value) {
  const item = box.getItem(slot);
  if (item?.typeId !== id) return;
  const wear = item.getComponent('minecraft:durability');
  const target = wear.maxDurability - value;
  if (wear.damage === target) return;
  wear.damage = target;
  box.setItem(slot, item);
}

function read(entity) {
  const data = entity.getDynamicProperty('aw:kiln');
  return typeof data === 'string' ? JSON.parse(data) : { work: 0, heat: 0, input: '' };
}

system.runInterval(() => {
  for (const [id, e] of machines) {
    if (!e.isValid) { machines.delete(id); continue; }
    try {
      const box = e.getComponent('minecraft:inventory').container;
      const s = read(e);
      const old = JSON.stringify(s);
      const mode = step(box, s, make);
      if (old !== JSON.stringify(s)) e.setDynamicProperty('aw:kiln', JSON.stringify(s));
      display(box, 7, 'aw:kiln_work', s.work * (s.input === 'minecraft:sand' ? 2 : 1));
      display(box, 8, 'aw:kiln_heat', s.heat);
      if (e.getProperty('aw:lit') !== (mode === 'burn')) e.setProperty('aw:lit', mode === 'burn');
    } catch (err) {
      machines.delete(id);
      console.warn('Kilnbox paused ' + String(err));
    }
  }
}, 5);

system.afterEvents.scriptEventReceive.subscribe(e => {
  const player = e.sourceEntity;
  if (e.id !== 'aw:kilnbox' || !(player instanceof Player)) return;
  if (e.message === 'place') {
    try {
      const hit = player.getBlockFromViewDirection({ maxDistance: 6 });
      if (!hit || hit.face !== 'Up' || !hit.block.above()?.isAir || !hit.block.above(2)?.isAir) return;
      const p = hit.block.above().bottomCenter();
      if (player.dimension.getEntities({ location: p, maxDistance: 1 }).length) return;
      player.dimension.spawnEntity(type, p);
    } catch (error) {
      player.sendMessage(String(error));
    }
    return;
  }
  if (e.message !== 'read') return;
  const entity = player.dimension.getEntities({ type, location: player.location, maxDistance: 6, closest: 1 })[0];
  if (!entity) return;
  const box = entity.getComponent('minecraft:inventory').container;
  const s = read(entity);
  const slots = [0, 1, 2, 7, 8].map(i => {
    const v = box.getItem(i);
    return v ? [v.typeId, v.amount, v.getComponent('minecraft:durability')?.damage] : null;
  });
  player.sendMessage('Kiln ' + JSON.stringify([system.currentTick, s.input, s.work, s.heat, slots]));
});
