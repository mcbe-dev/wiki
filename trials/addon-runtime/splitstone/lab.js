import { EnchantmentTypes, ItemStack, Player, system, world } from '@minecraft/server';

// Disposable flat Survival worlds only. Nothing is prepared until the operator requests it.
const cell = { x: 0, y: -60, z: 4 };
const origin = { x: 0.5, y: -60, z: 0.5 };
const face = { rotation: { x: 17, y: 0 } };
const center = { x: cell.x + 0.5, y: cell.y + 0.5, z: cell.z + 0.5 };
const bag = p => p.getComponent('minecraft:inventory').container;
const durability = stack => stack?.getComponent('minecraft:durability');
const enchants = stack => stack?.getComponent('minecraft:enchantable');
const damage = stack => durability(stack)?.damage ?? null;
const tool = stack => [stack?.typeId, damage(stack), enchants(stack)?.getEnchantments().map(e => [e.type.id, e.level])];
const emit = (...args) => world.sendMessage('SS ' + JSON.stringify([system.currentTick, ...args]));
const inside = b => b.x === cell.x && b.y === cell.y && b.z === cell.z;
const jewel = () => new ItemStack('splitstone:jewel');
let trial;

world.afterEvents.playerSpawn.subscribe(({ player, initialSpawn }) => {
  if (initialSpawn) system.runTimeout(() => player.sendMessage('SS_READY'), 12);
});
function count(items) {
  const sums = {};
  for (const s of items) if (s) {
    const key = s.typeId + (s.nameTag ? '*' : '');
    sums[key] = (sums[key] ?? 0) + s.amount;
  }
  return sums;
}
function inventory(p) {
  const inv = bag(p);
  return count(Array.from({ length: inv.size }, (_, i) => inv.getItem(i))
    .filter((s, index) => index > 0 || !durability(s)));
}
function changes(p) {
  const a = trial.start, b = inventory(p);
  const out = {};
  for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const delta = (b[key] ?? 0) - (a[key] ?? 0);
    if (delta) out[key] = delta;
  }
  return out;
}
function floor(dim) {
  return count(dim.getEntities({ type: 'minecraft:item', location: center, maxDistance: 5 })
    .map(e => e.getComponent('minecraft:item').itemStack));
}
function report(p, step) {
  const dim = p.dimension;
  emit(step, dim.getBlock(cell).typeId, damage(bag(p).getItem(0)), floor(dim), changes(p), trial.events);
}
if (/*SURVEY*/true) {
  system.beforeEvents.startup.subscribe(({ blockComponentRegistry }) => {
    blockComponentRegistry.registerCustomComponent('splitstone:clear', {
      onBreak({ block }) {
        if (!trial || !inside(block)) return;
        trial.events.push(['component', block.typeId]);
        if (!block.isAir) block.setType('minecraft:air');
      },
    });
  });
}
world.beforeEvents.playerBreakBlock.subscribe(e => {
  if (!trial || !inside(e.block) || trial.id !== e.block.typeId) return;
  trial.events.push(['before', damage(e.itemStack)]);
  if (trial.key !== 'stop' && trial.key !== 'swap') return;
  e.cancel = true;
  if (trial.key === 'stop') return;
  const { dimension } = e.block;
  system.run(() => {
    const target = dimension.getBlock(cell);
    if (target.typeId !== 'splitstone:swap') return;
    target.setType('minecraft:air');
    dimension.spawnItem(jewel(), center);
    trial.events.push(['replace']);
  });
});
world.afterEvents.playerBreakBlock.subscribe(e => {
  if (!trial || !inside(e.block) || trial.id !== e.brokenBlockPermutation.type.id) return;
  trial.events.push(['after', damage(e.itemStackBeforeBreak), damage(e.itemStackAfterBreak)]);
  if (trial.key === 'late') e.dimension.spawnItem(jewel(), center);
});

system.afterEvents.scriptEventReceive.subscribe(({ id, sourceEntity: p, message }) => {
  if (id !== 'splitstone:lab' || !(p instanceof Player)) return;
  const dim = p.dimension;
  const [op, key, style] = message.split(' ');
  try {
    if (op === 'drops') {
      dim.runCommand('gamerule doTileDrops ' + (key === 'on'));
      emit('drops', world.gameRules.doTileDrops);
    } else if (op === 'init') {
      dim.runCommand('difficulty peaceful');
      dim.runCommand('gamerule doTileDrops true');
      dim.runCommand('time set day');
      dim.runCommand('gamerule doDaylightCycle false');
      p.teleport(origin, face);
      emit('mode', p.getGameMode());
    } else if (op === 'set') {
      const b = dim.getBlock(cell);
      if (!b.isAir && b.typeId !== 'splitstone:stop') throw Error('Occupied cell ' + b.typeId);
      if (Object.keys(floor(dim)).length) throw Error('Collect existing drops');
      p.teleport(origin, face);
      p.selectedSlotIndex = 0;
      const axe = style.endsWith('axe');
      const held = new ItemStack(axe ? 'minecraft:diamond_axe' : 'minecraft:diamond_pickaxe');
      if (style.startsWith('silk') || style === 'last') {
        enchants(held).addEnchantment({ type: EnchantmentTypes.get('silk_touch'), level: 1 });
      }
      if (style === 'fortune') enchants(held).addEnchantment({ type: EnchantmentTypes.get('fortune'), level: 3 });
      const d = durability(held);
      if (style === 'last' || style === 'worn') d.damage = d.maxDurability;
      if (bag(p).getItem(0) && !durability(bag(p).getItem(0))) {
        const inv = bag(p);
        const free = Array.from({ length: inv.size }, (_, i) => i).find(i => i && !inv.getItem(i));
        if (!free) throw Error('Free one slot');
        inv.moveItem(0, free, inv);
      }
      bag(p).setItem(0, held);
      trial = { id: 'splitstone:' + key, key, start: inventory(p), events: [] };
      b.setType(trial.id);
      if (style === 'silkpair') {
        const extra = new ItemStack(trial.id);
        extra.nameTag = 'Control';
        dim.spawnItem(extra, { x: 1, y: -59.9, z: 4.5 });
      }
      emit('set', b.typeId, p.getGameMode(), tool(bag(p).getItem(0)), d.getDamageChance(0), d.getDamageChance(3));
    } else if (op === 'floor' && trial) {
      report(p, 'floor');
    } else if (op === 'collect' && trial) {
      if (!dim.getBlock(cell).isAir) throw Error('Not mined');
      p.teleport({ ...center, y: cell.y }, face);
      system.runTimeout(() => {
        report(p, 'bag');
        emit('done');
      }, 18);
      return;
    } else throw Error('Unknown command');
    emit('done');
  } catch (e) { emit('error', String(e)); }
});
