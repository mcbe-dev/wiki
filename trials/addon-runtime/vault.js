import { EnchantmentTypes, ItemStack, system, world } from '@minecraft/server';

const log = fields => console.warn('[vault] ' + JSON.stringify(fields));
const pos = x => ({ x, y: 65, z: 3 });
const get = (dim, x) => dim.getBlock(pos(x)).getComponent('minecraft:inventory').container;
const pair = item => item ? [item.typeId, item.amount] : null;
function tool() {
  const item = new ItemStack('minecraft:diamond_pickaxe');
  item.nameTag = 'Field pick';
  item.setLore(['First line', 'Second line']);
  item.setDynamicProperty('aw:serial', 'v1');
  item.getComponent('minecraft:durability').damage = 137;
  item.getComponent('minecraft:enchantable').addEnchantment({ type: EnchantmentTypes.get('unbreaking'), level: 2 });
  return item;
}
function describe(item) {
  return { item: pair(item), name: item.nameTag, lore: item.getLore(), serial: item.getDynamicProperty('aw:serial'),
    damage: item.getComponent('minecraft:durability').damage,
    enchant: item.getComponent('minecraft:enchantable').getEnchantments().map(e => [e.type.id, e.level]) };
}
function snapshot(stage, player) {
  const found = [];
  const dim = player.dimension;
  for (const [where, bag] of [['player', player.getComponent('minecraft:inventory').container],
    ['chest', get(dim, 0)], ['other', get(dim, 3)]]) {
    for (let i = 0; i < bag.size; i++) {
      const item = bag.getItem(i);
      if (item?.typeId === 'minecraft:diamond_pickaxe') found.push({ where, slot: i, ...describe(item) });
    }
  }
  const drops = dim.getEntities({ type: 'minecraft:item', location: pos(0), maxDistance: 8 })
    .map(e => e.getComponent('minecraft:item')?.itemStack)
    .filter(item => item?.typeId === 'minecraft:diamond_pickaxe');
  log({ stage, owner: world.getDynamicProperty('aw:owner') === player.id, found, drops: drops.length,
    dropped: drops.length ? drops.map(describe) : undefined });
}
function probes(dim) {
  const a = get(dim, 0), b = get(dim, 3), box = get(dim, 6);
  const stone = n => new ItemStack('minecraft:stone', n);
  const dirt = () => new ItemStack('minecraft:dirt', 3);
  const run = (test, source, dest, action, target = b, mode = '') => {
    for (const bag of [a, b, box]) bag.clearAll();
    if (mode === 'fill') for (let i = 0; i < b.size; i++) b.setItem(i, dirt());
    a.setItem(5, source);
    target.setItem(0, dest);
    if (mode === 'second') target.setItem(1, stone(62));
    const read = () => [a.getItem(5), target.getItem(0), target.getItem(1)].map(pair);
    const before = read();
    let error = null, rest = null;
    try { rest = pair(action(a, target)); } catch (err) { error = err.name; }
    log({ test, before, after: read(), rest, error });
  };
  const move = (src, dst) => src.moveItem(5, 0, dst);
  const swap = (src, dst) => src.swapItems(5, 0, dst);
  const send = (src, dst) => src.transferItem(5, dst);
  run('move occupied', stone(5), dirt(), move);
  run('move equal', stone(5), stone(5), move);
  run('move different count', stone(5), stone(62), move);
  run('move empty source', undefined, dirt(), move);
  run('move same slot', stone(5), dirt(), src => src.moveItem(5, 5, src), a);
  run('move invalid', stone(5), dirt(), (src, dst) => src.moveItem(5, dst.size, dst));
  run('swap occupied', stone(5), dirt(), swap);
  run('swap empty source', undefined, dirt(), swap);
  run('transfer partial', stone(5), stone(62), send, b, 'fill');
  run('transfer full', stone(5), dirt(), send, b, 'fill');
  run('transfer gap first', stone(5), undefined, send, b, 'second');
  run('transfer merge first', stone(5), stone(62), send);
  run('transfer self', stone(5), stone(62), send, a);
  run('move shulker', new ItemStack('minecraft:blue_shulker_box'), dirt(), move, box);
  run('swap shulker', new ItemStack('minecraft:blue_shulker_box'), dirt(), swap, box);
  run('reverse shulker', new ItemStack('minecraft:blue_shulker_box'), dirt(), (src, dst) => dst.swapItems(0, 5, src), box);
  for (const bag of [a, b, box]) bag.clearAll();
}
function deposit(src, slot, dst, index, expected) {
  const item = src.getItem(slot);
  if (!item || item.getDynamicProperty('aw:serial') !== expected) return 'stale';
  if (dst.getItem(index)) return 'occupied';
  src.moveItem(slot, index, dst);
  return 'moved';
}
system.afterEvents.scriptEventReceive.subscribe(({ id, message, sourceEntity: player }) => {
  if (id !== 'aw:vault' || player?.typeId !== 'minecraft:player') return;
  const dim = player.dimension;
  const inv = player.getComponent('minecraft:inventory').container;
  if (message === 'start') {
    if (world.getDynamicProperty('aw:owner') || ![0, 3, 6].every(x => dim.getBlock(pos(x)).isAir) || inv.getItem(8)) return;
    world.setDynamicProperty('aw:owner', player.id);
    dim.getBlock({ x: 0, y: 63, z: 0 }).setType('minecraft:stone');
    player.teleport({ x: 0.5, y: 64, z: 0.5 }, { rotation: { x: 3, y: 0 } });
    for (const x of [0, 3, 6]) dim.getBlock(pos(x)).setType(x === 6 ? 'minecraft:blue_shulker_box' : 'minecraft:chest');
    system.runTimeout(() => {
      probes(dim);
      const storage = get(dim, 0);
      inv.setItem(8, tool());
      snapshot('before', player);
      storage.setItem(0, new ItemStack('minecraft:emerald', 5));
      const occupied = deposit(inv, 8, storage, 0, 'v1');
      const moved = deposit(inv, 8, storage, 1, 'v1');
      const repeated = deposit(inv, 8, storage, 2, 'v1');
      log({ occupied, moved, repeated, first: pair(storage.getItem(0)) });
      snapshot('deposit', player);
    }, 5);
    return;
  }
  if (message === 'swap' && world.getDynamicProperty('aw:owner') === player.id) {
    const storage = get(dim, 0);
    if (storage.getItem(1)?.getDynamicProperty('aw:serial') === 'v1') storage.swapItems(1, 0, storage);
  }
  if (message === 'full' && world.getDynamicProperty('aw:owner') === player.id &&
      get(dim, 0).getItem(0)?.getDynamicProperty('aw:serial') === 'v1') {
    dim.runCommand('fill -6 63 -6 6 63 6 stone');
    for (let i = 0; i < inv.size; i++) if (!inv.getItem(i)) inv.setItem(i, new ItemStack('minecraft:stone', 64));
    log({ empty: inv.emptySlotsCount });
  }
  snapshot(message, player);
});
